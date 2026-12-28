<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/auth.php';

horizon_require_method('GET');
$cfg = horizon_config();
$pdo = horizon_db();

$user = horizon_current_user($pdo);
$csrf = horizon_csrf_token();
$settings = horizon_get_settings_map($pdo);

$testimonials = [];
$advisors = [];
$insights = [];
$faqs = [];

try {
    $tRows = $pdo->query('SELECT id, author, role, quote, rating, avatar_url, sort_order FROM testimonials WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    foreach ($tRows as $r) {
        $testimonials[] = [
            'id' => (int)$r['id'],
            'author' => $r['author'],
            'role' => $r['role'],
            'quote' => $r['quote'],
            'rating' => (int)$r['rating'],
            'avatar' => $r['avatar_url'],
            'sortOrder' => (int)$r['sort_order'],
        ];
    }

    $aRows = $pdo->query('SELECT id, name, role, focus, experience, rera, phone, email, photo_url, sort_order FROM advisors WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    foreach ($aRows as $r) {
        $advisors[] = [
            'id' => (int)$r['id'],
            'name' => $r['name'],
            'role' => $r['role'],
            'focus' => $r['focus'],
            'experience' => $r['experience'],
            'rera' => $r['rera'],
            'phone' => $r['phone'],
            'email' => $r['email'],
            'photo' => $r['photo_url'],
            'sortOrder' => (int)$r['sort_order'],
        ];
    }

    $iRows = $pdo->query('SELECT id, slug, category, title, excerpt, content, published_label, read_time, image_url, sort_order FROM insights WHERE is_published = 1 ORDER BY sort_order ASC, id DESC')->fetchAll();
    foreach ($iRows as $r) {
        $insights[] = [
            'id' => (int)$r['id'],
            'slug' => $r['slug'],
            'category' => $r['category'],
            'title' => $r['title'],
            'excerpt' => $r['excerpt'],
            'content' => $r['content'] ?? '',
            'date' => $r['published_label'],
            'readTime' => $r['read_time'],
            'image' => $r['image_url'],
            'sortOrder' => (int)$r['sort_order'],
        ];
    }

    $fRows = $pdo->query('SELECT id, question, answer, sort_order FROM faqs WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
    foreach ($fRows as $r) {
        $faqs[] = [
            'id' => (int)$r['id'],
            'q' => $r['question'],
            'a' => $r['answer'],
            'sortOrder' => (int)$r['sort_order'],
        ];
    }
} catch (Throwable $e) {
    // Gracefully fallback if optional CMS tables haven't been created yet
}

$statsParsed = json_decode((string)($settings['stats_json'] ?? '[]'), true);

horizon_json([
    'ok' => true,
    'user' => $user,
    'csrfToken' => $csrf,
    'googleClientId' => trim((string)($cfg['auth']['google_client_id'] ?? '')),
    'hasSuperAdmin' => horizon_has_super_admin($pdo),
    'enableDemoLogin' => !empty($cfg['app']['enable_demo_login']),
    'siteUrl' => horizon_site_url(),
    'mediaLimits' => horizon_media_limits(),
    'settings' => [
        'siteName' => $settings['site_name'],
        'tagline' => $settings['tagline'],
        'headquarters' => $settings['headquarters'],
        'phone' => $settings['phone'],
        'tollFree' => $settings['toll_free'],
        'email' => $settings['public_email'],
        'hours' => $settings['hours'],
        'rera' => $settings['rera'],
        'founded' => (int)$settings['founded'],
        'stats' => is_array($statsParsed) ? $statsParsed : [],
    ],
    'cms' => [
        'testimonials' => $testimonials,
        'advisors' => $advisors,
        'insights' => $insights,
        'faqs' => $faqs,
    ],
]);
