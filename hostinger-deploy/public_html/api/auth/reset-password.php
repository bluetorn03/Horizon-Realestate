<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

horizon_rate_limit($pdo, 'reset_pw:' . horizon_client_ip(), 10, 900);

$body = horizon_read_json();
$token = trim((string)($body['token'] ?? ''));
$newPassword = (string)($body['password'] ?? '');

if ($token === '' || !preg_match('/^[a-f0-9]{64}$/', $token)) {
    horizon_error('Invalid or malformed password reset token.', 422);
}
if (strlen($newPassword) < 8) {
    horizon_error('New password must be at least 8 characters long.', 422);
}

$tokenHash = hash('sha256', $token);
$stmt = $pdo->prepare(
    'SELECT pr.id AS reset_id, u.*
     FROM password_resets pr
     INNER JOIN users u ON u.id = pr.user_id
     WHERE pr.token_hash = ? AND pr.used_at IS NULL AND pr.expires_at >= NOW() AND u.is_active = 1
     LIMIT 1'
);
$stmt->execute([$tokenHash]);
$row = $stmt->fetch();

if (!$row) {
    horizon_error('This reset link is invalid or has expired. Please request a new one.', 400);
}

$newHash = horizon_hash_password($newPassword);
$provider = $row['google_sub'] ? 'both' : 'email';

$pdo->prepare('UPDATE users SET password_hash = ?, auth_provider = ? WHERE id = ?')->execute([
    $newHash,
    $provider,
    (int)$row['id'],
]);
$pdo->prepare('UPDATE password_resets SET used_at = NOW() WHERE id = ?')->execute([(int)$row['reset_id']]);

$user = horizon_login_session($pdo, $row);
horizon_audit_log($pdo, 'password_reset_completed', 'user', $user['uid'], "Password reset completed for {$user['email']}", $user);

horizon_json([
    'ok' => true,
    'user' => $user,
    'csrfToken' => horizon_csrf_token(),
    'message' => 'Your password has been updated and you are now signed in.',
]);
