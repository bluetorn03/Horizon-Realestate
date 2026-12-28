<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/media.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_permission($pdo, 'can_list_properties');

horizon_rate_limit($pdo, 'upload_img:' . $user['id'], 60, 900);

$contentLen = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
$postMax = horizon_parse_ini_bytes((string)ini_get('post_max_size'));
if ($contentLen > 0 && $postMax > 0 && $contentLen > $postMax) {
    horizon_error('Uploaded image exceeds the server POST size limit.', 413);
}

$files = [];
if (!empty($_FILES['file'])) {
    $files[] = $_FILES['file'];
} elseif (!empty($_FILES['files']) && is_array($_FILES['files']['name'])) {
    $count = count($_FILES['files']['name']);
    for ($i = 0; $i < $count; $i++) {
        $files[] = [
            'name' => $_FILES['files']['name'][$i],
            'type' => $_FILES['files']['type'][$i],
            'tmp_name' => $_FILES['files']['tmp_name'][$i],
            'error' => $_FILES['files']['error'][$i],
            'size' => $_FILES['files']['size'][$i],
        ];
    }
}

if (empty($files)) {
    horizon_error('No image file was received.', 422);
}

$limits = horizon_media_limits();
if (count($files) > $limits['maxImagesPerProperty']) {
    horizon_error("You can upload at most {$limits['maxImagesPerProperty']} images in one batch.", 422);
}

$urls = [];
try {
    foreach ($files as $f) {
        $urls[] = horizon_process_image_upload($f);
    }
} catch (Throwable $e) {
    if (!empty($urls)) {
        horizon_delete_local_uploads($urls);
    }
    horizon_error($e->getMessage(), 422);
}

horizon_json([
    'ok' => true,
    'urls' => $urls,
    'url' => $urls[0] ?? null,
], 201);
