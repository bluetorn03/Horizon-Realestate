<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();

$stmt = $pdo->query("SELECT * FROM properties WHERE status = 'approved' ORDER BY featured DESC, created_at DESC");
$rows = $stmt->fetchAll();

$items = array_map('horizon_format_property', $rows);
horizon_json([
    'ok' => true,
    'properties' => $items,
]);
