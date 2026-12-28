<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/media.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$body = horizon_read_json();
$propUid = horizon_str($body['id'] ?? '', 64);
if ($propUid === '') {
    horizon_error('Property ID is required.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM properties WHERE uid = ? LIMIT 1');
$stmt->execute([$propUid]);
$existing = $stmt->fetch();

if (!$existing) {
    horizon_error('Property listing not found.', 404);
}

$isOwner = (int)$existing['owner_id'] === (int)$user['id'];
$isApprover = horizon_user_has_permission($user, 'can_approve_properties');

if (!$isOwner && !$isApprover) {
    horizon_error('You do not have permission to delete this listing.', 403);
}

$oldImages = json_decode((string)$existing['images'], true) ?: [];
$oldVideos = json_decode((string)$existing['videos'], true) ?: [];

$pdo->prepare('DELETE FROM properties WHERE id = ?')->execute([(int)$existing['id']]);
horizon_delete_local_uploads(array_merge($oldImages, $oldVideos));

horizon_audit_log(
    $pdo,
    'property_deleted',
    'property',
    $propUid,
    "Listing deleted: {$existing['title']}",
    $user,
    ['slug' => $existing['slug']]
);

horizon_json(['ok' => true]);
