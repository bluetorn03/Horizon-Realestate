<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/google_oauth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$cfg = horizon_config();

horizon_rate_limit($pdo, 'google_login:' . horizon_client_ip(), 20, 900);

$body = horizon_read_json();
$idToken = trim((string)($body['credential'] ?? ''));
if ($idToken === '') {
    horizon_error('Missing Google authentication token.', 422);
}

$clientId = trim((string)($cfg['auth']['google_client_id'] ?? ''));
try {
    $claims = horizon_verify_google_id_token($idToken, $clientId);
} catch (Throwable $e) {
    horizon_error($e->getMessage(), 401);
}

$sub = $claims['sub'];
$email = $claims['email'];
$name = $claims['name'];
$picture = $claims['picture'];
$adminEmail = strtolower(trim((string)($cfg['admin']['notify_email'] ?? '')));

// 1. Primary lookup by immutable Google `sub` claim
$stmt = $pdo->prepare('SELECT * FROM users WHERE google_sub = ? LIMIT 1');
$stmt->execute([$sub]);
$userRow = $stmt->fetch();

if (!$userRow) {
    // 2. Fallback match by email (only link automatically when Google is authoritative for that domain)
    $emailStmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
    $emailStmt->execute([$email]);
    $existingByEmail = $emailStmt->fetch();

    if ($existingByEmail) {
        if (!$claims['is_authoritative']) {
            horizon_error('An account with this email already exists. Please sign in with your password first.', 409);
        }
        $provider = $existingByEmail['password_hash'] ? 'both' : 'google';
        $pdo->prepare('UPDATE users SET google_sub = ?, auth_provider = ?, photo_url = COALESCE(NULLIF(photo_url, \'\'), ?) WHERE id = ?')
            ->execute([$sub, $provider, $picture !== '' ? $picture : null, (int)$existingByEmail['id']]);
        $emailStmt->execute([$email]);
        $userRow = $emailStmt->fetch();
    } else {
        // 3. Create new Google user; promote initial Super Admin ONLY if no Super Admin exists AND verified email matches configured admin notify email
        $role = 'user';
        if (!horizon_has_super_admin($pdo) && $adminEmail !== '' && $email === $adminEmail && $claims['is_authoritative']) {
            $role = 'super_admin';
        }
        $perms = horizon_default_permissions($role);
        $uid = horizon_uid('usr');

        $ins = $pdo->prepare(
            'INSERT INTO users (uid, email, google_sub, display_name, photo_url, auth_provider, role, permissions, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)'
        );
        $ins->execute([
            $uid,
            $email,
            $sub,
            $name !== '' ? $name : explode('@', $email)[0],
            $picture !== '' ? $picture : null,
            'google',
            $role,
            json_encode($perms),
        ]);

        $newId = (int)$pdo->lastInsertId();
        $fetchStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $fetchStmt->execute([$newId]);
        $userRow = $fetchStmt->fetch();

        horizon_audit_log(
            $pdo,
            $role === 'super_admin' ? 'super_admin_initialized' : 'user_registered_google',
            'user',
            $uid,
            $role === 'super_admin' ? "Initial Super Admin claimed via Google: {$email}" : "New Google user registered: {$email}"
        );
    }
}

if (!(bool)$userRow['is_active']) {
    horizon_error('This account has been deactivated by an administrator.', 403);
}

$formattedUser = horizon_login_session($pdo, $userRow);
horizon_json([
    'ok' => true,
    'user' => $formattedUser,
    'csrfToken' => horizon_csrf_token(),
]);
