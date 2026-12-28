<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

const HORIZON_ALL_PERMISSIONS = [
    'can_list_properties',
    'can_approve_properties',
    'can_manage_leads',
    'can_manage_content',
    'can_manage_users',
    'can_manage_settings',
    'can_view_audit_logs',
];

function horizon_default_permissions(string $role): array
{
    return match ($role) {
        'super_admin' => [
            'can_list_properties' => true,
            'can_approve_properties' => true,
            'can_manage_leads' => true,
            'can_manage_content' => true,
            'can_manage_users' => true,
            'can_manage_settings' => true,
            'can_view_audit_logs' => true,
        ],
        'admin' => [
            'can_list_properties' => true,
            'can_approve_properties' => true,
            'can_manage_leads' => true,
            'can_manage_content' => true,
            'can_manage_users' => false,
            'can_manage_settings' => false,
            'can_view_audit_logs' => true,
        ],
        'moderator' => [
            'can_list_properties' => true,
            'can_approve_properties' => true,
            'can_manage_leads' => true,
            'can_manage_content' => false,
            'can_manage_users' => false,
            'can_manage_settings' => false,
            'can_view_audit_logs' => false,
        ],
        'agent' => [
            'can_list_properties' => true,
            'can_approve_properties' => false,
            'can_manage_leads' => true,
            'can_manage_content' => false,
            'can_manage_users' => false,
            'can_manage_settings' => false,
            'can_view_audit_logs' => false,
        ],
        default => [
            'can_list_properties' => true,
            'can_approve_properties' => false,
            'can_manage_leads' => false,
            'can_manage_content' => false,
            'can_manage_users' => false,
            'can_manage_settings' => false,
            'can_view_audit_logs' => false,
        ],
    };
}

function horizon_merge_permissions(string $role, mixed $rawPermissions): array
{
    $defaults = horizon_default_permissions($role);
    $decoded = is_array($rawPermissions)
        ? $rawPermissions
        : json_decode((string)($rawPermissions ?? '{}'), true);

    if (!is_array($decoded)) {
        $decoded = [];
    }

    $merged = [];
    foreach (HORIZON_ALL_PERMISSIONS as $perm) {
        if ($role === 'super_admin') {
            $merged[$perm] = true;
        } else {
            $merged[$perm] = array_key_exists($perm, $decoded) ? (bool)$decoded[$perm] : $defaults[$perm];
        }
    }
    return $merged;
}

function horizon_start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $cfg = horizon_config();
    $auth = $cfg['auth'] ?? [];
    $name = preg_replace('/[^a-zA-Z0-9_]/', '', (string)($auth['session_name'] ?? 'horizon_session')) ?: 'horizon_session';
    $days = max(1, (int)($auth['session_lifetime_days'] ?? 14));
    $lifetime = $days * 86400;

    session_name($name);
    ini_set('session.gc_maxlifetime', (string)$lifetime);
    session_set_cookie_params([
        'lifetime' => $lifetime,
        'path' => '/',
        'domain' => '',
        'secure' => horizon_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
}

function horizon_csrf_token(): string
{
    horizon_start_session();
    return (string)$_SESSION['csrf_token'];
}

function horizon_require_csrf(): void
{
    horizon_start_session();
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        return;
    }

    $headerToken = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    $sessionToken = (string)($_SESSION['csrf_token'] ?? '');
    if ($sessionToken === '' || $headerToken === '' || !hash_equals($sessionToken, $headerToken)) {
        horizon_error('Session security token expired or invalid. Please refresh the page.', 419);
    }
}

function horizon_require_method(string $expected): void
{
    $actual = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
    if ($actual !== strtoupper($expected)) {
        horizon_error('Method not allowed.', 405);
    }
}

function horizon_format_user(array $row): array
{
    $role = (string)($row['role'] ?? 'user');
    return [
        'id' => (int)$row['id'],
        'uid' => (string)$row['uid'],
        'email' => (string)$row['email'],
        'displayName' => (string)$row['display_name'],
        'phone' => (string)($row['phone'] ?? ''),
        'photoURL' => $row['photo_url'] ? (string)$row['photo_url'] : null,
        'authProvider' => (string)($row['auth_provider'] ?? 'email'),
        'role' => $role,
        'permissions' => horizon_merge_permissions($role, $row['permissions'] ?? '{}'),
        'isActive' => (bool)$row['is_active'],
        'createdAt' => isset($row['created_at']) ? date(DATE_ATOM, strtotime((string)$row['created_at'])) : null,
        'lastLoginAt' => !empty($row['last_login_at']) ? date(DATE_ATOM, strtotime((string)$row['last_login_at'])) : null,
    ];
}

function horizon_current_user(PDO $pdo): ?array
{
    horizon_start_session();
    $userId = $_SESSION['user_id'] ?? null;
    if (!is_numeric($userId)) {
        return null;
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([(int)$userId]);
    $row = $stmt->fetch();
    if (!$row) {
        unset($_SESSION['user_id']);
        return null;
    }

    return horizon_format_user($row);
}

function horizon_login_session(PDO $pdo, array $userRow): array
{
    horizon_start_session();
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$userRow['id'];
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    try {
        $pdo->prepare('UPDATE users SET last_login_at = NOW() WHERE id = ?')->execute([(int)$userRow['id']]);
    } catch (Throwable $e) {
        // Ignore non-fatal timestamp error
    }

    return horizon_format_user($userRow);
}

function horizon_require_user(PDO $pdo): array
{
    $user = horizon_current_user($pdo);
    if (!$user) {
        horizon_error('Authentication required. Please sign in to continue.', 401);
    }
    return $user;
}

function horizon_user_has_permission(array $user, string $permission): bool
{
    if (($user['role'] ?? '') === 'super_admin') {
        return true;
    }
    return !empty($user['permissions'][$permission]);
}

function horizon_has_admin_access(array $user): bool
{
    if (in_array($user['role'] ?? '', ['super_admin', 'admin', 'moderator'], true)) {
        return true;
    }
    foreach (['can_approve_properties', 'can_manage_leads', 'can_manage_content', 'can_manage_users', 'can_manage_settings', 'can_view_audit_logs'] as $perm) {
        if (!empty($user['permissions'][$perm])) {
            return true;
        }
    }
    return false;
}

function horizon_require_permission(PDO $pdo, string $permission): array
{
    $user = horizon_require_user($pdo);
    if (!horizon_user_has_permission($user, $permission)) {
        horizon_error('Forbidden: your account does not have permission for this action.', 403);
    }
    return $user;
}

function horizon_require_admin_access(PDO $pdo): array
{
    $user = horizon_require_user($pdo);
    if (!horizon_has_admin_access($user)) {
        horizon_error('Admin access required.', 403);
    }
    return $user;
}

function horizon_has_super_admin(PDO $pdo): bool
{
    $stmt = $pdo->query("SELECT id FROM users WHERE role = 'super_admin' AND is_active = 1 LIMIT 1");
    return (bool)$stmt->fetch();
}

function horizon_rate_limit(PDO $pdo, string $bucketKey, int $maxHits, int $windowSeconds): void
{
    try {
        // Probabilistic cleanup of expired buckets
        if (random_int(1, 20) === 1) {
            $pdo->exec('DELETE FROM rate_limits WHERE reset_at < NOW()');
        }

        $key = substr(hash('sha256', $bucketKey), 0, 64);
        $stmt = $pdo->prepare('SELECT hits, reset_at FROM rate_limits WHERE bucket_key = ? LIMIT 1');
        $stmt->execute([$key]);
        $row = $stmt->fetch();

        $now = time();
        if (!$row || strtotime((string)$row['reset_at']) <= $now) {
            $resetAt = date('Y-m-d H:i:s', $now + $windowSeconds);
            $pdo->prepare(
                'INSERT INTO rate_limits (bucket_key, hits, reset_at) VALUES (?, 1, ?)
                 ON DUPLICATE KEY UPDATE hits = 1, reset_at = VALUES(reset_at)'
            )->execute([$key, $resetAt]);
            return;
        }

        if ((int)$row['hits'] >= $maxHits) {
            $wait = max(1, strtotime((string)$row['reset_at']) - $now);
            horizon_error("Too many requests. Please try again in {$wait} seconds.", 429);
        }

        $pdo->prepare('UPDATE rate_limits SET hits = hits + 1 WHERE bucket_key = ?')->execute([$key]);
    } catch (Throwable $e) {
        if ($e->getMessage() !== '' && str_contains($e->getMessage(), 'Too many requests')) {
            throw $e;
        }
        // Fail open only on transient DB read errors
    }
}

function horizon_hash_password(string $password): string
{
    if (defined('PASSWORD_ARGON2ID')) {
        return password_hash($password, PASSWORD_ARGON2ID);
    }
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}
