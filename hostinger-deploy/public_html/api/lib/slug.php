<?php
declare(strict_types=1);

/**
 * Generates clean SEO URLs for root-level property routing (domain.com/<slug>)
 * while guaranteeing zero collisions with React static routes or server directories.
 */

const HORIZON_RESERVED_SLUGS = [
    '',
    'home',
    'properties',
    'property',
    'about',
    'services',
    'agents',
    'advisors',
    'insights',
    'blog',
    'contact',
    'admin',
    'reset-password',
    'login',
    'signup',
    'register',
    'api',
    'uploads',
    'assets',
    'horizon-private',
    'sitemap.xml',
    'sitemap',
    'robots.txt',
    'favicon.svg',
    'favicon.ico',
    'index.html',
];

function horizon_slugify(string $text): string
{
    $text = mb_strtolower(trim($text), 'UTF-8');
    $transliterated = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text);
    if (is_string($transliterated) && $transliterated !== '') {
        $text = $transliterated;
    }
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    if (strlen($text) > 120) {
        $text = rtrim(substr($text, 0, 120), '-');
    }
    if ($text === '' || in_array($text, HORIZON_RESERVED_SLUGS, true)) {
        $text = ($text !== '' ? $text . '-' : '') . 'property';
    }
    return $text;
}

function horizon_unique_property_slug(PDO $pdo, string $title, ?int $excludeDbId = null): string
{
    $base = horizon_slugify($title);
    $candidate = $base;
    $suffix = 2;

    while (true) {
        if (!in_array($candidate, HORIZON_RESERVED_SLUGS, true)) {
            if ($excludeDbId !== null) {
                $stmt = $pdo->prepare('SELECT id FROM properties WHERE slug = ? AND id != ? LIMIT 1');
                $stmt->execute([$candidate, $excludeDbId]);
            } else {
                $stmt = $pdo->prepare('SELECT id FROM properties WHERE slug = ? LIMIT 1');
                $stmt->execute([$candidate]);
            }
            if (!$stmt->fetch()) {
                return $candidate;
            }
        }
        $candidate = substr($base, 0, 110) . '-' . $suffix;
        $suffix++;
    }
}
