# AGENTS.md — Horizon Estates Architecture & Setup Notes

## App overview
Horizon Estates — Vite + React 19 + TypeScript + Tailwind CSS luxury real estate platform for the Indian market, powered by a **PHP 8 PDO + MySQL (`phpMyAdmin`) backend** ready for Hostinger shared hosting (zero Firebase or Vercel dependencies).
- Package manager: **bun** (repo has `bun.lock`).
- Dev server: `bun run dev` (`vite --port=3000 --host=0.0.0.0`), proxying `/api`, `/uploads`, and `/sitemap.xml` to `VITE_API_PROXY_TARGET` (default `http://127.0.0.1:8080`).
- **Multi-page routing:** `react-router-dom` (`BrowserRouter`) in [`src/App.tsx`](src/App.tsx), including dedicated `/admin` console and clean root-level property URLs (`/:slug`).

## Structure
- `src/pages/*` — Home, Properties, PropertyDetail (`/:slug` & `/properties/:id`), About, Services, Agents, Insights, Contact, Admin (`/admin`), ResetPassword (`/reset-password`), NotFound.
- `src/context/AuthContext.tsx` & `src/context/SiteContext.tsx` — session bootstrap, Google GIS OAuth, email/password auth, dynamic site settings, CMS state, media limits, and property approval/edit-lock workflow.
- `src/lib/api.ts` — typed API client communicating with `/api/*.php` using cookie sessions and `X-CSRF-Token`.
- `backend/public_html/` — PHP 8 PDO API, bundled official **PHPMailer `v7.5.0`**, `.htaccess`, `uploads/.htaccess` security rules.
- `backend/horizon-private/config.example.php` — private server configuration template (DB, SMTP, Google OAuth Client ID, Admin Email, Setup Key, media limits). Must always live outside `public_html/` as `horizon-private/config.php`.
- `database.sql` — MySQL / MariaDB InnoDB schema (`utf8mb4_unicode_ci`) + curated `.webp` launch listings & CMS seed data.
- `hostinger-deploy/` — pre-built Hostinger-ready deployment bundle generated via `bun run build:hostinger`.

## Build & Verify
- Typecheck: `bun run lint`
- Production bundle + Hostinger ZIP folder sync: `bun run build:hostinger`
- PHP syntax lint: `find backend -name '*.php' -exec php -l {} +`
