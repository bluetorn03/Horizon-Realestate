<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

$pdo = horizon_db();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    horizon_require_permission($pdo, 'can_manage_users');
    $rows = $pdo->query(
        "SELECT u.*,
                (SELECT COUNT(*) FROM properties p WHERE p.owner_id = u.id) AS listing_count
         FROM users u
         WHERE u.auth_provider != 'system'
         ORDER BY FIELD(u.role, 'super_admin', 'admin', 'moderator', 'agent', 'user'), u.created_at DESC"
    )->fetchAll();

    $users = array_map(function (array $row): array {
        $item = horizon_format_user($row);
        $item['listingCount'] = (int)($row['listing_count'] ?? 0);
        return $item;
    }, $rows);

    horizon_json([
        'ok' => true,
        'users' => $users,
    ]);
}

horizon_require_method('POST');
horizon_require_csrf();
$admin = horizon_require_permission($pdo, 'can_manage_users');
$body = horizon_read_json();

$targetUid = horizon_str($body['uid'] ?? '', 64);
$nextRole = horizon_str($body['role'] ?? '', 30);
$rawPerms = is_array($body['permissions'] ?? null) ? $body['permissions'] : null;
$nextActive = array_key_exists('isActive', $body) ? (bool)$body['isActive'] : null;

if ($targetUid === '') {
    horizon_error('Target user ID is required.', 422);
}

$stmt = $pdo->prepare('SELECT * FROM users WHERE uid = ? LIMIT 1');
$stmt->execute([$targetUid]);
$target = $stmt->fetch();
if (!$target || $target['auth_provider'] === 'system') {
    horizon_error('User account not found.', 404);
}

$allowedRoles = ['user', 'agent', 'moderator', 'admin', 'super_admin'];
if ($nextRole !== '' && !in_array($nextRole, $allowedRoles, true)) {
    horizon_error('Invalid role specified.', 422);
}
if ($nextRole === 'super_admin' && $admin['role'] !== 'super_admin') {
    horizon_error('Only an existing Super Admin can assign Super Admin role.', 403);
}
if ($target['role'] === 'super_admin' && $admin['role'] !== 'super_admin') {
    horizon_error('Only a Super Admin can modify another Super Admin.', 403);
}

$finalRole = $nextRole !== '' ? $nextRole : (string)$target['role'];
$finalActive = $nextActive !== null ? ($nextActive ? 1 : 0) : (int)$target['is_active'];

// Guardrail: never lock out the last active Super Admin
if ($target['role'] === 'super_admin' && ($finalRole !== 'super_admin' || $finalActive === 0)) {
    $countSuper = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'super_admin' AND is_active = 1")->fetchColumn();
    if ($countSuper <= 1) {
        horizon_error('Cannot demote or deactivate the only active Super Admin account.', 409);
    }
}

$finalPerms = $rawPerms !== null
    ? horizon_merge_permissions($finalRole, $rawPerms)
    : horizon_default_permissions($finalRole);

$pdo->prepare('UPDATE users SET role = ?, permissions = ?, is_active = ? WHERE id = ?')->execute([
    $finalRole,
    json_encode($finalPerms),
    $finalActive,
    (int)$target['id'],
]);

$stmt->execute([$targetUid]);
$updated = horizon_format_user($stmt->fetch());

horizon_audit_log(
    $pdo,
    'user_permissions_updated',
    'user',
    $targetUid,
    "Updated role/permissions for {$updated['email']} (role: {$finalRole}, active: " . ($finalActive ? 'yes' : 'no') . ")",
    $admin,
    ['role' => $finalRole, 'permissions' => $finalPerms, 'isActive' => (bool)$finalActive]
);

horizon_json([
    'ok' => true,
    'user' => $updated,
]);
