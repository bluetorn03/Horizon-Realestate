<?php
declare(strict_types=1);

require_once __DIR__ . '/config_loader.php';

function horizon_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = horizon_config();
    $db = $cfg['db'] ?? [];
    $host = (string)($db['host'] ?? 'localhost');
    $port = (int)($db['port'] ?? 3306);
    $name = (string)($db['database'] ?? '');
    $user = (string)($db['username'] ?? '');
    $pass = (string)($db['password'] ?? '');
    $charset = (string)($db['charset'] ?? 'utf8mb4');

    if ($name === '' || $user === '') {
        horizon_error('Database credentials are incomplete in private config.php.', 500);
    }

    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $host, $port, $name, $charset);
    try {
        $pdo = new PDO($dsn, $user, $pass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $e) {
        horizon_error('Unable to connect to MySQL database. Check config.php credentials.', 500);
    }

    return $pdo;
}

function horizon_get_settings_map(PDO $pdo): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }

    $cfg = horizon_config();
    $defaults = [
        'site_name' => (string)($cfg['app']['site_name'] ?? 'Horizon Estates'),
        'tagline' => 'Find Your New Horizon',
        'headquarters' => 'One Lodha Place, Senapati Bapat Marg, Lower Parel, Mumbai, Maharashtra 400013',
        'phone' => '+91 22 4000 1234',
        'toll_free' => '1800 209 4567',
        'public_email' => 'advisory@horizonestates.in',
        'hours' => 'Monday – Sunday: 9:00 AM – 9:00 PM IST',
        'rera' => 'MahaRERA Reg. No. A51900012345',
        'founded' => '2014',
        'stats_json' => json_encode([
            ['id' => 'stat-properties-sale', 'icon' => 'Home', 'value' => '150+', 'label' => 'Properties for Sale'],
            ['id' => 'stat-properties-rent', 'icon' => 'Key', 'value' => '250+', 'label' => 'Properties for Rent'],
            ['id' => 'stat-happy-clients', 'icon' => 'Users', 'value' => '1200+', 'label' => 'Happy Clients'],
            ['id' => 'stat-years-exp', 'icon' => 'Award', 'value' => '10+', 'label' => 'Years of Experience'],
        ]),
    ];

    try {
        $rows = $pdo->query('SELECT setting_key, setting_value FROM site_settings')->fetchAll();
        foreach ($rows as $row) {
            $defaults[$row['setting_key']] = $row['setting_value'];
        }
    } catch (Throwable $e) {
        // Fallback to defaults if site_settings isn't populated yet
    }

    $cache = $defaults;
    return $cache;
}

function horizon_audit_log(
    PDO $pdo,
    string $eventType,
    string $entityType,
    string $entityId,
    string $summary,
    ?array $actor = null,
    ?array $details = null,
    string $emailStatus = 'not_applicable',
    ?string $emailRecipient = null,
    ?string $emailError = null
): int {
    try {
        $stmt = $pdo->prepare(
            'INSERT INTO audit_logs
             (event_type, entity_type, entity_id, actor_user_id, actor_name, actor_email, summary, details_json, email_status, email_recipient, email_error, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $eventType,
            $entityType,
            $entityId,
            $actor['id'] ?? null,
            $actor['displayName'] ?? $actor['display_name'] ?? null,
            $actor['email'] ?? null,
            horizon_str($summary, 250),
            $details !== null ? json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
            $emailStatus,
            $emailRecipient,
            $emailError ? horizon_str($emailError, 1000) : null,
            horizon_client_ip(),
        ]);
        return (int)$pdo->lastInsertId();
    } catch (Throwable $e) {
        return 0;
    }
}

function horizon_update_audit_email_status(
    PDO $pdo,
    int $auditId,
    bool $sent,
    ?string $recipient = null,
    ?string $error = null
): void {
    if ($auditId <= 0) {
        return;
    }
    try {
        $stmt = $pdo->prepare(
            'UPDATE audit_logs SET email_status = ?, email_recipient = ?, email_error = ? WHERE id = ?'
        );
        $stmt->execute([
            $sent ? 'sent' : 'failed',
            $recipient,
            $error ? horizon_str($error, 1000) : null,
            $auditId,
        ]);
    } catch (Throwable $e) {
        // Never break primary API response on audit status update
    }
}

function horizon_format_property(array $row): array
{
    $images = json_decode((string)($row['images'] ?? '[]'), true);
    $videos = json_decode((string)($row['videos'] ?? '[]'), true);
    $amenities = json_decode((string)($row['amenities'] ?? '[]'), true);

    return [
        'id' => (string)$row['uid'],
        'dbId' => (int)$row['id'],
        'slug' => (string)$row['slug'],
        'title' => (string)$row['title'],
        'description' => (string)$row['description'],
        'price' => (int)$row['price'],
        'listingType' => (string)$row['listing_type'],
        'category' => (string)$row['category'],
        'location' => (string)$row['location'],
        'address' => (string)$row['address'],
        'city' => (string)$row['city'],
        'state' => (string)($row['state'] ?? ''),
        'zipCode' => (string)($row['zip_code'] ?? ''),
        'bedrooms' => (int)$row['bedrooms'],
        'bathrooms' => (int)$row['bathrooms'],
        'sqft' => (int)$row['sqft'],
        'lotSize' => $row['lot_size'] !== null && $row['lot_size'] !== '' ? (string)$row['lot_size'] : undefined_null(),
        'yearBuilt' => $row['year_built'] !== null ? (int)$row['year_built'] : null,
        'garage' => (int)($row['garage'] ?? 0),
        'images' => is_array($images) ? array_values($images) : [],
        'videos' => is_array($videos) ? array_values($videos) : [],
        'featured' => (bool)$row['featured'],
        'amenities' => is_array($amenities) ? array_values($amenities) : [],
        'status' => (string)$row['status'],
        'rejectionReason' => $row['rejection_reason'] !== null ? (string)$row['rejection_reason'] : null,
        'ownerId' => (string)$row['owner_uid'],
        'ownerDbId' => (int)$row['owner_id'],
        'ownerName' => (string)$row['owner_name'],
        'ownerEmail' => (string)$row['owner_email'],
        'ownerPhone' => (string)($row['owner_phone'] ?? ''),
        'ownerPhoto' => (string)($row['owner_photo'] ?? ''),
        'approvedAt' => $row['approved_at'] ? date(DATE_ATOM, strtotime((string)$row['approved_at'])) : null,
        'viewsCount' => (int)($row['views_count'] ?? 0),
        'createdAt' => date(DATE_ATOM, strtotime((string)$row['created_at'])),
        'updatedAt' => date(DATE_ATOM, strtotime((string)$row['updated_at'])),
    ];
}

function undefined_null(): null
{
    return null;
}

function horizon_format_viewing(array $row): array
{
    return [
        'id' => (string)$row['uid'],
        'dbId' => (int)$row['id'],
        'propertyId' => (string)$row['property_uid'],
        'propertySlug' => (string)$row['property_slug'],
        'propertyTitle' => (string)$row['property_title'],
        'propertyLocation' => (string)$row['property_location'],
        'propertyImage' => (string)$row['property_image'],
        'propertyPrice' => (int)$row['property_price'],
        'propertyOwnerId' => (string)$row['property_owner_uid'],
        'userId' => (string)$row['user_uid'],
        'userName' => (string)$row['user_name'],
        'userEmail' => (string)$row['user_email'],
        'userPhone' => (string)$row['user_phone'],
        'date' => (string)$row['preferred_date'],
        'timeSlot' => (string)$row['time_slot'],
        'notes' => (string)($row['notes'] ?? ''),
        'status' => (string)$row['status'],
        'createdAt' => date(DATE_ATOM, strtotime((string)$row['created_at'])),
    ];
}
