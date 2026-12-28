<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();
horizon_require_permission($pdo, 'can_approve_properties');

$statusFilter = horizon_str($_GET['status'] ?? 'all', 30);
$allowedStatuses = ['pending_approval', 'approved', 'rejected', 'archived'];

if (in_array($statusFilter, $allowedStatuses, true)) {
    $stmt = $pdo->prepare(
        'SELECT p.*, u.display_name AS submitter_name, u.email AS submitter_email, u.phone AS submitter_phone, u.role AS submitter_role, u.created_at AS submitter_joined
         FROM properties p
         LEFT JOIN users u ON u.id = p.owner_id
         WHERE p.status = ?
         ORDER BY p.created_at DESC'
    );
    $stmt->execute([$statusFilter]);
} else {
    $stmt = $pdo->query(
        'SELECT p.*, u.display_name AS submitter_name, u.email AS submitter_email, u.phone AS submitter_phone, u.role AS submitter_role, u.created_at AS submitter_joined
         FROM properties p
         LEFT JOIN users u ON u.id = p.owner_id
         ORDER BY FIELD(p.status, \'pending_approval\', \'approved\', \'rejected\', \'archived\'), p.created_at DESC'
    );
}

$rows = $stmt->fetchAll();
$items = [];
foreach ($rows as $row) {
    $prop = horizon_format_property($row);
    $prop['submitter'] = [
        'name' => $row['submitter_name'] ?? $prop['ownerName'],
        'email' => $row['submitter_email'] ?? $prop['ownerEmail'],
        'phone' => $row['submitter_phone'] ?? $prop['ownerPhone'],
        'role' => $row['submitter_role'] ?? 'user',
        'joinedAt' => !empty($row['submitter_joined']) ? date(DATE_ATOM, strtotime((string)$row['submitter_joined'])) : null,
    ];
    $items[] = $prop;
}

horizon_json([
    'ok' => true,
    'properties' => $items,
]);
