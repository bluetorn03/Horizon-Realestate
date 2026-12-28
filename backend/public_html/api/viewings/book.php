<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/mailer.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_user($pdo);

horizon_rate_limit($pdo, 'book_viewing:' . $user['id'], 20, 3600);

$body = horizon_read_json();
$propUid = horizon_str($body['propertyId'] ?? '', 64);
$userName = horizon_str($body['userName'] ?? $user['displayName'], 120);
$userEmail = strtolower(horizon_str($body['userEmail'] ?? $user['email'], 191));
$userPhone = horizon_str($body['userPhone'] ?? ($user['phone'] ?? ''), 40);
$date = horizon_str($body['date'] ?? '', 20);
$timeSlot = horizon_str($body['timeSlot'] ?? '', 40);
$notes = horizon_str($body['notes'] ?? '', 1000);

if ($propUid === '' || $userName === '' || !filter_var($userEmail, FILTER_VALIDATE_EMAIL) || $userPhone === '' || $date === '' || $timeSlot === '') {
    horizon_error('Please fill in all required appointment details.', 422);
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    horizon_error('Invalid viewing date format.', 422);
}

$pStmt = $pdo->prepare("SELECT * FROM properties WHERE uid = ? AND status = 'approved' LIMIT 1");
$pStmt->execute([$propUid]);
$prop = $pStmt->fetch();
if (!$prop) {
    horizon_error('Selected property is not available for viewings.', 404);
}

$images = json_decode((string)$prop['images'], true) ?: [];
$primaryImg = (string)($images[0] ?? 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80&fm=webp');
$uid = horizon_uid('view');

$ins = $pdo->prepare(
    'INSERT INTO viewings
     (uid, property_id, property_uid, property_slug, property_title, property_location, property_image,
      property_price, property_owner_id, property_owner_uid, user_id, user_uid, user_name, user_email, user_phone, preferred_date, time_slot, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, \'pending\')'
);
$ins->execute([
    $uid,
    (int)$prop['id'],
    $prop['uid'],
    $prop['slug'],
    $prop['title'],
    $prop['location'],
    $primaryImg,
    (int)$prop['price'],
    (int)$prop['owner_id'],
    $prop['owner_uid'],
    (int)$user['id'],
    $user['uid'],
    $userName,
    $userEmail,
    $userPhone,
    $date,
    $timeSlot,
    $notes !== '' ? $notes : null,
]);

$rowStmt = $pdo->prepare('SELECT * FROM viewings WHERE uid = ? LIMIT 1');
$rowStmt->execute([$uid]);
$viewing = horizon_format_viewing($rowStmt->fetch());

horizon_audit_log(
    $pdo,
    'viewing_booked',
    'viewing',
    $uid,
    "New viewing request for {$prop['title']} by {$userName} on {$date} ({$timeSlot})",
    $user,
    ['propertySlug' => $prop['slug'], 'phone' => $userPhone]
);

horizon_json([
    'ok' => true,
    'viewing' => $viewing,
], 201);
