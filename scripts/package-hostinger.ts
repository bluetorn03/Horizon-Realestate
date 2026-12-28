import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const distDir = join(root, 'dist');
const backendPublic = join(root, 'backend', 'public_html');
const backendPrivate = join(root, 'backend', 'horizon-private');
const deployDir = join(root, 'hostinger-deploy');

if (!existsSync(join(distDir, 'index.html'))) {
  console.error('Missing dist/index.html. Run `bun run build` before packaging.');
  process.exit(1);
}

console.log('Packaging ready-to-upload Hostinger bundle into hostinger-deploy/ ...');

rmSync(deployDir, { recursive: true, force: true });
const outPublic = join(deployDir, 'public_html');
const outPrivate = join(deployDir, 'horizon-private');
mkdirSync(outPublic, { recursive: true });
mkdirSync(outPrivate, { recursive: true });

// 1. Copy compiled Vite SPA assets -> public_html/
cpSync(distDir, outPublic, { recursive: true });

// 2. Copy PHP API + .htaccess rules -> public_html/ (skip runtime test uploads)
cpSync(join(backendPublic, '.htaccess'), join(outPublic, '.htaccess'));
cpSync(join(backendPublic, 'api'), join(outPublic, 'api'), { recursive: true });

mkdirSync(join(outPublic, 'uploads', 'properties'), { recursive: true });
mkdirSync(join(outPublic, 'uploads', 'videos'), { recursive: true });
cpSync(join(backendPublic, 'uploads', '.htaccess'), join(outPublic, 'uploads', '.htaccess'));
writeFileSync(join(outPublic, 'uploads', '.gitkeep'), '');
writeFileSync(join(outPublic, 'uploads', 'properties', '.gitkeep'), '');
writeFileSync(join(outPublic, 'uploads', 'videos', '.gitkeep'), '');

// 3. Copy private config template -> horizon-private/ (kept outside public_html on server)
cpSync(
  join(backendPrivate, 'config.example.php'),
  join(outPrivate, 'config.example.php')
);

// 4. Copy SQL schema & seeds -> hostinger-deploy/database.sql
cpSync(join(root, 'database.sql'), join(deployDir, 'database.sql'));

// Sanity check critical files
const requiredFiles = [
  join(deployDir, 'database.sql'),
  join(outPrivate, 'config.example.php'),
  join(outPublic, '.htaccess'),
  join(outPublic, 'index.html'),
  join(outPublic, 'uploads', '.htaccess'),
  join(outPublic, 'api', 'bootstrap.php'),
  join(outPublic, 'api', 'sitemap.php'),
  join(outPublic, 'api', 'lib', 'phpmailer', 'PHPMailer.php'),
];

for (const file of requiredFiles) {
  if (!existsSync(file) || statSync(file).size === 0) {
    console.error(`Required Hostinger package file missing or empty: ${file}`);
    process.exit(1);
  }
}

console.log('Hostinger deployment bundle ready at ./hostinger-deploy/');
