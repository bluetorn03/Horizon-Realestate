<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

horizon_rate_limit($pdo, 'register:' . horizon_client_ip(), 10, 900);

$body = horizon_read_json();
$email = strtolower(horizon_str($body['email'] ?? '', 191));
$password = (string)($body['password'] ?? '');
$displayName = horizon_str($body['displayName'] ?? '', 120);
$phone = horizon_str($body['phone'] ?? '', 40);

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    horizon_error('Please enter a valid email address.', 422);
}
if (strlen($password) < 8) {
    horizon_error('Password must be at least 8 characters long.', 422);
}
if ($displayName === '') {
    horizon_error('Please provide your full name.', 422);
}

$check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$check->execute([$email]);
if ($check->fetch()) {
    horizon_error('An account with this email already exists. Please sign in instead.', 409);
}

$uid = horizon_uid('usr');
$role = 'user';
$perms = horizon_default_permissions($role);
$hash = horizon_hash_password($password);
$avatar = 'https://api.dicebear.com/9.x/initials/svg?seed=' . rawurlencode($displayName);

$stmt = $pdo->prepare(
    'INSERT INTO users (uid, email, password_hash, display_name, phone, photo_url, auth_provider, role, permissions, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
);
$stmt->execute([
    $uid,
    $email,
    $hash,
    $displayName,
    $phone !== '' ? $phone : null,
    $avatar,
    'email',
    $role,
    json_encode($perms),
]);

$newId = (int)$pdo->lastInsertId();
$rowStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$rowStmt->execute([$newId]);
$userRow = $rowStmt->fetch();

$formattedUser = horizon_login_session($pdo, $userRow);
horizon_audit_log($pdo, 'user_registered', 'user', $uid, "New member registered: {$displayName} ({$email})", $formattedUser);

horizon_json([
    'ok' => true,
    'user' => $formattedUser,
    'csrfToken' => horizon_csrf_token(),
], 201);
