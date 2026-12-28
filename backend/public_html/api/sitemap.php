<?php
declare(strict_types=1);

require_once __DIR__ . '/lib/db.php';

$pdo = horizon_db();
$baseUrl = horizon_site_url();

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=1800');

$staticPaths = [
    ['path' => '/', 'priority' => '1.0', 'freq' => 'daily'],
    ['path' => '/properties', 'priority' => '0.9', 'freq' => 'daily'],
    ['path' => '/about', 'priority' => '0.7', 'freq' => 'monthly'],
    ['path' => '/services', 'priority' => '0.7', 'freq' => 'monthly'],
    ['path' => '/agents', 'priority' => '0.7', 'freq' => 'monthly'],
    ['path' => '/insights', 'priority' => '0.8', 'freq' => 'weekly'],
    ['path' => '/contact', 'priority' => '0.7', 'freq' => 'monthly'],
];

echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";

foreach ($staticPaths as $item) {
    $loc = htmlspecialchars($baseUrl . $item['path'], ENT_XML1, 'UTF-8');
    echo "  <url>\n";
    echo "    <loc>{$loc}</loc>\n";
    echo "    <changefreq>{$item['freq']}</changefreq>\n";
    echo "    <priority>{$item['priority']}</priority>\n";
    echo "  </url>\n";
}

try {
    $rows = $pdo->query("SELECT slug, updated_at FROM properties WHERE status = 'approved' ORDER BY updated_at DESC")->fetchAll();
    foreach ($rows as $row) {
        $loc = htmlspecialchars($baseUrl . '/' . ltrim((string)$row['slug'], '/'), ENT_XML1, 'UTF-8');
        $lastmod = date('Y-m-d', strtotime((string)$row['updated_at']));
        echo "  <url>\n";
        echo "    <loc>{$loc}</loc>\n";
        echo "    <lastmod>{$lastmod}</lastmod>\n";
        echo "    <changefreq>weekly</changefreq>\n";
        echo "    <priority>0.85</priority>\n";
        echo "  </url>\n";
    }
} catch (Throwable $e) {
    // Keep valid XML even if DB is temporarily unavailable
}

echo "</urlset>\n";
