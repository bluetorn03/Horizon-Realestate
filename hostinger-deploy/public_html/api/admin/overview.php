<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';
require_once __DIR__ . '/../lib/media.php';

horizon_require_method('GET');
$pdo = horizon_db();
$user = horizon_require_admin_access($pdo);
$cfg = horizon_config();

$propCounts = $pdo->query(
    "SELECT
        COUNT(*) AS total,
        SUM(status = 'pending_approval') AS pending_approval,
        SUM(status = 'approved') AS approved,
        SUM(status = 'rejected') AS rejected,
        COALESCE(SUM(views_count), 0) AS total_views
     FROM properties"
)->fetch();

$viewCounts = $pdo->query(
    "SELECT
        COUNT(*) AS total,
        SUM(status = 'pending') AS pending
     FROM viewings"
)->fetch();

$inqCounts = $pdo->query(
    "SELECT
        COUNT(*) AS total,
        SUM(status = 'new') AS new_count
     FROM inquiries"
)->fetch();

$usersCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role != 'agent' OR auth_provider != 'system'")->fetchColumn();
$subsCount = (int)$pdo->query('SELECT COUNT(*) FROM newsletter_subscribers')->fetchColumn();
$unreadAudit = (int)$pdo->query('SELECT COUNT(*) FROM audit_logs WHERE is_read = 0')->fetchColumn();

$recentAudit = [];
if (horizon_user_has_permission($user, 'can_view_audit_logs') || horizon_user_has_permission($user, 'can_approve_properties')) {
    $rows = $pdo->query('SELECT id, event_type, entity_type, entity_id, actor_name, actor_email, summary, email_status, email_error, is_read, created_at FROM audit_logs ORDER BY id DESC LIMIT 10')->fetchAll();
    foreach ($rows as $r) {
        $recentAudit[] = [
            'id' => (int)$r['id'],
            'eventType' => $r['event_type'],
            'entityType' => $r['entity_type'],
            'entityId' => $r['entity_id'],
            'actorName' => $r['actor_name'],
            'actorEmail' => $r['actor_email'],
            'summary' => $r['summary'],
            'emailStatus' => $r['email_status'],
            'emailError' => $r['email_error'],
            'isRead' => (bool)$r['is_read'],
            'createdAt' => date(DATE_ATOM, strtotime((string)$r['created_at'])),
        ];
    }
}

$uploadsDir = horizon_uploads_root();
if (!is_dir($uploadsDir . '/properties')) {
    @mkdir($uploadsDir . '/properties', 0755, true);
}
if (!is_dir($uploadsDir . '/videos')) {
    @mkdir($uploadsDir . '/videos', 0755, true);
}

$notifyEmail = (string)($cfg['admin']['notify_email'] ?? '');
$smtpHost = (string)($cfg['smtp']['host'] ?? '');
$smtpUser = (string)($cfg['smtp']['username'] ?? '');
$smtpPass = (string)($cfg['smtp']['password'] ?? '');

horizon_json([
    'ok' => true,
    'counts' => [
        'totalProperties' => (int)($propCounts['total'] ?? 0),
        'pendingApprovals' => (int)($propCounts['pending_approval'] ?? 0),
        'approvedProperties' => (int)($propCounts['approved'] ?? 0),
        'rejectedProperties' => (int)($propCounts['rejected'] ?? 0),
        'totalPropertyViews' => (int)($propCounts['total_views'] ?? 0),
        'totalViewings' => (int)($viewCounts['total'] ?? 0),
        'pendingViewings' => (int)($viewCounts['pending'] ?? 0),
        'totalInquiries' => (int)($inqCounts['total'] ?? 0),
        'newInquiries' => (int)($inqCounts['new_count'] ?? 0),
        'totalUsers' => $usersCount,
        'subscribers' => $subsCount,
        'unreadAudit' => $unreadAudit,
    ],
    'recentAudit' => $recentAudit,
    'health' => [
        'phpVersion' => PHP_VERSION,
        'pdoMysql' => extension_loaded('pdo_mysql'),
        'gdWebp' => function_exists('imagewebp'),
        'fileinfo' => class_exists('finfo'),
        'privateConfigOutsideWebroot' => !str_starts_with(
            realpath((string)($cfg['_meta']['config_path'] ?? '')) ?: '',
            (realpath(dirname(__DIR__, 2)) ?: '__none__') . DIRECTORY_SEPARATOR
        ),
        'uploadsWritable' => is_writable($uploadsDir . '/properties') && is_writable($uploadsDir . '/videos'),
        'googleOAuthConfigured' => trim((string)($cfg['auth']['google_client_id'] ?? '')) !== '',
        'smtpConfigured' => !empty($cfg['smtp']['enabled']) && $smtpHost !== '' && $smtpUser !== '' && !str_starts_with($smtpPass, 'REPLACE_'),
        'adminNotifyEmail' => $notifyEmail,
        'mediaLimits' => horizon_media_limits(),
    ],
]);
