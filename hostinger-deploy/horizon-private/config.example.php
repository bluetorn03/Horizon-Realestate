<?php
/**
 * HORIZON ESTATES — PRIVATE SERVER CONFIGURATION TEMPLATE
 *
 * IMPORTANT SECURITY INSTRUCTION:
 * Upload this file OUTSIDE `public_html/` on Hostinger as:
 *   /home/<u_account>/domains/<yourdomain.com>/horizon-private/config.php
 * (or /home/<u_account>/horizon-private/config.php)
 *
 * Never put your live database or SMTP password inside GitHub or `public_html/`.
 */

return [
    'app' => [
        // White-label brand display fallback (editable from /admin Settings as well)
        'site_name' => 'Horizon Estates',
        // Leave blank ('') to dynamically support ANY domain (domain.com, client.com, localhost).
        // Optionally set e.g. 'https://yourdomain.com' to lock canonical domain links in emails.
        'site_url' => '',
        'timezone' => 'Asia/Kolkata',
        'env' => 'production', // 'production' or 'development'
        // Enable fake demo buttons only during local QA; keep false on live websites
        'enable_demo_login' => false,
    ],

    'db' => [
        // Hostinger Databases -> Management -> Database host (usually 'localhost' on Hostinger shared hosting)
        'host' => 'localhost',
        'port' => 3306,
        'database' => 'REPLACE_WITH_HOSTINGER_DB_NAME',
        'username' => 'REPLACE_WITH_HOSTINGER_DB_USER',
        'password' => 'REPLACE_WITH_HOSTINGER_DB_PASSWORD',
        'charset' => 'utf8mb4',
    ],

    'auth' => [
        // Replace with a long random string (e.g. 64 hex chars) before going live
        'session_secret' => 'REPLACE_WITH_64_CHAR_RANDOM_SECRET_KEY',
        'session_name' => 'horizon_session',
        'session_lifetime_days' => 14,

        // Get Web Application Client ID from: https://console.developers.google.com/auth/clients
        // Add https://yourdomain.com to Authorized JavaScript origins
        'google_client_id' => '',
    ],

    'admin' => [
        // Admin email receiving new listing alerts + owner update alerts + used for Admin identification
        'notify_email' => 'admin@yourdomain.com',
        // One-time setup passphrase used once on /admin to create the very first Super Admin account
        'setup_key' => 'REPLACE_WITH_PRIVATE_SETUP_KEY',
    ],

    'smtp' => [
        'enabled' => true,
        // Hostinger Email SMTP: 'smtp.hostinger.com' (port 465 ssl OR 587 tls)
        // Gmail SMTP:           'smtp.gmail.com'     (port 465 ssl OR 587 tls, use 16-digit App Password)
        // Direct App Passwords: https://myaccount.google.com/apppasswords
        'host' => 'smtp.hostinger.com',
        'port' => 465,
        'encryption' => 'ssl', // 'ssl' or 'tls'
        'username' => 'noreply@yourdomain.com',
        'password' => 'REPLACE_WITH_EMAIL_OR_APP_PASSWORD',
        'from_email' => 'noreply@yourdomain.com',
        'from_name' => 'Horizon Estates',
        'reply_to' => 'admin@yourdomain.com',
    ],

    'media' => [
        'max_images_per_property' => 10,
        'max_image_size_mb' => 5,
        'webp_quality' => 82,
        'max_image_dimension' => 1920,
        'max_videos_per_property' => 3,
        'max_uploaded_videos_per_property' => 2,
        'max_video_size_mb' => 25,
    ],
];
