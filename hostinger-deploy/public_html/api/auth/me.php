<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('GET');
$pdo = horizon_db();
$user = horizon_current_user($pdo);

horizon_json([
    'ok' => true,
    'user' => $user,
    'csrfToken' => horizon_csrf_token(),
    'hasSuperAdmin' => horizon_has_super_admin($pdo),
]);
