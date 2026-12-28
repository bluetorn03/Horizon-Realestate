<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

$body = horizon_read_json();
$email = strtolower(horizon_str($body['email'] ?? '', 191));
$password = (string)($body['password'] ?? '');

horizon_rate_limit($pdo, 'login:' . horizon_client_ip() . ':' . $email, 8, 900);

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    horizon_error('Please enter your email address and password.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$row = $stmt->fetch();

if (!$row || empty($row['password_hash']) || !password_verify($password, (string)$row['password_hash'])) {
    horizon_error('Invalid email or password.', 401);
}

if (!(bool)$row['is_active']) {
    horizon_error('This account has been deactivated by an administrator.', 403);
}

// Rehash transparently if algorithm/cost upgraded
if (password_needs_rehash((string)$row['password_hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT)) {
    try {
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([
            horizon_hash_password($password),
            (int)$row['id'],
        ]);
    } catch (Throwable $e) {
        // Non-fatal
    }
}

$user = horizon_login_session($pdo, $row);
horizon_json([
    'ok' => true,
    'user' => $user,
    'csrfToken' => horizon_csrf_token(),
]);
