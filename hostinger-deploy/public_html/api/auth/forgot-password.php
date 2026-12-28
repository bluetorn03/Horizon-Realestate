<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/mailer.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

horizon_rate_limit($pdo, 'forgot_pw:' . horizon_client_ip(), 5, 900);

$body = horizon_read_json();
$email = strtolower(horizon_str($body['email'] ?? '', 191));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    horizon_error('Please provide a valid email address.', 422);
}

$stmt = $pdo->prepare('SELECT id, uid, display_name, email, is_active FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$row = $stmt->fetch();

if ($row && (bool)$row['is_active']) {
    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $expiresAt = date('Y-m-d H:i:s', time() + 1800); // 30 minutes

    $pdo->prepare('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL')->execute([(int)$row['id']]);
    $pdo->prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)')->execute([
        (int)$row['id'],
        $tokenHash,
        $expiresAt,
    ]);

    $settings = horizon_get_settings_map($pdo);
    $mailResult = horizon_send_password_reset_email((string)$row['email'], (string)$row['display_name'], $rawToken, $settings);

    horizon_audit_log(
        $pdo,
        'password_reset_requested',
        'user',
        (string)$row['uid'],
        "Password reset link generated for {$email}",
        null,
        null,
        $mailResult['sent'] ? 'sent' : 'failed',
        $mailResult['recipient'],
        $mailResult['error']
    );
}

// Generic message avoids exposing whether an email exists
horizon_json([
    'ok' => true,
    'message' => 'If an active account matches that email, a reset link has been sent to your inbox.',
]);
