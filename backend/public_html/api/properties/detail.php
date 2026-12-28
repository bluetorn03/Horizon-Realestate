<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();

$key = horizon_str($_GET['key'] ?? '', 180);
if ($key === '') {
    horizon_error('Missing property slug or ID.', 400);
}

$stmt = $pdo->prepare('SELECT * FROM properties WHERE slug = ? OR uid = ? LIMIT 1');
$stmt->execute([$key, $key]);
$row = $stmt->fetch();

if (!$row && ctype_digit($key)) {
    $idStmt = $pdo->prepare('SELECT * FROM properties WHERE id = ? LIMIT 1');
    $idStmt->execute([(int)$key]);
    $row = $idStmt->fetch();
}

if (!$row) {
    horizon_error('Property listing not found.', 404);
}

$user = horizon_current_user($pdo);
$isOwner = $user && ((int)$user['id'] === (int)$row['owner_id']);
$isApprover = $user && horizon_user_has_permission($user, 'can_approve_properties');

if ($row['status'] !== 'approved' && !$isOwner && !$isApprover) {
    horizon_error('Property listing not found.', 404);
}

if ($row['status'] === 'approved') {
    try {
        $pdo->prepare('UPDATE properties SET views_count = views_count + 1 WHERE id = ?')->execute([(int)$row['id']]);
        $row['views_count'] = (int)$row['views_count'] + 1;
    } catch (Throwable $e) {
        // Ignore non-fatal view counter failure
    }
}

horizon_json([
    'ok' => true,
    'property' => horizon_format_property($row),
]);
