<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$cfg = horizon_config();

if (horizon_has_super_admin($pdo)) {
    horizon_error('Super Admin account is already initialized. Please sign in normally.', 403);
}

horizon_rate_limit($pdo, 'setup_admin:' . horizon_client_ip(), 8, 900);

$body = horizon_read_json();
$setupKey = (string)($body['setupKey'] ?? '');
$configuredKey = (string)($cfg['admin']['setup_key'] ?? '');
$email = strtolower(horizon_str($body['email'] ?? '', 191));
$password = (string)($body['password'] ?? '');
$displayName = horizon_str($body['displayName'] ?? '', 120);

if ($configuredKey === '' || $configuredKey === 'REPLACE_WITH_PRIVATE_SETUP_KEY') {
    horizon_error('Please configure a real setup_key inside your private config.php first.', 500);
}
if ($setupKey === '' || !hash_equals($configuredKey, $setupKey)) {
    horizon_error('Invalid setup key. Check admin.setup_key in your private horizon-private/config.php.', 403);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    horizon_error('Please provide a valid administrator email address.', 422);
}
if (strlen($password) < 8) {
    horizon_error('Administrator password must be at least 8 characters.', 422);
}
if ($displayName === '') {
    $displayName = 'Principal Administrator';
}

$perms = horizon_default_permissions('super_admin');
$hash = horizon_hash_password($password);

// Upgrade existing user if they already registered earlier, otherwise insert fresh Super Admin
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$existing = $stmt->fetch();

if ($existing) {
    $pdo->prepare(
        "UPDATE users SET password_hash = ?, display_name = ?, role = 'super_admin', permissions = ?, is_active = 1, auth_provider = IF(google_sub IS NOT NULL, 'both', 'email') WHERE id = ?"
    )->execute([$hash, $displayName, json_encode($perms), (int)$existing['id']]);
    $stmt->execute([$email]);
    $userRow = $stmt->fetch();
} else {
    $uid = horizon_uid('adm');
    $ins = $pdo->prepare(
        "INSERT INTO users (uid, email, password_hash, display_name, auth_provider, role, permissions, is_active)
         VALUES (?, ?, ?, ?, 'email', 'super_admin', ?, 1)"
    );
    $ins->execute([$uid, $email, $hash, $displayName, json_encode($perms)]);
    $stmt->execute([$email]);
    $userRow = $stmt->fetch();
}

$user = horizon_login_session($pdo, $userRow);
horizon_audit_log($pdo, 'super_admin_initialized', 'user', $user['uid'], "Initial Super Admin created: {$email}", $user);

horizon_json([
    'ok' => true,
    'user' => $user,
    'csrfToken' => horizon_csrf_token(),
], 201);
