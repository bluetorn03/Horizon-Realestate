<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/mailer.php';

$pdo = horizon_db();
$cfg = horizon_config();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    horizon_require_permission($pdo, 'can_manage_settings');
    $settings = horizon_get_settings_map($pdo);
    $stats = json_decode((string)($settings['stats_json'] ?? '[]'), true);
    $smtp = $cfg['smtp'] ?? [];

    horizon_json([
        'ok' => true,
        'settings' => [
            'siteName' => $settings['site_name'],
            'tagline' => $settings['tagline'],
            'headquarters' => $settings['headquarters'],
            'phone' => $settings['phone'],
            'tollFree' => $settings['toll_free'],
            'email' => $settings['public_email'],
            'hours' => $settings['hours'],
            'rera' => $settings['rera'],
            'founded' => (int)$settings['founded'],
            'stats' => is_array($stats) ? $stats : [],
        ],
        'privateConfigSummary' => [
            'smtpEnabled' => !empty($smtp['enabled']),
            'smtpHost' => (string)($smtp['host'] ?? ''),
            'smtpPort' => (int)($smtp['port'] ?? 465),
            'smtpFrom' => (string)($smtp['from_email'] ?? ''),
            'adminNotifyEmail' => (string)($cfg['admin']['notify_email'] ?? ''),
            'googleClientConfigured' => trim((string)($cfg['auth']['google_client_id'] ?? '')) !== '',
            'mediaLimits' => horizon_media_limits(),
        ],
    ]);
}

horizon_require_method('POST');
horizon_require_csrf();
$admin = horizon_require_permission($pdo, 'can_manage_settings');
$body = horizon_read_json();
$action = horizon_str($body['action'] ?? 'save', 30);

if ($action === 'send_test_email') {
    $targetEmail = strtolower(horizon_str($body['toEmail'] ?? horizon_admin_notify_email(), 191));
    if (!filter_var($targetEmail, FILTER_VALIDATE_EMAIL)) {
        horizon_error('Please enter a valid destination email address.', 422);
    }
    $settings = horizon_get_settings_map($pdo);
    $siteName = (string)($settings['site_name'] ?? 'Horizon Estates');
    $html = horizon_email_shell(
        $siteName,
        'SMTP Diagnostics',
        'Test Email Delivery Verified',
        '<p style="margin:0;">Success! Your private SMTP mail configuration is active and delivering branded HTML notifications cleanly.</p>',
        horizon_site_url() . '/admin?tab=settings',
        'Return to Admin Settings'
    );
    $res = horizon_send_html_email($targetEmail, $admin['displayName'], "[{$siteName}] SMTP Test Notification", $html);
    horizon_audit_log(
        $pdo,
        'smtp_test_email',
        'settings',
        'smtp',
        "Admin triggered test email to {$targetEmail}",
        $admin,
        null,
        $res['sent'] ? 'sent' : 'failed',
        $targetEmail,
        $res['error']
    );
    if (!$res['sent']) {
        horizon_error('SMTP test failed: ' . ($res['error'] ?? 'Unknown SMTP error'), 500);
    }
    horizon_json(['ok' => true, 'message' => "Test email delivered cleanly to {$targetEmail}."]);
}

$map = [
    'site_name' => horizon_str($body['siteName'] ?? 'Horizon Estates', 120),
    'tagline' => horizon_str($body['tagline'] ?? 'Find Your New Horizon', 160),
    'headquarters' => horizon_str($body['headquarters'] ?? '', 255),
    'phone' => horizon_str($body['phone'] ?? '', 60),
    'toll_free' => horizon_str($body['tollFree'] ?? '', 60),
    'public_email' => horizon_str($body['email'] ?? '', 191),
    'hours' => horizon_str($body['hours'] ?? '', 140),
    'rera' => horizon_str($body['rera'] ?? '', 140),
    'founded' => (string)max(1900, min(2100, (int)($body['founded'] ?? 2014))),
];

if (is_array($body['stats'] ?? null)) {
    $map['stats_json'] = json_encode($body['stats'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

$stmt = $pdo->prepare('INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
foreach ($map as $key => $val) {
    $stmt->execute([$key, $val]);
}

horizon_audit_log($pdo, 'settings_updated', 'settings', 'site', 'Site settings updated via Admin Panel', $admin);

horizon_json([
    'ok' => true,
    'message' => 'Site settings saved.',
]);
