<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/auth.php';

$pdo = horizon_db();
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));

function horizon_csv_cell(mixed $val): string
{
    $str = str_replace(["\r", "\n"], ' ', (string)($val ?? ''));
    // Neutralize Excel formula injection
    if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t"], true)) {
        $str = "'" . $str;
    }
    return $str;
}

if ($method === 'GET') {
    horizon_require_permission($pdo, 'can_manage_leads');

    $export = horizon_str($_GET['export'] ?? '', 30);
    if ($export === 'viewings') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="horizon-viewings-' . date('Ymd') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['UID', 'Property', 'Location', 'Client Name', 'Email', 'Phone', 'Date', 'Time Slot', 'Status', 'Notes', 'Created']);
        foreach ($pdo->query('SELECT * FROM viewings ORDER BY created_at DESC')->fetchAll() as $r) {
            fputcsv($out, array_map('horizon_csv_cell', [
                $r['uid'], $r['property_title'], $r['property_location'], $r['user_name'],
                $r['user_email'], $r['user_phone'], $r['preferred_date'], $r['time_slot'],
                $r['status'], $r['notes'], $r['created_at'],
            ]));
        }
        fclose($out);
        exit;
    }

    if ($export === 'inquiries') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="horizon-inquiries-' . date('Ymd') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['ID', 'Name', 'Email', 'Phone', 'Interest', 'Message', 'Status', 'Admin Notes', 'Created']);
        foreach ($pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll() as $r) {
            fputcsv($out, array_map('horizon_csv_cell', [
                $r['id'], $r['name'], $r['email'], $r['phone'],
                $r['interest'], $r['message'], $r['status'], $r['admin_notes'], $r['created_at'],
            ]));
        }
        fclose($out);
        exit;
    }

    if ($export === 'subscribers') {
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="horizon-newsletter-' . date('Ymd') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['ID', 'Email', 'Subscribed At']);
        foreach ($pdo->query('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC')->fetchAll() as $r) {
            fputcsv($out, array_map('horizon_csv_cell', [$r['id'], $r['email'], $r['subscribed_at']]));
        }
        fclose($out);
        exit;
    }

    $viewings = array_map('horizon_format_viewing', $pdo->query('SELECT * FROM viewings ORDER BY created_at DESC')->fetchAll());
    $inquiries = [];
    foreach ($pdo->query('SELECT * FROM inquiries ORDER BY created_at DESC')->fetchAll() as $r) {
        $inquiries[] = [
            'id' => (int)$r['id'],
            'name' => $r['name'],
            'email' => $r['email'],
            'phone' => $r['phone'] ?? '',
            'interest' => $r['interest'],
            'message' => $r['message'] ?? '',
            'sourcePage' => $r['source_page'] ?? 'contact',
            'status' => $r['status'],
            'adminNotes' => $r['admin_notes'] ?? '',
            'createdAt' => date(DATE_ATOM, strtotime((string)$r['created_at'])),
        ];
    }
    $subscribers = [];
    foreach ($pdo->query('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC')->fetchAll() as $r) {
        $subscribers[] = [
            'id' => (int)$r['id'],
            'email' => $r['email'],
            'subscribedAt' => date(DATE_ATOM, strtotime((string)$r['subscribed_at'])),
        ];
    }

    horizon_json([
        'ok' => true,
        'viewings' => $viewings,
        'inquiries' => $inquiries,
        'subscribers' => $subscribers,
    ]);
}

horizon_require_method('POST');
horizon_require_csrf();
$admin = horizon_require_permission($pdo, 'can_manage_leads');
$body = horizon_read_json();
$type = horizon_str($body['type'] ?? '', 30);

if ($type === 'update_inquiry') {
    $id = (int)($body['id'] ?? 0);
    $status = horizon_str($body['status'] ?? 'new', 20);
    $notes = horizon_str($body['adminNotes'] ?? '', 2000);
    if ($id <= 0 || !in_array($status, ['new', 'contacted', 'resolved'], true)) {
        horizon_error('Invalid inquiry parameters.', 422);
    }
    $pdo->prepare('UPDATE inquiries SET status = ?, admin_notes = ? WHERE id = ?')->execute([$status, $notes, $id]);
    horizon_audit_log($pdo, 'inquiry_updated', 'inquiry', (string)$id, "Contact inquiry #{$id} marked '{$status}'", $admin);
    horizon_json(['ok' => true]);
}

if ($type === 'delete_inquiry') {
    $id = (int)($body['id'] ?? 0);
    if ($id <= 0) horizon_error('Invalid inquiry ID.', 422);
    $pdo->prepare('DELETE FROM inquiries WHERE id = ?')->execute([$id]);
    horizon_json(['ok' => true]);
}

if ($type === 'delete_subscriber') {
    $id = (int)($body['id'] ?? 0);
    if ($id <= 0) horizon_error('Invalid subscriber ID.', 422);
    $pdo->prepare('DELETE FROM newsletter_subscribers WHERE id = ?')->execute([$id]);
    horizon_json(['ok' => true]);
}

horizon_error('Unsupported leads action.', 400);
