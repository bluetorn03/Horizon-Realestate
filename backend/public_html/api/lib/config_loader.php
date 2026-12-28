<?php
declare(strict_types=1);

/**
 * Loads private server configuration strictly from outside public_html/
 * and provides request/response utilities shared across all API endpoints.
 */

if (PHP_SAPI !== 'cli') {
    @ini_set('display_errors', '0');
}

function horizon_parse_ini_bytes(string $val): int
{
    $val = trim($val);
    if ($val === '' || $val === '-1') {
        return PHP_INT_MAX;
    }
    $unit = strtolower(substr($val, -1));
    $num = (int)$val;
    return match ($unit) {
        'g' => $num * 1024 * 1024 * 1024,
        'm' => $num * 1024 * 1024,
        'k' => $num * 1024,
        default => $num,
    };
}

function horizon_config(): array
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }

    $candidates = [];
    $envPath = getenv('HORIZON_CONFIG_PATH');
    if (is_string($envPath) && $envPath !== '') {
        $candidates[] = $envPath;
    }

    // Standard Hostinger domain layout: .../domains/domain.com/public_html/api/lib
    $candidates[] = dirname(__DIR__, 3) . '/horizon-private/config.php';
    // Account-level shared Hostinger layout: .../u123456/horizon-private/config.php
    $candidates[] = dirname(__DIR__, 4) . '/horizon-private/config.php';

    $configPath = null;
    foreach ($candidates as $path) {
        if (is_string($path) && is_file($path) && is_readable($path)) {
            $configPath = $path;
            break;
        }
    }

    if ($configPath === null) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'ok' => false,
            'error' => 'Private server configuration not found. Place config.php outside public_html at ../horizon-private/config.php.',
        ]);
        exit;
    }

    $loaded = require $configPath;
    if (!is_array($loaded)) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'ok' => false,
            'error' => 'Invalid private config.php format.',
        ]);
        exit;
    }

    $tz = $loaded['app']['timezone'] ?? 'Asia/Kolkata';
    if (is_string($tz) && $tz !== '') {
        @date_default_timezone_set($tz);
    }

    $loaded['_meta'] = ['config_path' => $configPath];
    $cached = $loaded;
    return $cached;
}

function horizon_is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string)$_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') {
        return true;
    }
    if (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443) {
        return true;
    }
    return false;
}

function horizon_site_url(): string
{
    $cfg = horizon_config();
    $configured = trim((string)($cfg['app']['site_url'] ?? ''));
    if ($configured !== '' && preg_match('#^https?://[a-zA-Z0-9.\-:]+#', $configured)) {
        return rtrim($configured, '/');
    }

    $rawHost = (string)($_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost');
    // Strict Host header sanitization against host header injection
    if (!preg_match('/^[a-zA-Z0-9.\-]+(:\d{1,5})?$/', $rawHost)) {
        $rawHost = 'localhost';
    }
    $scheme = horizon_is_https() ? 'https' : 'http';
    return $scheme . '://' . $rawHost;
}

function horizon_json(mixed $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function horizon_error(string $message, int $status = 400, array $extra = []): never
{
    horizon_json(array_merge(['ok' => false, 'error' => $message], $extra), $status);
}

function horizon_read_json(): array
{
    $raw = file_get_contents('php://input');
    if (!is_string($raw) || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        horizon_error('Malformed JSON request body.', 400);
    }
    return $decoded;
}

function horizon_client_ip(): string
{
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'REMOTE_ADDR'] as $key) {
        $val = $_SERVER[$key] ?? '';
        if (is_string($val) && $val !== '') {
            $first = trim(explode(',', $val)[0]);
            if (filter_var($first, FILTER_VALIDATE_IP)) {
                return $first;
            }
        }
    }
    return '0.0.0.0';
}

function horizon_str(mixed $value, int $maxLen = 500): string
{
    $text = trim((string)($value ?? ''));
    if ($maxLen > 0 && mb_strlen($text, 'UTF-8') > $maxLen) {
        return mb_substr($text, 0, $maxLen, 'UTF-8');
    }
    return $text;
}

function horizon_uid(string $prefix = 'hrz'): string
{
    return $prefix . '_' . bin2hex(random_bytes(8));
}

function horizon_format_inr(int|float $amount, string $listingType = 'sale'): string
{
    if ($listingType === 'rent') {
        return '₹ ' . number_format((float)$amount, 0, '.', ',') . ' / Month';
    }
    if ($amount >= 10000000) {
        $cr = round($amount / 10000000, 2);
        return '₹ ' . rtrim(rtrim(number_format($cr, 2, '.', ''), '0'), '.') . ' Cr';
    }
    if ($amount >= 100000) {
        $lakhs = round($amount / 100000, 2);
        return '₹ ' . rtrim(rtrim(number_format($lakhs, 2, '.', ''), '0'), '.') . ' L';
    }
    return '₹ ' . number_format((float)$amount, 0, '.', ',');
}

function horizon_media_limits(): array
{
    $cfg = horizon_config();
    $media = $cfg['media'] ?? [];
    $maxImageMb = max(1, (int)($media['max_image_size_mb'] ?? 5));
    $maxVideoMb = max(1, (int)($media['max_video_size_mb'] ?? 25));

    $phpUploadMax = horizon_parse_ini_bytes((string)ini_get('upload_max_filesize'));
    $phpPostMax = horizon_parse_ini_bytes((string)ini_get('post_max_size'));
    $serverMaxBytes = min($phpUploadMax, $phpPostMax);

    $effectiveImageBytes = min($maxImageMb * 1024 * 1024, $serverMaxBytes);
    $effectiveVideoBytes = min($maxVideoMb * 1024 * 1024, $serverMaxBytes);

    return [
        'maxImagesPerProperty' => max(1, (int)($media['max_images_per_property'] ?? 10)),
        'maxImageSizeMb' => $maxImageMb,
        'maxImageBytes' => $effectiveImageBytes,
        'webpQuality' => min(95, max(50, (int)($media['webp_quality'] ?? 82))),
        'maxImageDimension' => max(800, (int)($media['max_image_dimension'] ?? 1920)),
        'maxVideosPerProperty' => max(0, (int)($media['max_videos_per_property'] ?? 3)),
        'maxUploadedVideosPerProperty' => max(0, (int)($media['max_uploaded_videos_per_property'] ?? 2)),
        'maxVideoSizeMb' => max(1, (int)floor($effectiveVideoBytes / (1024 * 1024))),
        'maxVideoBytes' => $effectiveVideoBytes,
        'serverUploadLimitMb' => $serverMaxBytes === PHP_INT_MAX ? 128 : (int)floor($serverMaxBytes / (1024 * 1024)),
    ];
}
