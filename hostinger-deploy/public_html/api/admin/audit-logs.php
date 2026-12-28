<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

$pdo = horizon_db();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    horizon_require_permission($pdo, 'can_view_audit_logs');
    $event = horizon_str($_GET['event'] ?? '', 80);

    if ($event !== '' && $event !== 'all') {
        $stmt = $pdo->prepare('SELECT * FROM audit_logs WHERE event_type = ? ORDER BY id DESC LIMIT 150');
        $stmt->execute([$event]);
    } else {
        $stmt = $pdo->query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 150');
    }

    $logs = array_map(fn($r) => [
        'id' => (int)$r['id'],
        'eventType' => $r['event_type'],
        'entityType' => $r['entity_type'],
        'entityId' => $r['entity_id'],
        'actorName' => $r['actor_name'],
        'actorEmail' => $r['actor_email'],
        'summary' => $r['summary'],
        'details' => json_decode((string)($r['details_json'] ?? 'null'), true),
        'emailStatus' => $r['email_status'],
        'emailRecipient' => $r['email_recipient'],
        'emailError' => $r['email_error'],
        'isRead' => (bool)$r['is_read'],
        'ipAddress' => $r['ip_address'],
        'createdAt' => date(DATE_ATOM, strtotime((string)$r['created_at'])),
    ], $stmt->fetchAll());

    horizon_json([
        'ok' => true,
        'logs' => $logs,
    ]);
}

horizon_require_method('POST');
horizon_require_csrf();
horizon_require_admin_access($pdo);
$body = horizon_read_json();
$action = horizon_str($body['action'] ?? '', 40);

if ($action === 'mark_all_read') {
    $pdo->exec('UPDATE audit_logs SET is_read = 1 WHERE is_read = 0');
    horizon_json(['ok' => true]);
}

horizon_error('Invalid audit log action.', 400);
