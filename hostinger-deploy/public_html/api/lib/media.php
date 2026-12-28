<?php
declare(strict_types=1);

require_once __DIR__ . '/config_loader.php';

/**
 * Handles secure property image conversion (.webp via GD with EXIF stripping),
 * video upload validation, external media URL validation, and upload cleanup.
 */

function horizon_uploads_root(): string
{
    return dirname(__DIR__, 2) . '/uploads';
}

function horizon_ensure_upload_dir(string $subFolder): string
{
    $root = horizon_uploads_root();
    $target = $root . '/' . trim($subFolder, '/');
    if (!is_dir($target) && !mkdir($target, 0755, true) && !is_dir($target)) {
        throw new RuntimeException('Server upload directory could not be initialized.');
    }
    return $target;
}

function horizon_detect_mime(string $filePath): string
{
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($filePath);
    return is_string($mime) ? strtolower($mime) : '';
}

function horizon_process_image_upload(array $file): string
{
    $limits = horizon_media_limits();
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $errCode = (int)($file['error'] ?? -1);
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            throw new RuntimeException('Image exceeds server upload size limit.');
        }
        throw new RuntimeException('Failed to upload image file.');
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');
    if ($tmpPath === '' || !is_uploaded_file($tmpPath) && !is_file($tmpPath)) {
        throw new RuntimeException('Invalid uploaded image file.');
    }

    $size = (int)($file['size'] ?? filesize($tmpPath));
    if ($size <= 0 || $size > $limits['maxImageBytes']) {
        $maxMb = $limits['maxImageSizeMb'];
        throw new RuntimeException("Image size must be under {$maxMb} MB.");
    }

    $mime = horizon_detect_mime($tmpPath);
    $allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!in_array($mime, $allowed, true)) {
        throw new RuntimeException('Only JPG, PNG, and WebP images are supported.');
    }

    $info = @getimagesize($tmpPath);
    if (!is_array($info) || ($info[0] ?? 0) <= 0 || ($info[1] ?? 0) <= 0) {
        throw new RuntimeException('Uploaded file is not a valid image.');
    }

    $srcW = (int)$info[0];
    $srcH = (int)$info[1];
    if ($srcW > 10000 || $srcH > 10000) {
        throw new RuntimeException('Image resolution exceeds safe dimensions (max 10000px).');
    }

    $destDir = horizon_ensure_upload_dir('properties');
    $gdOk = function_exists('imagewebp') && function_exists('imagecreatetruecolor');

    if (!$gdOk) {
        $ext = match ($mime) {
            'image/webp' => 'webp',
            'image/png' => 'png',
            default => 'jpg',
        };
        $filename = 'prop_' . bin2hex(random_bytes(10)) . '.' . $ext;
        $destPath = $destDir . '/' . $filename;
        if (!@move_uploaded_file($tmpPath, $destPath) && !@copy($tmpPath, $destPath)) {
            throw new RuntimeException('Unable to save uploaded image.');
        }
        return '/uploads/properties/' . $filename;
    }

    $srcImg = match ($mime) {
        'image/jpeg' => @imagecreatefromjpeg($tmpPath),
        'image/png' => @imagecreatefrompng($tmpPath),
        'image/webp' => @imagecreatefromwebp($tmpPath),
        default => false,
    };

    if (!$srcImg) {
        throw new RuntimeException('Unable to decode uploaded image.');
    }

    // Correct orientation from JPEG EXIF before redrawing cleanly (strips GPS/EXIF automatically)
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $exif = @exif_read_data($tmpPath);
        $orientation = (int)($exif['Orientation'] ?? 1);
        $srcImg = match ($orientation) {
            3 => imagerotate($srcImg, 180, 0) ?: $srcImg,
            6 => imagerotate($srcImg, -90, 0) ?: $srcImg,
            8 => imagerotate($srcImg, 90, 0) ?: $srcImg,
            default => $srcImg,
        };
        $srcW = imagesx($srcImg);
        $srcH = imagesy($srcImg);
    }

    $maxDim = $limits['maxImageDimension'];
    $scale = 1.0;
    if ($srcW > $maxDim || $srcH > $maxDim) {
        $scale = min($maxDim / $srcW, $maxDim / $srcH);
    }
    $dstW = max(1, (int)round($srcW * $scale));
    $dstH = max(1, (int)round($srcH * $scale));

    $dstImg = imagecreatetruecolor($dstW, $dstH);
    imagealphablending($dstImg, false);
    imagesavealpha($dstImg, true);
    $transparent = imagecolorallocatealpha($dstImg, 0, 0, 0, 127);
    imagefilledrectangle($dstImg, 0, 0, $dstW, $dstH, $transparent);
    imagecopyresampled($dstImg, $srcImg, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);

    $filename = 'prop_' . bin2hex(random_bytes(10)) . '.webp';
    $destPath = $destDir . '/' . $filename;
    $written = imagewebp($dstImg, $destPath, $limits['webpQuality']);

    imagedestroy($srcImg);
    imagedestroy($dstImg);

    if (!$written || !is_file($destPath)) {
        throw new RuntimeException('Failed converting image to WebP.');
    }

    return '/uploads/properties/' . $filename;
}

function horizon_process_video_upload(array $file): string
{
    $limits = horizon_media_limits();
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        $errCode = (int)($file['error'] ?? -1);
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            throw new RuntimeException("Video exceeds server limit ({$limits['maxVideoSizeMb']} MB). Use a YouTube/Vimeo link for larger tours.");
        }
        throw new RuntimeException('Failed to upload video file.');
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');
    if ($tmpPath === '' || (!is_uploaded_file($tmpPath) && !is_file($tmpPath))) {
        throw new RuntimeException('Invalid uploaded video file.');
    }

    $size = (int)($file['size'] ?? filesize($tmpPath));
    if ($size <= 0 || $size > $limits['maxVideoBytes']) {
        $maxMb = $limits['maxVideoSizeMb'];
        throw new RuntimeException("Video size must be under {$maxMb} MB. For larger walkthroughs, paste a YouTube or Vimeo link.");
    }

    $mime = horizon_detect_mime($tmpPath);
    $ext = match ($mime) {
        'video/mp4' => 'mp4',
        'video/webm' => 'webm',
        'video/quicktime' => 'mp4',
        default => '',
    };

    if ($ext === '') {
        throw new RuntimeException('Only MP4 and WebM videos are allowed for direct upload.');
    }

    $destDir = horizon_ensure_upload_dir('videos');
    $filename = 'vid_' . bin2hex(random_bytes(10)) . '.' . $ext;
    $destPath = $destDir . '/' . $filename;

    if (!@move_uploaded_file($tmpPath, $destPath) && !@copy($tmpPath, $destPath)) {
        throw new RuntimeException('Unable to store uploaded video.');
    }

    return '/uploads/videos/' . $filename;
}

function horizon_sanitize_media_url(string $url): ?string
{
    $url = trim($url);
    if ($url === '' || strlen($url) > 600) {
        return null;
    }
    if (str_starts_with($url, '/uploads/')) {
        if (str_contains($url, '..') || !preg_match('#^/uploads/(properties|videos)/[a-zA-Z0-9._-]+$#', $url)) {
            return null;
        }
        return $url;
    }
    if (!preg_match('#^https?://#i', $url)) {
        return null;
    }
    if (!filter_var($url, FILTER_VALIDATE_URL)) {
        return null;
    }
    return $url;
}

function horizon_sanitize_media_list(mixed $items, int $maxCount): array
{
    if (!is_array($items)) {
        return [];
    }
    $clean = [];
    foreach ($items as $item) {
        if (!is_string($item)) {
            continue;
        }
        $safe = horizon_sanitize_media_url($item);
        if ($safe !== null && !in_array($safe, $clean, true)) {
            $clean[] = $safe;
            if (count($clean) >= $maxCount) {
                break;
            }
        }
    }
    return $clean;
}

function horizon_delete_local_uploads(array $urls): void
{
    $rootReal = realpath(horizon_uploads_root());
    if ($rootReal === false) {
        return;
    }
    foreach ($urls as $url) {
        if (!is_string($url) || !str_starts_with($url, '/uploads/')) {
            continue;
        }
        $candidate = horizon_uploads_root() . '/' . substr($url, strlen('/uploads/'));
        $real = realpath($candidate);
        if ($real !== false && str_starts_with($real, $rootReal . DIRECTORY_SEPARATOR) && is_file($real)) {
            @unlink($real);
        }
    }
}
