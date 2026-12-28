<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/slug.php';
require_once __DIR__ . '/../lib/media.php';
require_once __DIR__ . '/../lib/mailer.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_permission($pdo, 'can_list_properties');

horizon_rate_limit($pdo, 'prop_create:' . $user['id'], 20, 3600);

$body = horizon_read_json();
$limits = horizon_media_limits();

$title = horizon_str($body['title'] ?? '', 180);
$description = horizon_str($body['description'] ?? '', 5000);
$price = (int)($body['price'] ?? 0);
$listingType = horizon_str($body['listingType'] ?? 'sale', 20);
$category = horizon_str($body['category'] ?? 'House', 30);
$location = horizon_str($body['location'] ?? '', 180);
$address = horizon_str($body['address'] ?? $location, 220);
$city = horizon_str($body['city'] ?? '', 100);
$state = horizon_str($body['state'] ?? '', 100);
$zipCode = horizon_str($body['zipCode'] ?? '', 20);
$bedrooms = max(0, (int)($body['bedrooms'] ?? 0));
$bathrooms = max(0, (int)($body['bathrooms'] ?? 0));
$sqft = max(0, (int)($body['sqft'] ?? 0));
$lotSize = horizon_str($body['lotSize'] ?? '', 80);
$yearBuilt = isset($body['yearBuilt']) && is_numeric($body['yearBuilt']) ? (int)$body['yearBuilt'] : null;
$garage = max(0, (int)($body['garage'] ?? 0));
$ownerPhone = horizon_str($body['ownerPhone'] ?? ($user['phone'] ?? ''), 40);

if ($title === '' || $price <= 0 || $location === '' || $city === '') {
    horizon_error('Title, valid INR price, location, and city are required.', 422);
}
if (!in_array($listingType, ['sale', 'rent', 'commercial'], true)) {
    horizon_error('Invalid listing type.', 422);
}
if (!in_array($category, ['House', 'Apartment', 'Plot', 'Villa', 'Commercial'], true)) {
    horizon_error('Invalid property category.', 422);
}

$images = horizon_sanitize_media_list($body['images'] ?? [], $limits['maxImagesPerProperty']);
if (empty($images)) {
    $images = ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80&fm=webp'];
}

$videos = horizon_sanitize_media_list($body['videos'] ?? [], $limits['maxVideosPerProperty']);
$uploadedVideosCount = count(array_filter($videos, fn(string $v): bool => str_starts_with($v, '/uploads/videos/')));
if ($uploadedVideosCount > $limits['maxUploadedVideosPerProperty']) {
    horizon_error("Maximum {$limits['maxUploadedVideosPerProperty']} uploaded videos allowed per property.", 422);
}

$amenitiesRaw = is_array($body['amenities'] ?? null) ? $body['amenities'] : [];
$amenities = array_values(array_unique(array_filter(array_map(fn($a) => horizon_str($a, 60), $amenitiesRaw))));

$canAutoApprove = horizon_user_has_permission($user, 'can_approve_properties') && !empty($body['autoApprove']);
$featured = (horizon_user_has_permission($user, 'can_approve_properties') && !empty($body['featured'])) ? 1 : 0;
$status = $canAutoApprove ? 'approved' : 'pending_approval';

$uid = horizon_uid('prop');
$slug = horizon_unique_property_slug($pdo, $title);

$stmt = $pdo->prepare(
    'INSERT INTO properties (
        uid, slug, title, description, price, listing_type, category, location, address,
        city, state, zip_code, bedrooms, bathrooms, sqft, lot_size, year_built, garage,
        images, videos, amenities, featured, status, owner_id, owner_uid, owner_name,
        owner_email, owner_phone, owner_photo, approved_by, approved_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);

$stmt->execute([
    $uid,
    $slug,
    $title,
    $description !== '' ? $description : 'Luxury architectural listing curated on Horizon Estates.',
    $price,
    $listingType,
    $category,
    $location,
    $address !== '' ? $address : $location,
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
    $status,
    (int)$user['id'],
    $user['uid'],
    $user['displayName'],
    $user['email'],
    $ownerPhone,
    $user['photoURL'] ?? null,
    $canAutoApprove ? (int)$user['id'] : null,
    $canAutoApprove ? date('Y-m-d H:i:s') : null,
]);

$createdStmt = $pdo->prepare('SELECT * FROM properties WHERE uid = ? LIMIT 1');
$createdStmt->execute([$uid]);
$createdProperty = horizon_format_property($createdStmt->fetch());

$settings = horizon_get_settings_map($pdo);
$emailResult = ['sent' => false, 'recipient' => null, 'error' => null];

if ($status === 'pending_approval') {
    $auditId = horizon_audit_log(
        $pdo,
        'property_submitted',
        'property',
        $uid,
        "New listing awaiting approval: {$title} by {$user['displayName']} ({$user['email']})",
        $user,
        ['slug' => $slug, 'price' => $price, 'location' => $location, 'ownerPhone' => $ownerPhone]
    );
    $emailResult = horizon_send_admin_property_submitted_email($createdProperty, $user, $settings);
    horizon_update_audit_email_status($pdo, $auditId, (bool)$emailResult['sent'], $emailResult['recipient'] ?? null, $emailResult['error'] ?? null);
} else {
    horizon_audit_log(
        $pdo,
        'property_created_approved',
        'property',
        $uid,
        "Admin published listing directly: {$title}",
        $user,
        ['slug' => $slug, 'price' => $price]
    );
}

horizon_json([
    'ok' => true,
    'property' => $createdProperty,
    'pendingApproval' => $status === 'pending_approval',
    'emailNotified' => (bool)$emailResult['sent'],
    'message' => $status === 'pending_approval'
        ? 'Your property has been submitted to our admin team for approval. Once approved, it will automatically go live on the website.'
        : 'Property listing published successfully.',
], 201);
