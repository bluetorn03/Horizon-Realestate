<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/media.php';

horizon_require_method('POST');
horizon_require_csrf();
$pdo = horizon_db();
$user = horizon_require_permission($pdo, 'can_list_properties');

horizon_rate_limit($pdo, 'upload_vid:' . $user['id'], 15, 900);

$limits = horizon_media_limits();
$contentLen = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
$postMax = horizon_parse_ini_bytes((string)ini_get('post_max_size'));
if ($contentLen > 0 && $postMax > 0 && $contentLen > $postMax) {
    horizon_error("Video exceeds server limit ({$limits['maxVideoSizeMb']} MB). Paste a YouTube/Vimeo link for larger tours.", 413);
}

if (empty($_FILES['file'])) {
    horizon_error('No video file was received.', 422);
}

try {
    $url = horizon_process_video_upload($_FILES['file']);
} catch (Throwable $e) {
    horizon_error($e->getMessage(), 422);
}

horizon_json([
    'ok' => true,
    'url' => $url,
], 201);
