# Horizon Estates — Hostinger Deployment Guide (No Build Needed on Server)

Is repository me `hostinger-deploy/` folder pehle se compiled & ready hai taaki aap GitHub se **Code -> Download ZIP** karke seedhe apne Hostinger server par upload kar sakein.

## Folder Placement on Hostinger (`File Manager`)

Apne domain folder (jaise `/home/u123456789/domains/yourdomain.com/`) me aise files rakhein:

```text
/home/u123456789/domains/yourdomain.com/
│
├── horizon-private/
│   └── config.php         <-- config.example.php ko copy/rename karke yahan rakhein (public_html ke BAHAR!)
│
└── public_html/           <-- hostinger-deploy/public_html/* ki saari files yahan extract karein
    ├── .htaccess
    ├── index.html
    ├── assets/
    ├── uploads/
    └── api/
```

## Quick 4-Step Launch

1. **MySQL Database Setup (`phpMyAdmin`):**
   - Hostinger hPanel -> **Databases** -> New MySQL Database & User banayein.
   - **phpMyAdmin** open karke `database.sql` (or `hostinger-deploy/database.sql`) import karein.
2. **Private Credentials (`horizon-private/config.php`):**
   - `hostinger-deploy/horizon-private/config.example.php` ko `domains/yourdomain.com/horizon-private/config.php` me rename karein (hamesha `public_html/` ke bahar).
   - Apne MySQL details (`db.*`), SMTP (`smtp.*`), `admin.notify_email`, `admin.setup_key`, aur `auth.google_client_id` fill karein.
3. **Upload Public Website (`public_html/`):**
   - `hostinger-deploy/public_html/` ke andar ki saari files/folders (including `.htaccess` aur `uploads/.htaccess`) apne `public_html/` folder me upload/extract karein.
4. **Claim First Super Admin (`/admin`):**
   - Browser me `https://yourdomain.com/admin` open karein.
   - Setup Key (jo `config.php` ke `admin.setup_key` me hai) dalkar apna Super Admin account banayein (ya configured `admin.notify_email` se Google Sign-In karein).
   - `/admin -> Profile & Settings` me **Send Test Mail** click karke SMTP confirm karein!
