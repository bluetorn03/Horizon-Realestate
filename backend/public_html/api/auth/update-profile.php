<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$body = horizon_read_json();
$displayName = horizon_str($body['displayName'] ?? $user['displayName'], 120);
$phone = horizon_str($body['phone'] ?? $user['phone'], 40);
$photoUrl = horizon_str($body['photoURL'] ?? ($user['photoURL'] ?? ''), 500);
$currentPassword = (string)($body['currentPassword'] ?? '');
$newPassword = (string)($body['newPassword'] ?? '');

if ($displayName === '') {
    horizon_error('Display name cannot be empty.', 422);
}

$fields = ['display_name = ?', 'phone = ?', 'photo_url = ?'];
$params = [$displayName, $phone !== '' ? $phone : null, $photoUrl !== '' ? $photoUrl : null];

if ($newPassword !== '') {
    if (strlen($newPassword) < 8) {
        horizon_error('New password must be at least 8 characters long.', 422);
    }
    $pwStmt = $pdo->prepare('SELECT password_hash, google_sub FROM users WHERE id = ? LIMIT 1');
    $pwStmt->execute([(int)$user['id']]);
    $pwRow = $pwStmt->fetch();

    if (!empty($pwRow['password_hash'])) {
        if ($currentPassword === '' || !password_verify($currentPassword, (string)$pwRow['password_hash'])) {
            horizon_error('Current password is incorrect.', 401);
        }
    }
    $fields[] = 'password_hash = ?';
    $params[] = horizon_hash_password($newPassword);
    $fields[] = 'auth_provider = ?';
    $params[] = !empty($pwRow['google_sub']) ? 'both' : 'email';
}

$params[] = (int)$user['id'];
$pdo->prepare('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);

$freshStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$freshStmt->execute([(int)$user['id']]);
$updated = horizon_format_user($freshStmt->fetch());

horizon_json([
    'ok' => true,
    'user' => $updated,
]);
