<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

horizon_rate_limit($pdo, 'newsletter:' . horizon_client_ip(), 10, 900);

$body = horizon_read_json();
$email = strtolower(horizon_str($body['email'] ?? '', 191));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    horizon_error('Please enter a valid email address.', 422);
}

$pdo->prepare('INSERT IGNORE INTO newsletter_subscribers (email) VALUES (?)')->execute([$email]);

horizon_json([
    'ok' => true,
    'message' => 'Thank you for subscribing to Horizon Estates!',
]);
