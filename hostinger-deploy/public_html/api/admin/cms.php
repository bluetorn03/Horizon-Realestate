<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/slug.php';

$pdo = horizon_db();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    horizon_require_permission($pdo, 'can_manage_content');

    $testimonials = array_map(fn($r) => [
        'id' => (int)$r['id'],
        'author' => $r['author'],
        'role' => $r['role'],
        'quote' => $r['quote'],
        'rating' => (int)$r['rating'],
        'avatar' => $r['avatar_url'],
        'sortOrder' => (int)$r['sort_order'],
        'isActive' => (bool)$r['is_active'],
    ], $pdo->query('SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC')->fetchAll());

    $advisors = array_map(fn($r) => [
        'id' => (int)$r['id'],
        'name' => $r['name'],
        'role' => $r['role'],
        'focus' => $r['focus'],
        'experience' => $r['experience'],
        'rera' => $r['rera'] ?? '',
        'phone' => $r['phone'],
        'email' => $r['email'],
        'photo' => $r['photo_url'],
        'sortOrder' => (int)$r['sort_order'],
        'isActive' => (bool)$r['is_active'],
    ], $pdo->query('SELECT * FROM advisors ORDER BY sort_order ASC, id ASC')->fetchAll());

    $insights = array_map(fn($r) => [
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
        'isPublished' => (bool)$r['is_published'],
    ], $pdo->query('SELECT * FROM insights ORDER BY sort_order ASC, id DESC')->fetchAll());

    $faqs = array_map(fn($r) => [
        'id' => (int)$r['id'],
        'q' => $r['question'],
        'a' => $r['answer'],
        'sortOrder' => (int)$r['sort_order'],
        'isActive' => (bool)$r['is_active'],
    ], $pdo->query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC')->fetchAll());

    horizon_json([
        'ok' => true,
        'testimonials' => $testimonials,
        'advisors' => $advisors,
        'insights' => $insights,
        'faqs' => $faqs,
    ]);
}

horizon_require_method('POST');
horizon_require_csrf();
$admin = horizon_require_permission($pdo, 'can_manage_content');
$body = horizon_read_json();
$entity = horizon_str($body['entity'] ?? '', 30);
$action = horizon_str($body['action'] ?? 'save', 20);
$data = is_array($body['data'] ?? null) ? $body['data'] : [];

if ($entity === 'testimonial') {
    $id = (int)($data['id'] ?? 0);
    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM testimonials WHERE id = ?')->execute([$id]);
        horizon_audit_log($pdo, 'cms_deleted', 'testimonial', (string)$id, "Deleted testimonial #{$id}", $admin);
        horizon_json(['ok' => true]);
    }
    $author = horizon_str($data['author'] ?? '', 120);
    $role = horizon_str($data['role'] ?? '', 140);
    $quote = horizon_str($data['quote'] ?? '', 2000);
    $rating = min(5, max(1, (int)($data['rating'] ?? 5)));
    $avatar = horizon_str($data['avatar'] ?? 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80&fm=webp', 500);
    $sortOrder = (int)($data['sortOrder'] ?? 0);
    $isActive = array_key_exists('isActive', $data) ? ($data['isActive'] ? 1 : 0) : 1;

    if ($author === '' || $quote === '') horizon_error('Author and quote are required.', 422);
    if ($id > 0) {
        $pdo->prepare('UPDATE testimonials SET author=?, role=?, quote=?, rating=?, avatar_url=?, sort_order=?, is_active=? WHERE id=?')
            ->execute([$author, $role, $quote, $rating, $avatar, $sortOrder, $isActive, $id]);
    } else {
        $pdo->prepare('INSERT INTO testimonials (author, role, quote, rating, avatar_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$author, $role, $quote, $rating, $avatar, $sortOrder, $isActive]);
        $id = (int)$pdo->lastInsertId();
    }
    horizon_audit_log($pdo, 'cms_saved', 'testimonial', (string)$id, "Saved testimonial by {$author}", $admin);
    horizon_json(['ok' => true, 'id' => $id]);
}

if ($entity === 'advisor') {
    $id = (int)($data['id'] ?? 0);
    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM advisors WHERE id = ?')->execute([$id]);
        horizon_audit_log($pdo, 'cms_deleted', 'advisor', (string)$id, "Deleted advisor #{$id}", $admin);
        horizon_json(['ok' => true]);
    }
    $name = horizon_str($data['name'] ?? '', 120);
    $role = horizon_str($data['role'] ?? '', 140);
    $focus = horizon_str($data['focus'] ?? '', 160);
    $experience = horizon_str($data['experience'] ?? '', 60);
    $rera = horizon_str($data['rera'] ?? '', 100);
    $phone = horizon_str($data['phone'] ?? '', 40);
    $email = horizon_str($data['email'] ?? '', 191);
    $photo = horizon_str($data['photo'] ?? 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80&fm=webp', 500);
    $sortOrder = (int)($data['sortOrder'] ?? 0);
    $isActive = array_key_exists('isActive', $data) ? ($data['isActive'] ? 1 : 0) : 1;

    if ($name === '' || $role === '') horizon_error('Advisor name and role are required.', 422);
    if ($id > 0) {
        $pdo->prepare('UPDATE advisors SET name=?, role=?, focus=?, experience=?, rera=?, phone=?, email=?, photo_url=?, sort_order=?, is_active=? WHERE id=?')
            ->execute([$name, $role, $focus, $experience, $rera, $phone, $email, $photo, $sortOrder, $isActive, $id]);
    } else {
        $pdo->prepare('INSERT INTO advisors (name, role, focus, experience, rera, phone, email, photo_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$name, $role, $focus, $experience, $rera, $phone, $email, $photo, $sortOrder, $isActive]);
        $id = (int)$pdo->lastInsertId();
    }
    horizon_audit_log($pdo, 'cms_saved', 'advisor', (string)$id, "Saved advisor {$name}", $admin);
    horizon_json(['ok' => true, 'id' => $id]);
}

if ($entity === 'insight') {
    $id = (int)($data['id'] ?? 0);
    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM insights WHERE id = ?')->execute([$id]);
        horizon_audit_log($pdo, 'cms_deleted', 'insight', (string)$id, "Deleted insight #{$id}", $admin);
        horizon_json(['ok' => true]);
    }
    $title = horizon_str($data['title'] ?? '', 200);
    $category = horizon_str($data['category'] ?? 'Market Outlook', 80);
    $excerpt = horizon_str($data['excerpt'] ?? '', 2000);
    $content = horizon_str($data['content'] ?? '', 12000);
    $date = horizon_str($data['date'] ?? date('j F Y'), 60);
    $readTime = horizon_str($data['readTime'] ?? '5 min read', 40);
    $image = horizon_str($data['image'] ?? 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80&fm=webp', 500);
    $sortOrder = (int)($data['sortOrder'] ?? 0);
    $isPublished = array_key_exists('isPublished', $data) ? ($data['isPublished'] ? 1 : 0) : 1;
    $slug = horizon_slugify((string)($data['slug'] ?? $title)) . ($id > 0 ? '' : '-' . substr(bin2hex(random_bytes(2)), 0, 4));

    if ($title === '' || $excerpt === '') horizon_error('Article title and excerpt are required.', 422);
    if ($id > 0) {
        $pdo->prepare('UPDATE insights SET category=?, title=?, excerpt=?, content=?, published_label=?, read_time=?, image_url=?, sort_order=?, is_published=? WHERE id=?')
            ->execute([$category, $title, $excerpt, $content, $date, $readTime, $image, $sortOrder, $isPublished, $id]);
    } else {
        $pdo->prepare('INSERT INTO insights (slug, category, title, excerpt, content, published_label, read_time, image_url, sort_order, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
            ->execute([$slug, $category, $title, $excerpt, $content, $date, $readTime, $image, $sortOrder, $isPublished]);
        $id = (int)$pdo->lastInsertId();
    }
    horizon_audit_log($pdo, 'cms_saved', 'insight', (string)$id, "Saved insight '{$title}'", $admin);
    horizon_json(['ok' => true, 'id' => $id]);
}

if ($entity === 'faq') {
    $id = (int)($data['id'] ?? 0);
    if ($action === 'delete') {
        $pdo->prepare('DELETE FROM faqs WHERE id = ?')->execute([$id]);
        horizon_audit_log($pdo, 'cms_deleted', 'faq', (string)$id, "Deleted FAQ #{$id}", $admin);
        horizon_json(['ok' => true]);
    }
    $q = horizon_str($data['q'] ?? '', 255);
    $a = horizon_str($data['a'] ?? '', 3000);
    $sortOrder = (int)($data['sortOrder'] ?? 0);
    $isActive = array_key_exists('isActive', $data) ? ($data['isActive'] ? 1 : 0) : 1;

    if ($q === '' || $a === '') horizon_error('Question and answer are required.', 422);
    if ($id > 0) {
        $pdo->prepare('UPDATE faqs SET question=?, answer=?, sort_order=?, is_active=? WHERE id=?')
            ->execute([$q, $a, $sortOrder, $isActive, $id]);
    } else {
        $pdo->prepare('INSERT INTO faqs (question, answer, sort_order, is_active) VALUES (?, ?, ?, ?)')
            ->execute([$q, $a, $sortOrder, $isActive]);
        $id = (int)$pdo->lastInsertId();
    }
    horizon_audit_log($pdo, 'cms_saved', 'faq', (string)$id, "Saved FAQ '{$q}'", $admin);
    horizon_json(['ok' => true, 'id' => $id]);
}

horizon_error('Unsupported CMS entity.', 400);
