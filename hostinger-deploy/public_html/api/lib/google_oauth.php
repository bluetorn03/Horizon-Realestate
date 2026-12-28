<?php
declare(strict_types=1);

require_once __DIR__ . '/config_loader.php';

/**
 * Pure PHP RS256 Google Identity Services ID Token verifier.
 * Follows https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
 */

function horizon_base64url_decode(string $input): string
{
    $remainder = strlen($input) % 4;
    if ($remainder > 0) {
        $input .= str_repeat('=', 4 - $remainder);
    }
    $decoded = base64_decode(strtr($input, '-_', '+/'), true);
    return is_string($decoded) ? $decoded : '';
}

function horizon_fetch_google_certs(bool $forceRefresh = false): array
{
    // Allows deterministic automated QA tests using a local RSA keypair without mocking code paths
    $testCertFile = getenv('HORIZON_GOOGLE_TEST_CERTS');
    if (is_string($testCertFile) && $testCertFile !== '' && is_file($testCertFile)) {
        $raw = file_get_contents($testCertFile);
        $parsed = json_decode((string)$raw, true);
        if (is_array($parsed)) {
            return $parsed;
        }
    }

    $cacheFile = rtrim(sys_get_temp_dir(), '/\\') . '/horizon_google_oauth_certs.json';
    if (!$forceRefresh && is_file($cacheFile)) {
        $cached = json_decode((string)@file_get_contents($cacheFile), true);
        if (is_array($cached) && ($cached['expires_at'] ?? 0) > time() && !empty($cached['certs'])) {
            return $cached['certs'];
        }
    }

    $url = 'https://www.googleapis.com/oauth2/v1/certs';
    $body = '';
    $maxAge = 3600;

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HEADER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_SSL_VERIFYHOST => 2,
        ]);
        $resp = curl_exec($ch);
        $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = (int)curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        if (is_string($resp) && $status === 200) {
            $headers = substr($resp, 0, $headerSize);
            $body = substr($resp, $headerSize);
            if (preg_match('/max-age=(\d+)/i', $headers, $m)) {
                $maxAge = max(300, min(86400, (int)$m[1]));
            }
        }
    } else {
        $ctx = stream_context_create(['http' => ['timeout' => 8]]);
        $fetched = @file_get_contents($url, false, $ctx);
        if (is_string($fetched)) {
            $body = $fetched;
        }
    }

    $certs = json_decode($body, true);
    if (!is_array($certs) || empty($certs)) {
        throw new RuntimeException('Unable to fetch Google public verification certificates.');
    }

    @file_put_contents($cacheFile, json_encode([
        'expires_at' => time() + $maxAge,
        'certs' => $certs,
    ]), LOCK_EX);

    return $certs;
}

function horizon_verify_google_id_token(string $idToken, string $expectedClientId): array
{
    if ($expectedClientId === '') {
        throw new RuntimeException('Google Client ID is not configured on the server.');
    }

    $parts = explode('.', trim($idToken));
    if (count($parts) !== 3) {
        throw new RuntimeException('Invalid Google ID token structure.');
    }

    [$headerB64, $payloadB64, $sigB64] = $parts;
    $header = json_decode(horizon_base64url_decode($headerB64), true);
    $claims = json_decode(horizon_base64url_decode($payloadB64), true);
    $signature = horizon_base64url_decode($sigB64);

    if (!is_array($header) || !is_array($claims) || $signature === '') {
        throw new RuntimeException('Unable to decode Google ID token.');
    }

    if (($header['alg'] ?? '') !== 'RS256') {
        throw new RuntimeException('Unsupported Google token algorithm.');
    }

    $kid = (string)($header['kid'] ?? '');
    if ($kid === '') {
        throw new RuntimeException('Google token missing key identifier.');
    }

    $certs = horizon_fetch_google_certs(false);
    if (!isset($certs[$kid])) {
        $certs = horizon_fetch_google_certs(true);
    }
    if (!isset($certs[$kid]) || !is_string($certs[$kid])) {
        throw new RuntimeException('Google signing key not recognized.');
    }

    $pubKey = openssl_pkey_get_public($certs[$kid]);
    if ($pubKey === false) {
        throw new RuntimeException('Failed reading Google public certificate.');
    }

    $signedData = $headerB64 . '.' . $payloadB64;
    $verified = openssl_verify($signedData, $signature, $pubKey, OPENSSL_ALGO_SHA256);
    if ($verified !== 1) {
        throw new RuntimeException('Google ID token signature verification failed.');
    }

    $aud = (string)($claims['aud'] ?? '');
    if ($aud !== $expectedClientId) {
        throw new RuntimeException('Google token audience mismatch.');
    }

    $iss = (string)($claims['iss'] ?? '');
    if (!in_array($iss, ['accounts.google.com', 'https://accounts.google.com'], true)) {
        throw new RuntimeException('Google token issuer mismatch.');
    }

    $exp = (int)($claims['exp'] ?? 0);
    if ($exp < time() - 60) {
        throw new RuntimeException('Google session expired. Please try again.');
    }

    $sub = horizon_str($claims['sub'] ?? '', 120);
    $email = strtolower(horizon_str($claims['email'] ?? '', 191));
    $emailVerified = !empty($claims['email_verified']);
    if ($sub === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('Google token missing required identity claims.');
    }

    $hd = horizon_str($claims['hd'] ?? '', 120);
    $isAuthoritative = str_ends_with($email, '@gmail.com') || ($emailVerified && $hd !== '');

    return [
        'sub' => $sub,
        'email' => $email,
        'email_verified' => $emailVerified,
        'is_authoritative' => $isAuthoritative,
        'name' => horizon_str($claims['name'] ?? explode('@', $email)[0], 120),
        'picture' => horizon_str($claims['picture'] ?? '', 500),
        'hd' => $hd,
    ];
}
