<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$body = horizon_read_json();
$uid = horizon_str($body['id'] ?? '', 64);
if ($uid === '') {
    horizon_error('Viewing ID required.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM viewings WHERE uid = ? LIMIT 1');
$stmt->execute([$uid]);
$row = $stmt->fetch();
if (!$row) {
    horizon_error('Viewing appointment not found.', 404);
}

$isAttendee = (int)$row['user_id'] === (int)$user['id'];
$isLeadMgr = horizon_user_has_permission($user, 'can_manage_leads');
if (!$isAttendee && !$isLeadMgr) {
    horizon_error('You do not have permission to cancel this appointment.', 403);
}

$pdo->prepare('DELETE FROM viewings WHERE id = ?')->execute([(int)$row['id']]);

horizon_json(['ok' => true]);
