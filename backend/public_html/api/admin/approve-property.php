<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/mailer.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$admin = horizon_require_permission($pdo, 'can_approve_properties');

$body = horizon_read_json();
$propUid = horizon_str($body['id'] ?? '', 64);
$action = horizon_str($body['action'] ?? '', 30);
$reason = horizon_str($body['reason'] ?? '', 1000);

if ($propUid === '' || !in_array($action, ['approve', 'reject', 'archive', 'toggle_featured'], true)) {
    horizon_error('Invalid property action.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM properties WHERE uid = ? LIMIT 1');
$stmt->execute([$propUid]);
$row = $stmt->fetch();

if (!$row) {
    horizon_error('Property listing not found.', 404);
}

$settings = horizon_get_settings_map($pdo);
$emailResult = ['sent' => false, 'recipient' => null, 'error' => null];

if ($action === 'approve') {
    $pdo->prepare("UPDATE properties SET status = 'approved', rejection_reason = NULL, approved_by = ?, approved_at = NOW() WHERE id = ?")
        ->execute([(int)$admin['id'], (int)$row['id']]);

    $freshStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
    $freshStmt->execute([(int)$row['id']]);
    $updated = horizon_format_property($freshStmt->fetch());

    $auditId = horizon_audit_log(
        $pdo,
        'property_approved',
        'property',
        $propUid,
        "Admin approved & published '{$updated['title']}' at /{$updated['slug']}",
        $admin,
        ['slug' => $updated['slug'], 'ownerEmail' => $updated['ownerEmail']]
    );

    $emailResult = horizon_send_owner_property_approved_email($updated, $settings);
    horizon_update_audit_email_status($pdo, $auditId, (bool)$emailResult['sent'], $emailResult['recipient'] ?? null, $emailResult['error'] ?? null);

    horizon_json([
        'ok' => true,
        'property' => $updated,
        'liveUrl' => horizon_site_url() . '/' . $updated['slug'],
        'emailSent' => (bool)$emailResult['sent'],
        'emailError' => $emailResult['error'] ?? null,
    ]);
}

if ($action === 'reject') {
    $pdo->prepare("UPDATE properties SET status = 'rejected', rejection_reason = ? WHERE id = ?")
        ->execute([$reason !== '' ? $reason : 'Requires verification updates before publishing.', (int)$row['id']]);

    $freshStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
    $freshStmt->execute([(int)$row['id']]);
    $updated = horizon_format_property($freshStmt->fetch());

    $auditId = horizon_audit_log(
        $pdo,
        'property_rejected',
        'property',
        $propUid,
        "Admin rejected '{$updated['title']}'",
        $admin,
        ['reason' => $reason]
    );

    $emailResult = horizon_send_owner_property_rejected_email($updated, $reason, $settings);
    horizon_update_audit_email_status($pdo, $auditId, (bool)$emailResult['sent'], $emailResult['recipient'] ?? null, $emailResult['error'] ?? null);

    horizon_json([
        'ok' => true,
        'property' => $updated,
        'emailSent' => (bool)$emailResult['sent'],
        'emailError' => $emailResult['error'] ?? null,
    ]);
}

if ($action === 'toggle_featured') {
    $nextFeatured = (int)!((bool)$row['featured']);
    $pdo->prepare('UPDATE properties SET featured = ? WHERE id = ?')->execute([$nextFeatured, (int)$row['id']]);
    $freshStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
    $freshStmt->execute([(int)$row['id']]);
    $updated = horizon_format_property($freshStmt->fetch());
    horizon_audit_log($pdo, 'property_featured_toggled', 'property', $propUid, "Featured set to " . ($nextFeatured ? 'ON' : 'OFF') . " for {$updated['title']}", $admin);
    horizon_json(['ok' => true, 'property' => $updated]);
}

// archive
$pdo->prepare("UPDATE properties SET status = 'archived' WHERE id = ?")->execute([(int)$row['id']]);
$freshStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
$freshStmt->execute([(int)$row['id']]);
$updated = horizon_format_property($freshStmt->fetch());
horizon_audit_log($pdo, 'property_archived', 'property', $propUid, "Archived listing '{$updated['title']}'", $admin);
horizon_json(['ok' => true, 'property' => $updated]);
