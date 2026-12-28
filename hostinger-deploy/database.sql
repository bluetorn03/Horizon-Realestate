-- Horizon Estates MySQL / MariaDB Schema & Curated Seed Data
-- Compatible with MySQL 8.0+ and MariaDB 10.6+ (Hostinger phpMyAdmin ready)

SET NAMES utf8mb4;
SET time_zone = '+05:30';
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `google_sub` VARCHAR(128) DEFAULT NULL,
  `display_name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `photo_url` VARCHAR(512) DEFAULT NULL,
  `auth_provider` ENUM('email', 'google', 'both', 'system') NOT NULL DEFAULT 'email',
  `role` ENUM('user', 'agent', 'moderator', 'admin', 'super_admin') NOT NULL DEFAULT 'user',
  `permissions` JSON NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_uid` (`uid`),
  UNIQUE KEY `uniq_users_email` (`email`),
  UNIQUE KEY `uniq_users_google_sub` (`google_sub`),
  KEY `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `properties` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `price` BIGINT UNSIGNED NOT NULL,
  `listing_type` ENUM('sale', 'rent', 'commercial') NOT NULL DEFAULT 'sale',
  `category` ENUM('House', 'Apartment', 'Plot', 'Villa', 'Commercial') NOT NULL DEFAULT 'House',
  `location` VARCHAR(180) NOT NULL,
  `address` VARCHAR(220) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) DEFAULT '',
  `zip_code` VARCHAR(20) DEFAULT '',
  `bedrooms` INT UNSIGNED NOT NULL DEFAULT 0,
  `bathrooms` INT UNSIGNED NOT NULL DEFAULT 0,
  `sqft` INT UNSIGNED NOT NULL DEFAULT 0,
  `lot_size` VARCHAR(80) DEFAULT NULL,
  `year_built` INT UNSIGNED DEFAULT NULL,
  `garage` INT UNSIGNED DEFAULT 0,
  `images` JSON NOT NULL,
  `videos` JSON NOT NULL,
  `amenities` JSON NOT NULL,
  `featured` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('pending_approval', 'approved', 'rejected', 'archived') NOT NULL DEFAULT 'pending_approval',
  `rejection_reason` TEXT DEFAULT NULL,
  `owner_id` BIGINT UNSIGNED NOT NULL,
  `owner_uid` VARCHAR(64) NOT NULL,
  `owner_name` VARCHAR(120) NOT NULL,
  `owner_email` VARCHAR(191) NOT NULL,
  `owner_phone` VARCHAR(40) DEFAULT NULL,
  `owner_photo` VARCHAR(512) DEFAULT NULL,
  `approved_by` BIGINT UNSIGNED DEFAULT NULL,
  `approved_at` DATETIME DEFAULT NULL,
  `views_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_properties_uid` (`uid`),
  UNIQUE KEY `uniq_properties_slug` (`slug`),
  KEY `idx_properties_status` (`status`),
  KEY `idx_properties_listing` (`listing_type`, `category`),
  KEY `idx_properties_city` (`city`),
  KEY `idx_properties_owner` (`owner_id`),
  KEY `idx_properties_featured` (`featured`, `status`),
  CONSTRAINT `fk_properties_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_properties_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `viewings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(64) NOT NULL,
  `property_id` BIGINT UNSIGNED NOT NULL,
  `property_uid` VARCHAR(64) NOT NULL,
  `property_slug` VARCHAR(160) NOT NULL,
  `property_title` VARCHAR(180) NOT NULL,
  `property_location` VARCHAR(180) NOT NULL,
  `property_image` VARCHAR(512) NOT NULL,
  `property_price` BIGINT UNSIGNED NOT NULL,
  `property_owner_id` BIGINT UNSIGNED NOT NULL,
  `property_owner_uid` VARCHAR(64) NOT NULL,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `user_uid` VARCHAR(64) NOT NULL,
  `user_name` VARCHAR(120) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `user_phone` VARCHAR(40) NOT NULL,
  `preferred_date` DATE NOT NULL,
  `time_slot` VARCHAR(40) NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `status` ENUM('pending', 'confirmed', 'cancelled', 'completed') NOT NULL DEFAULT 'pending',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_viewings_uid` (`uid`),
  KEY `idx_viewings_user` (`user_id`),
  KEY `idx_viewings_owner` (`property_owner_id`),
  KEY `idx_viewings_property` (`property_id`),
  CONSTRAINT `fk_viewings_property` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_viewings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `interest` VARCHAR(140) NOT NULL,
  `message` TEXT DEFAULT NULL,
  `source_page` VARCHAR(120) DEFAULT 'contact',
  `status` ENUM('new', 'contacted', 'resolved') NOT NULL DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inquiries_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `newsletter_subscribers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `subscribed_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_newsletter_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `testimonials` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `author` VARCHAR(120) NOT NULL,
  `role` VARCHAR(140) NOT NULL,
  `quote` TEXT NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL DEFAULT 5,
  `avatar_url` VARCHAR(512) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `advisors` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `role` VARCHAR(140) NOT NULL,
  `focus` VARCHAR(160) NOT NULL,
  `experience` VARCHAR(60) NOT NULL,
  `rera` VARCHAR(100) DEFAULT '',
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `photo_url` VARCHAR(512) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `insights` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `excerpt` TEXT NOT NULL,
  `content` MEDIUMTEXT DEFAULT NULL,
  `published_label` VARCHAR(60) NOT NULL,
  `read_time` VARCHAR(40) NOT NULL,
  `image_url` VARCHAR(512) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_insights_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `question` VARCHAR(255) NOT NULL,
  `answer` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(80) NOT NULL,
  `setting_value` MEDIUMTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `event_type` VARCHAR(80) NOT NULL,
  `entity_type` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(80) NOT NULL,
  `actor_user_id` BIGINT UNSIGNED DEFAULT NULL,
  `actor_name` VARCHAR(120) DEFAULT NULL,
  `actor_email` VARCHAR(191) DEFAULT NULL,
  `summary` VARCHAR(255) NOT NULL,
  `details_json` JSON DEFAULT NULL,
  `email_status` ENUM('not_applicable', 'sent', 'failed') NOT NULL DEFAULT 'not_applicable',
  `email_recipient` VARCHAR(191) DEFAULT NULL,
  `email_error` TEXT DEFAULT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_event` (`event_type`),
  KEY `idx_audit_read` (`is_read`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_reset_token` (`token_hash`),
  KEY `idx_reset_user` (`user_id`),
  CONSTRAINT `fk_reset_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `bucket_key` VARCHAR(128) NOT NULL,
  `hits` INT UNSIGNED NOT NULL DEFAULT 1,
  `reset_at` DATETIME NOT NULL,
  PRIMARY KEY (`bucket_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Curated Seed Data (Idempotent — safe to re-import)
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO `users` (`id`, `uid`, `email`, `password_hash`, `display_name`, `phone`, `photo_url`, `auth_provider`, `role`, `permissions`, `is_active`)
VALUES
(1, 'system_admin', 'advisory@horizonestates.in', NULL, 'Horizon Advisory Desk', '+91 22 4000 1234', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80&fm=webp', 'system', 'agent', '{"can_list_properties":true,"can_approve_properties":false,"can_manage_leads":false,"can_manage_content":false,"can_manage_users":false,"can_manage_settings":false,"can_view_audit_logs":false}', 1);

INSERT IGNORE INTO `properties` (
  `id`, `uid`, `slug`, `title`, `description`, `price`, `listing_type`, `category`,
  `location`, `address`, `city`, `state`, `zip_code`, `bedrooms`, `bathrooms`, `sqft`,
  `lot_size`, `year_built`, `garage`, `images`, `videos`, `amenities`, `featured`,
  `status`, `owner_id`, `owner_uid`, `owner_name`, `owner_email`, `owner_phone`, `owner_photo`, `approved_at`
) VALUES
(1, 'horizon-listing-01', 'skyline-signature-villa', 'Skyline Signature Villa',
 'An architectural landmark on Worli Sea Face, this signature villa pairs double-height glass with uninterrupted Arabian Sea views. The residence offers a private infinity pool that appears to spill into the horizon, an Italian marble-clad living room, a temperature-controlled wine room, a fully automated smart-home layer, and a landscaped terrace garden.',
 325000000, 'sale', 'Villa', 'Worli Sea Face, Mumbai, Maharashtra', 'Dr Annie Besant Road, Worli', 'Mumbai', 'Maharashtra', '400018',
 5, 6, 6200, '0.35 Acres', 2023, 3,
 '["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Private Infinity Pool","Sea-Facing Deck","Home Automation","Italian Marble Flooring","Chef''s Modular Kitchen","Wine Room","3-Car Basement Parking","24x7 Security"]',
 1, 'approved', 1, 'system_admin', 'Rajesh Khanna', 'rajesh@horizonestates.in', '+91 98200 41122',
 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(2, 'horizon-listing-02', 'sea-view-sky-penthouse', 'Sea-View Sky Penthouse',
 'A designer penthouse perched above Carter Road with a 270-degree sweep of the Arabian Sea. Floor-to-ceiling glazing wraps the living and dining areas, while a private wrap-around terrace is set up for alfresco dining.',
 450000, 'rent', 'Apartment', 'Bandra West, Mumbai, Maharashtra', 'Carter Road, Bandra West', 'Mumbai', 'Maharashtra', '400050',
 3, 4, 3400, NULL, 2022, 2,
 '["https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["270° Sea View","Private Elevator Lobby","Concierge Service","Rooftop Sky Lounge","Fitness Centre","Valet Parking","Full Power Backup","Pet Friendly"]',
 1, 'approved', 1, 'system_admin', 'Meera Nair', 'meera@horizonestates.in', '+91 98200 41133',
 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(3, 'horizon-listing-03', 'oceanfront-portuguese-villa', 'Oceanfront Portuguese Villa',
 'A restored Indo-Portuguese villa set within a gated beachfront community in Candolim. The home opens onto a private pool deck framed by coconut palms, with direct beach access a short walk away.',
 187500000, 'sale', 'Villa', 'Candolim, Goa', 'Vaddy Beach Road, Candolim', 'Candolim', 'Goa', '403515',
 4, 5, 4800, '0.6 Acres', 2022, 2,
 '["https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Beachfront Access","Private Pool","Portuguese Architecture","Outdoor Bar","Landscaped Garden","Solar Power","Gated Community","Staff Quarters"]',
 1, 'approved', 1, 'system_admin', 'Vikram Rathore', 'vikram@horizonestates.in', '+91 98200 41144',
 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(4, 'horizon-listing-04', 'grade-a-corporate-floor', 'Grade-A Corporate Floor',
 'A full floor in a LEED Platinum-certified tower in Bandra Kurla Complex, India''s premier business district. The column-free plate offers efficient floor planning, panoramic city views, a dedicated server room, and 100% power backup.',
 220000000, 'commercial', 'Commercial', 'Bandra Kurla Complex, Mumbai, Maharashtra', 'G Block, Bandra Kurla Complex', 'Mumbai', 'Maharashtra', '400051',
 0, 4, 12000, NULL, 2021, 12,
 '["https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["LEED Platinum Certified","100% Power Backup","High-Speed Elevators","Cafeteria & Lounge","Dedicated Server Room","Reserved Parking","24x7 Security","Metro Connectivity"]',
 1, 'approved', 1, 'system_admin', 'Vikram Rathore', 'vikram@horizonestates.in', '+91 98200 41144',
 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(5, 'horizon-listing-05', 'hillside-residential-plot', 'Hillside Residential Plot',
 'A fully entitled 1.2-acre NA plot on Tungarli Hill with sweeping Sahyadri valley views. Clear title, ready for immediate construction of a private villa or a boutique retreat.',
 42000000, 'sale', 'Plot', 'Lonavala, Maharashtra', 'Tungarli Hill Road, Lonavala', 'Lonavala', 'Maharashtra', '410401',
 0, 0, 52272, '1.2 Acres', NULL, 0,
 '["https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Valley Views","Gated Layout","Tarred Internal Roads","Water & Electricity At Plot","Approved NA Plot","Compound Wall","Clear Title"]',
 0, 'approved', 1, 'system_admin', 'Rajesh Khanna', 'rajesh@horizonestates.in', '+91 98200 41122',
 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(6, 'horizon-listing-06', 'cliffside-estate-plot', 'Cliffside Estate Plot',
 'A rare 2-acre cliffside parcel near Alibaug with unobstructed views across the Arabian Sea and private beach access. Zoned for a luxury villa with an infinity pool.',
 95000000, 'sale', 'Plot', 'Alibaug, Maharashtra', 'Revdanda Coastal Road, Alibaug', 'Alibaug', 'Maharashtra', '402201',
 0, 0, 87120, '2.0 Acres', NULL, 0,
 '["https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Unobstructed Sea View","Private Beach Access","Zoned for Luxury Villa","Completed Survey","Compound Wall","Water Connection","Electricity At Site"]',
 0, 'approved', 1, 'system_admin', 'Sanya Kapoor', 'sanya@horizonestates.in', '+91 98200 41155',
 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(7, 'horizon-listing-07', 'minimalist-courtyard-villa', 'Minimalist Courtyard Villa',
 'An award-winning courtyard home in Whitefield, built around a central landscaped court that draws light deep into every room. Features rooftop solar, rainwater harvesting, home automation, and EV charging.',
 124000000, 'sale', 'Villa', 'Whitefield, Bengaluru, Karnataka', 'Palm Meadows Avenue, Whitefield', 'Bengaluru', 'Karnataka', '560066',
 4, 5, 5200, '0.5 Acres', 2023, 2,
 '["https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Central Courtyard","Rooftop Solar","Rainwater Harvesting","Home Automation","EV Charging","Modular Kitchen","Clubhouse Access","24x7 Security"]',
 0, 'approved', 1, 'system_admin', 'Meera Nair', 'meera@horizonestates.in', '+91 98200 41133',
 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(8, 'horizon-listing-08', 'marina-sky-residence', 'Marina Sky Residence',
 'A bright, move-in-ready 3-bedroom residence in a landmark tower at DLF Cyber City. Offers a private balcony with skyline views, imported modular kitchen, and full power backup.',
 280000, 'rent', 'Apartment', 'Cyber City, Gurugram, Haryana', 'DLF Cyber City, Tower 9', 'Gurugram', 'Haryana', '122002',
 3, 3, 2600, NULL, 2022, 2,
 '["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Skyline Views","Private Balcony","Concierge Service","Swimming Pool","Fitness Studio","Indoor Games Room","Full Power Backup","Covered Parking"]',
 0, 'approved', 1, 'system_admin', 'Sanya Kapoor', 'sanya@horizonestates.in', '+91 98200 41155',
 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(9, 'horizon-listing-09', 'heritage-bungalow-koregaon-park', 'Heritage Bungalow, Koregaon Park',
 'A sensitively restored colonial-era bungalow on a tree-lined lane in Koregaon Park. Original Burma teak woodwork and high ceilings preserved with modern utilities.',
 156000000, 'sale', 'House', 'Koregaon Park, Pune, Maharashtra', 'Lane 7, Koregaon Park', 'Pune', 'Maharashtra', '411001',
 4, 4, 4400, '0.4 Acres', 1998, 2,
 '["https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Colonial Architecture","Mature Garden","Private Driveway","Restored Teak Woodwork","Staff Quarters","Borewell + Municipal Water","Gated Compound"]',
 0, 'approved', 1, 'system_admin', 'Rajesh Khanna', 'rajesh@horizonestates.in', '+91 98200 41122',
 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(10, 'horizon-listing-10', 'lakefront-luxury-apartment', 'Lakefront Luxury Apartment',
 'A lake-facing 3-bedroom apartment in the heart of Powai overlooking Hiranandani gardens. Generous living-dining layout and a sunlit balcony.',
 89000000, 'sale', 'Apartment', 'Powai, Mumbai, Maharashtra', 'Hiranandani Gardens, Powai', 'Mumbai', 'Maharashtra', '400076',
 3, 3, 2150, NULL, 2020, 2,
 '["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Lake View","Clubhouse","Swimming Pool","Gymnasium","Children''s Play Area","Jogging Track","24x7 Security","Power Backup"]',
 0, 'approved', 1, 'system_admin', 'Meera Nair', 'meera@horizonestates.in', '+91 98200 41133',
 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(11, 'horizon-listing-11', 'premium-retail-showroom', 'Premium Retail Showroom',
 'A high-street retail showroom on MG Road with full glass facade, escalator access, dedicated parking, and full fire-safety compliance.',
 950000, 'commercial', 'Commercial', 'MG Road, Bengaluru, Karnataka', 'MG Road, Near Trinity Circle', 'Bengaluru', 'Karnataka', '560001',
 0, 2, 3800, NULL, 2019, 6,
 '["https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1567521464027-f127ff144326?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["High Street Frontage","Full Glass Facade","Escalator Access","High Footfall","Dedicated Parking","Fire Safety Compliant","Power Backup"]',
 0, 'approved', 1, 'system_admin', 'Vikram Rathore', 'vikram@horizonestates.in', '+91 98200 41144',
 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80&fm=webp', NOW()),

(12, 'horizon-listing-12', 'riverside-farmhouse-estate', 'Riverside Farmhouse Estate',
 'A 3-acre farmhouse estate on the banks of the Kadav river near Karjat with private orchard, organic farm plot, swimming pool, gazebo, and caretaker quarters.',
 78000000, 'sale', 'Villa', 'Karjat, Maharashtra', 'Kadav River Road, Karjat', 'Karjat', 'Maharashtra', '410201',
 4, 4, 5600, '3.0 Acres', 2021, 2,
 '["https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1416331108676-a22ccb276e35?auto=format&fit=crop&w=1400&q=80&fm=webp","https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1400&q=80&fm=webp"]',
 '[]',
 '["Private Orchard","Swimming Pool","Organic Farm Plot","Gazebo & BBQ Deck","Borewell","Solar Water Heating","Caretaker Quarters","Gated Estate"]',
 0, 'approved', 1, 'system_admin', 'Sanya Kapoor', 'sanya@horizonestates.in', '+91 98200 41155',
 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80&fm=webp', NOW());

INSERT IGNORE INTO `testimonials` (`id`, `author`, `role`, `quote`, `rating`, `avatar_url`, `sort_order`, `is_active`) VALUES
(1, 'Aarav Mehta', 'Home Buyer, Mumbai', '"Horizon Estates handled our Worli purchase end to end. The title diligence and negotiation were flawless — we closed in under five weeks."', 5, 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80&fm=webp', 1, 1),
(2, 'Priya Sharma', 'Real Estate Investor, Bengaluru', '"Their advisors understood the commercial market better than anyone we spoke to. Our BKC floor has outperformed every projection."', 5, 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80&fm=webp', 2, 1),
(3, 'Ananya Iyer', 'NRI Buyer, Dubai', '"As an NRI buyer I needed confidence from 8,000 km away. The virtual walkthroughs and legal briefings made the process completely transparent."', 5, 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80&fm=webp', 3, 1),
(4, 'Rohan Kulkarni', 'Land Owner, Pune', '"I listed my Lonavala plot through Horizon and it sold at asking price within three weeks, with a clean escrow settlement."', 5, 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80&fm=webp', 4, 1);

INSERT IGNORE INTO `advisors` (`id`, `name`, `role`, `focus`, `experience`, `rera`, `phone`, `email`, `photo_url`, `sort_order`, `is_active`) VALUES
(1, 'Rajesh Khanna', 'Founder & Managing Director', 'Prime Residential · Mumbai', '22 years', 'MahaRERA A51900012345', '+91 98200 41122', 'rajesh@horizonestates.in', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80&fm=webp', 1, 1),
(2, 'Meera Nair', 'Head of Luxury Residential', 'Sea-Facing Homes · Mumbai & Goa', '16 years', 'MahaRERA A51900023456', '+91 98200 41133', 'meera@horizonestates.in', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80&fm=webp', 2, 1),
(3, 'Vikram Rathore', 'Director, Commercial Advisory', 'Grade-A Offices · Mumbai & Bengaluru', '18 years', 'MahaRERA A51900034567', '+91 98200 41144', 'vikram@horizonestates.in', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80&fm=webp', 3, 1),
(4, 'Sanya Kapoor', 'Senior Portfolio Advisor', 'Land & Farmhouse Estates', '11 years', 'MahaRERA A51900045678', '+91 98200 41155', 'sanya@horizonestates.in', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80&fm=webp', 4, 1),
(5, 'Arjun Deshpande', 'Head of NRI Services', 'Gulf & Southeast Asia Clients', '13 years', 'MahaRERA A51900056789', '+91 98200 41166', 'arjun@horizonestates.in', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80&fm=webp', 5, 1),
(6, 'Neha Reddy', 'Lead Legal & Escrow Counsel', 'Title Diligence & Closings', '14 years', 'MahaRERA A51900067890', '+91 98200 41177', 'neha@horizonestates.in', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80&fm=webp', 6, 1);

INSERT IGNORE INTO `insights` (`id`, `slug`, `category`, `title`, `excerpt`, `published_label`, `read_time`, `image_url`, `sort_order`, `is_published`) VALUES
(1, 'mumbai-luxury-outlook-2026', 'Market Outlook', 'Mumbai''s Luxury Property Market: The 2026 Outlook', 'Prime South Mumbai and Bandra continue to lead absorption, with sea-facing inventory under 2% vacancy.', '12 February 2026', '6 min read', 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80&fm=webp', 1, 1),
(2, 'nri-investment-guide', 'NRI Guide', 'The NRI Investment Guide to Buying Property in India', 'From FEMA compliance and NRE/NRO funding to Power of Attorney and repatriation rules for non-resident buyers.', '28 January 2026', '8 min read', 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80&fm=webp', 2, 1),
(3, 'rera-homebuyer-rights', 'Legal', 'RERA Explained: Your Rights as an Indian Homebuyer', 'Registration timelines, carpet-area definitions, escrow rules and how to verify a project before paying.', '9 January 2026', '5 min read', 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80&fm=webp', 3, 1),
(4, 'grade-a-commercial-2026', 'Commercial', 'Why Grade-A Commercial Assets Are Outperforming in 2026', 'Global capability centres are driving record leasing in BKC, Cyber City and Outer Ring Road.', '18 December 2025', '7 min read', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80&fm=webp', 4, 1),
(5, 'stamp-duty-across-states', 'Costs & Taxes', 'Stamp Duty & Registration Charges Across Indian States', 'A clear comparison across Maharashtra, Karnataka, Haryana, and Goa with worked examples.', '2 December 2025', '6 min read', 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80&fm=webp', 5, 1),
(6, 'goa-villa-premiums', 'Lifestyle', 'Goa''s Villa Market: What Drives Coastal Premiums', 'Beachfront scarcity, rental yields and Portuguese-era architecture across Candolim and Assagao.', '20 November 2025', '5 min read', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80&fm=webp', 6, 1);

INSERT IGNORE INTO `faqs` (`id`, `question`, `answer`, `sort_order`, `is_active`) VALUES
(1, 'Is there a charge for property viewings or consultations?', 'No. Shortlisting, guided site visits and virtual walkthroughs are complimentary for buyers and tenants. We are compensated by the seller or landlord only on a successful transaction.', 1, 1),
(2, 'Do you assist non-resident Indian (NRI) buyers?', 'Yes. Our dedicated Dubai desk supports NRI clients with FEMA-compliant funding, Power of Attorney drafting, virtual inspections and repatriation planning.', 2, 1),
(3, 'How does Horizon Estates verify a property before listing?', 'Every listing undergoes a title search, RERA registration check, encumbrance verification and a structural condition review. Every owner submission is also reviewed and approved by our Admin team before going live.', 3, 1),
(4, 'What is the typical timeline from offer to registration?', 'For a resale residential property with clear title, closing typically takes four to eight weeks, covering due diligence, agreement drafting, stamp duty and registration.', 4, 1),
(5, 'Can I list my own property, and is there a listing fee?', 'You can submit residential, land or commercial property at no upfront cost. Once approved by our advisory team, your property goes live with its own clean link.', 5, 1);

INSERT IGNORE INTO `site_settings` (`setting_key`, `setting_value`) VALUES
('site_name', 'Horizon Estates'),
('tagline', 'Find Your New Horizon'),
('headquarters', 'One Lodha Place, Senapati Bapat Marg, Lower Parel, Mumbai, Maharashtra 400013'),
('phone', '+91 22 4000 1234'),
('toll_free', '1800 209 4567'),
('public_email', 'advisory@horizonestates.in'),
('hours', 'Monday – Sunday: 9:00 AM – 9:00 PM IST'),
('rera', 'MahaRERA Reg. No. A51900012345'),
('founded', '2014'),
('stats_json', '[{"id":"stat-properties-sale","icon":"Home","value":"150+","label":"Properties for Sale"},{"id":"stat-properties-rent","icon":"Key","value":"250+","label":"Properties for Rent"},{"id":"stat-happy-clients","icon":"Users","value":"1200+","label":"Happy Clients"},{"id":"stat-years-exp","icon":"Award","value":"10+","label":"Years of Experience"}]');

SET FOREIGN_KEY_CHECKS = 1;
