<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

horizon_require_method('POST');
horizon_require_csrf();
horizon_start_session();

$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => time() - 42000,
        'path' => $params['path'] ?? '/',
        'domain' => $params['domain'] ?? '',
        'secure' => horizon_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}
session_destroy();

// Reinitialize a clean anonymous CSRF token for immediate subsequent login
session_start();
$_SESSION['csrf_token'] = bin2hex(random_bytes(32));

horizon_json([
    'ok' => true,
    'csrfToken' => $_SESSION['csrf_token'],
]);
