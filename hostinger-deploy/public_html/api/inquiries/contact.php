<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/mailer.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();

horizon_rate_limit($pdo, 'contact:' . horizon_client_ip(), 8, 900);

$body = horizon_read_json();
$name = horizon_str($body['name'] ?? '', 120);
$email = strtolower(horizon_str($body['email'] ?? '', 191));
$phone = horizon_str($body['phone'] ?? '', 40);
$interest = horizon_str($body['interest'] ?? 'General Advisory', 140);
$message = horizon_str($body['message'] ?? '', 4000);
$sourcePage = horizon_str($body['sourcePage'] ?? 'contact', 100);

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    horizon_error('Please enter your valid name and email address.', 422);
}

$stmt = $pdo->prepare(
    'INSERT INTO inquiries (name, email, phone, interest, message, source_page, status)
     VALUES (?, ?, ?, ?, ?, ?, \'new\')'
);
$stmt->execute([$name, $email, $phone !== '' ? $phone : null, $interest, $message, $sourcePage]);
$inquiryId = (int)$pdo->lastInsertId();

$settings = horizon_get_settings_map($pdo);
$auditId = horizon_audit_log(
    $pdo,
    'contact_inquiry_received',
    'inquiry',
    (string)$inquiryId,
    "New advisory inquiry from {$name} ({$email}) — {$interest}"
);

$mailResult = horizon_send_contact_alert_email([
    'name' => $name,
    'email' => $email,
    'phone' => $phone,
    'interest' => $interest,
    'message' => $message,
], $settings);
horizon_update_audit_email_status($pdo, $auditId, (bool)$mailResult['sent'], $mailResult['recipient'] ?? null, $mailResult['error'] ?? null);

horizon_json([
    'ok' => true,
    'id' => $inquiryId,
    'message' => 'Thank you! A senior Horizon Estates advisor will respond shortly.',
], 201);
