<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/slug.php';
require_once __DIR__ . '/../lib/media.php';
require_once __DIR__ . '/../lib/mailer.php';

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
    horizon_error('Property not found.', 404);
}

$isOwner = (int)$existing['owner_id'] === (int)$user['id'];
$isApprover = horizon_user_has_permission($user, 'can_approve_properties');

if (!$isOwner && !$isApprover) {
    horizon_error('You do not have permission to edit this property.', 403);
}

// Strict pre-approval edit-lock for regular owners
if (!$isApprover && $existing['status'] !== 'approved') {
    horizon_error('Editing is locked until an administrator approves your listing.', 403);
}

$limits = horizon_media_limits();
$title = horizon_str($body['title'] ?? $existing['title'], 180);
$description = horizon_str($body['description'] ?? $existing['description'], 5000);
$price = isset($body['price']) ? (int)$body['price'] : (int)$existing['price'];
$listingType = horizon_str($body['listingType'] ?? $existing['listing_type'], 20);
$category = horizon_str($body['category'] ?? $existing['category'], 30);
$location = horizon_str($body['location'] ?? $existing['location'], 180);
$address = horizon_str($body['address'] ?? $existing['address'], 220);
$city = horizon_str($body['city'] ?? $existing['city'], 100);
$state = horizon_str($body['state'] ?? $existing['state'], 100);
$zipCode = horizon_str($body['zipCode'] ?? $existing['zip_code'], 20);
$bedrooms = isset($body['bedrooms']) ? max(0, (int)$body['bedrooms']) : (int)$existing['bedrooms'];
$bathrooms = isset($body['bathrooms']) ? max(0, (int)$body['bathrooms']) : (int)$existing['bathrooms'];
$sqft = isset($body['sqft']) ? max(0, (int)$body['sqft']) : (int)$existing['sqft'];
$lotSize = array_key_exists('lotSize', $body) ? horizon_str($body['lotSize'], 80) : (string)($existing['lot_size'] ?? '');
$yearBuilt = array_key_exists('yearBuilt', $body) ? (is_numeric($body['yearBuilt']) ? (int)$body['yearBuilt'] : null) : ($existing['year_built'] !== null ? (int)$existing['year_built'] : null);
$garage = isset($body['garage']) ? max(0, (int)$body['garage']) : (int)$existing['garage'];
$ownerPhone = horizon_str($body['ownerPhone'] ?? $existing['owner_phone'], 40);

if ($title === '' || $price <= 0 || $location === '' || $city === '') {
    horizon_error('Title, positive price, location, and city are required.', 422);
}
if (!in_array($listingType, ['sale', 'rent', 'commercial'], true)) {
    horizon_error('Invalid listing type.', 422);
}
if (!in_array($category, ['House', 'Apartment', 'Plot', 'Villa', 'Commercial'], true)) {
    horizon_error('Invalid property category.', 422);
}

$oldImages = json_decode((string)$existing['images'], true) ?: [];
$oldVideos = json_decode((string)$existing['videos'], true) ?: [];
$oldAmenities = json_decode((string)$existing['amenities'], true) ?: [];

$images = array_key_exists('images', $body)
    ? horizon_sanitize_media_list($body['images'], $limits['maxImagesPerProperty'])
    : $oldImages;
if (empty($images)) {
    $images = $oldImages ?: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80&fm=webp'];
}

$videos = array_key_exists('videos', $body)
    ? horizon_sanitize_media_list($body['videos'], $limits['maxVideosPerProperty'])
    : $oldVideos;
$uploadedVideosCount = count(array_filter($videos, fn(string $v): bool => str_starts_with($v, '/uploads/videos/')));
if ($uploadedVideosCount > $limits['maxUploadedVideosPerProperty']) {
    horizon_error("Maximum {$limits['maxUploadedVideosPerProperty']} uploaded videos allowed per property.", 422);
}

$amenities = array_key_exists('amenities', $body) && is_array($body['amenities'])
    ? array_values(array_unique(array_filter(array_map(fn($a) => horizon_str($a, 60), $body['amenities']))))
    : $oldAmenities;

$slug = (string)$existing['slug'];
if ($isApprover && !empty($body['slug'])) {
    $slug = horizon_unique_property_slug($pdo, (string)$body['slug'], (int)$existing['id']);
}

$featured = $isApprover && array_key_exists('featured', $body) ? ($body['featured'] ? 1 : 0) : (int)$existing['featured'];

// Compute changed fields for admin audit visibility
$changed = [];
if ($title !== $existing['title']) $changed[] = 'Title';
if ($price !== (int)$existing['price']) $changed[] = 'Price';
if ($listingType !== $existing['listing_type']) $changed[] = 'Listing Type';
if ($category !== $existing['category']) $changed[] = 'Category';
if ($location !== $existing['location'] || $city !== $existing['city']) $changed[] = 'Location';
if ($description !== $existing['description']) $changed[] = 'Description';
if ($images !== $oldImages) $changed[] = 'Photos';
if ($videos !== $oldVideos) $changed[] = 'Videos';
if ($amenities !== $oldAmenities) $changed[] = 'Amenities';
if ($bedrooms !== (int)$existing['bedrooms'] || $bathrooms !== (int)$existing['bathrooms'] || $sqft !== (int)$existing['sqft']) {
    $changed[] = 'Specifications';
}

$upd = $pdo->prepare(
    'UPDATE properties SET
        slug = ?, title = ?, description = ?, price = ?, listing_type = ?, category = ?,
        location = ?, address = ?, city = ?, state = ?, zip_code = ?, bedrooms = ?,
        bathrooms = ?, sqft = ?, lot_size = ?, year_built = ?, garage = ?,
        images = ?, videos = ?, amenities = ?, featured = ?, owner_phone = ?
     WHERE id = ?'
);
$upd->execute([
    $slug,
    $title,
    $description,
    $price,
    $listingType,
    $category,
    $location,
    $address,
    $city,
    $state,
    $zipCode,
    $bedrooms,
    $bathrooms,
    $sqft,
    $lotSize !== '' ? $lotSize : null,
    $yearBuilt,
    $garage,
    json_encode($images, JSON_UNESCAPED_SLASHES),
    json_encode($videos, JSON_UNESCAPED_SLASHES),
    json_encode($amenities, JSON_UNESCAPED_UNICODE),
    $featured,
    $ownerPhone,
    (int)$existing['id'],
]);

// Remove discarded local files cleanly
$removedMedia = array_merge(array_diff($oldImages, $images), array_diff($oldVideos, $videos));
horizon_delete_local_uploads($removedMedia);

$freshStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
$freshStmt->execute([(int)$existing['id']]);
$updatedProperty = horizon_format_property($freshStmt->fetch());

$settings = horizon_get_settings_map($pdo);
$emailResult = ['sent' => false, 'recipient' => null, 'error' => null];

if (!$isApprover && $isOwner) {
    $auditId = horizon_audit_log(
        $pdo,
        'property_updated_by_owner',
        'property',
        $propUid,
        "Owner updated approved property '{$title}': " . (!empty($changed) ? implode(', ', $changed) : 'details'),
        $user,
        ['slug' => $slug, 'changedFields' => $changed, 'oldPrice' => (int)$existing['price'], 'newPrice' => $price]
    );
    $emailResult = horizon_send_admin_property_updated_email($updatedProperty, $user, $changed, $settings);
    horizon_update_audit_email_status($pdo, $auditId, (bool)$emailResult['sent'], $emailResult['recipient'] ?? null, $emailResult['error'] ?? null);
} else {
    horizon_audit_log(
        $pdo,
        'property_updated_by_admin',
        'property',
        $propUid,
        "Admin updated property '{$title}'",
        $user,
        ['slug' => $slug, 'changedFields' => $changed]
    );
}

horizon_json([
    'ok' => true,
    'property' => $updatedProperty,
    'emailNotified' => (bool)$emailResult['sent'],
]);
