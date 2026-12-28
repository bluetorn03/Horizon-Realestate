<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$bookedStmt = $pdo->prepare('SELECT * FROM viewings WHERE user_id = ? ORDER BY created_at DESC');
$bookedStmt->execute([(int)$user['id']]);
$myBooked = array_map('horizon_format_viewing', $bookedStmt->fetchAll());

$ownerStmt = $pdo->prepare('SELECT * FROM viewings WHERE property_owner_id = ? ORDER BY created_at DESC');
$ownerStmt->execute([(int)$user['id']]);
$received = array_map('horizon_format_viewing', $ownerStmt->fetchAll());

horizon_json([
    'ok' => true,
    'userViewings' => $myBooked,
    'ownerInquiries' => $received,
]);
