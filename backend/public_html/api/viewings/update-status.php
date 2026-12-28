<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$body = horizon_read_json();
$uid = horizon_str($body['id'] ?? '', 64);
$status = horizon_str($body['status'] ?? '', 20);

if ($uid === '' || !in_array($status, ['pending', 'confirmed', 'cancelled', 'completed'], true)) {
    horizon_error('Invalid viewing ID or status.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM viewings WHERE uid = ? LIMIT 1');
$stmt->execute([$uid]);
$row = $stmt->fetch();
if (!$row) {
    horizon_error('Viewing appointment not found.', 404);
}

$isOwner = (int)$row['property_owner_id'] === (int)$user['id'];
$isLeadMgr = horizon_user_has_permission($user, 'can_manage_leads');
if (!$isOwner && !$isLeadMgr) {
    horizon_error('You do not have permission to update this appointment.', 403);
}

$pdo->prepare('UPDATE viewings SET status = ? WHERE id = ?')->execute([$status, (int)$row['id']]);

horizon_audit_log(
    $pdo,
    'viewing_status_updated',
    'viewing',
    $uid,
    "Viewing status updated to '{$status}' for {$row['property_title']}",
    $user
);

horizon_json(['ok' => true, 'status' => $status]);
