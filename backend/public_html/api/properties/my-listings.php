<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();
$user = horizon_require_user($pdo);

$stmt = $pdo->prepare('SELECT * FROM properties WHERE owner_id = ? ORDER BY created_at DESC');
$stmt->execute([(int)$user['id']]);
$rows = $stmt->fetchAll();

horizon_json([
    'ok' => true,
    'properties' => array_map('horizon_format_property', $rows),
]);
