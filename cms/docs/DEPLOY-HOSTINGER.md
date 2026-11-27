# Deploying the Naseej Al Jute CMS on Hostinger

Strapi is a long-running Node.js server with an admin panel, a database and a media folder.
On Hostinger there are two ways to run it:

| | **A. Hostinger VPS (recommended)** | **B. Hostinger Node.js Web App (Business / Cloud plans)** |
|---|---|---|
| Control | Full (Ubuntu, root) | Managed via hPanel |
| Node version | Any (use 22 LTS) | Pick 22.x in hPanel |
| Database | MySQL/MariaDB on the VPS, or Hostinger MySQL | Hostinger MySQL (hPanel → Databases) |
| Media uploads | `public/uploads` on disk (persistent) | Check the plan keeps files between deploys; otherwise use S3-compatible storage |
| Suggested plan | KVM 2 (2 vCPU / 8 GB) or higher | Cloud Startup or higher |

> Strapi's admin build needs ~2 GB RAM. On small plans, build locally/CI and upload the `dist/` folder, or add swap.

Suggested domains: storefront `https://aljute.sa`, CMS/API `https://cms.aljute.sa`.

---

## A. Hostinger VPS (Ubuntu 22.04/24.04)

### 1. Server packages
```bash
ssh root@YOUR_VPS_IP
apt update && apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs nginx mariadb-server certbot python3-certbot-nginx git
npm install -g pm2
```

### 2. Database
```bash
mysql_secure_installation
mysql -u root -p
```
```sql
CREATE DATABASE aljute_cms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aljute'@'localhost' IDENTIFIED BY 'A-STRONG-PASSWORD';
GRANT ALL PRIVILEGES ON aljute_cms.* TO 'aljute'@'localhost';
FLUSH PRIVILEGES;
```
`utf8mb4` is required for Arabic text and emoji.

### 3. App
```bash
adduser --disabled-password deploy && su - deploy
git clone https://github.com/maitsdev/aljute.git ~/aljute
cd ~/aljute/cms
cp .env.example .env
nano .env          # see "Production .env" below
npm ci
NODE_ENV=production npm run build
pm2 start ecosystem.config.js --env production
pm2 save && pm2 startup   # run the printed command as root
```

### 4. Nginx + HTTPS
Point the DNS `A` record of `cms.aljute.sa` to the VPS IP (hPanel → Domains → DNS), then as root:
```bash
cp /home/deploy/aljute/cms/deploy/nginx-cms.conf /etc/nginx/sites-available/cms.aljute.sa
ln -s /etc/nginx/sites-available/cms.aljute.sa /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d cms.aljute.sa
```

### 5. First login
Open `https://cms.aljute.sa/admin` and create the first super-admin **immediately**. Until you do, anyone who opens that URL can create it.

### 6. Firewall and backups
```bash
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable
crontab -e   # as deploy:
15 3 * * * /home/deploy/aljute/cms/deploy/backup-mysql.sh >> /home/deploy/backup.log 2>&1
```

### 7. Updating
```bash
cd ~/aljute && git pull
cd cms && npm ci && NODE_ENV=production npm run build && pm2 reload aljute-cms
```

---

## B. Hostinger Node.js Web App (hPanel)

1. **hPanel → Databases → MySQL**: create a database and user. Note the host (often `localhost`), DB name and user (`u123456789_...`).
2. **hPanel → Websites → Add website → Node.js app**: connect the GitHub repo `maitsdev/aljute` (or upload a zip).
   - Root directory: `cms`
   - Node version: **22.x**
   - Build command: `npm ci && npm run build`
   - Start command: `npm run start`
3. Add every variable from **Production .env** below in the app's **Environment variables** screen.
4. Attach the domain `cms.aljute.sa` and enable SSL in hPanel.
5. Deploy, then open `/admin` and create the super-admin straight away.
6. Media: if redeploys wipe `public/uploads`, switch to an S3-compatible provider (e.g. `@strapi/provider-upload-aws-s3` with Cloudflare R2 or AWS S3). Do this before editors upload real images.

---

## Production `.env`

```ini
NODE_ENV=production
HOST=0.0.0.0
PORT=1337
PUBLIC_URL=https://cms.aljute.sa
FRONTEND_URL=https://aljute.sa
CORS_ORIGINS=https://aljute.sa,https://www.aljute.sa
IS_PROXIED=true

# generate each: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
APP_KEYS=key1,key2,key3,key4
API_TOKEN_SALT=...
ADMIN_JWT_SECRET=...
TRANSFER_TOKEN_SALT=...
JWT_SECRET=...
ENCRYPTION_KEY=...

DATABASE_CLIENT=mysql
DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_NAME=aljute_cms
DATABASE_USERNAME=aljute
DATABASE_PASSWORD=...
DATABASE_SSL=false

MOYASAR_SECRET_KEY=sk_live_...
MOYASAR_WEBHOOK_SECRET=...      # same value as the webhook "secret token" in Moyasar
SEED_DATA=true                  # first boot only; harmless afterwards (seed skips when data exists)
```

Never commit `.env`. Use **different** secrets for staging and production.

## Moyasar (online payments)

1. Create the account at moyasar.com and complete KYC (requires the commercial registration).
2. Put the **secret** key in `MOYASAR_SECRET_KEY`. Use `sk_test_` keys until go-live.
3. Dashboard → Webhooks: add `https://cms.aljute.sa/api/payments/moyasar/webhook` for the *payment paid / failed* events, with a secret token equal to `MOYASAR_WEBHOOK_SECRET`.
4. Every invoice also points its `callback_url` at the same endpoint. The CMS never trusts a webhook's contents: it re-fetches the invoice from Moyasar and checks the status, the amount (in halalas) and the currency before marking an order paid.

## Post-deploy checklist

- [ ] `/admin` super-admin created; extra editors invited with *Editor* / *Author* roles
- [ ] Settings → Users & Permissions → Advanced: email confirmation ON once SMTP is configured
- [ ] Email provider set up (e.g. Hostinger SMTP with `@strapi/provider-email-nodemailer`) for password resets
- [ ] Store Settings: VAT, shipping fee, free-shipping threshold, tailoring price reviewed
- [ ] Global: logo, favicon, contact phone/WhatsApp, CR and VAT numbers filled in
- [ ] Moyasar test payment end-to-end, then switch to live keys
- [ ] Backups cron running; restore tested once
- [ ] `https://cms.aljute.sa/robots.txt` disallows crawling (the API must not be indexed; the storefront is)

---

## Storefront (Next.js)

The storefront in `web/` is a separate Node app. Domain: `aljute.sa` (the CMS stays on `cms.aljute.sa`).

**Environment** (`web/.env.production` or the hPanel variables):
```ini
CMS_URL=http://127.0.0.1:1337          # server-to-server (same VPS); use https://cms.aljute.sa on separate hosting
NEXT_PUBLIC_CMS_URL=https://cms.aljute.sa
NEXT_PUBLIC_SITE_URL=https://aljute.sa
REVALIDATE_SECRET=<long random string>
IMAGES_UNOPTIMIZED=false
```
`NEXT_PUBLIC_*` values are baked in at build time, so rebuild after changing them.

**VPS:**
```bash
cd ~/aljute/web
npm ci && npm run build          # postbuild prepares .next/standalone
PORT=3000 pm2 start npm --name aljute-web -- start
pm2 save
```
Nginx: copy `cms/deploy/nginx-web.conf` to `/etc/nginx/sites-available/aljute.sa`, enable it, then run `certbot --nginx -d aljute.sa -d www.aljute.sa`.

**Hostinger Node.js Web App:** root directory `web`, Node 22, build `npm ci && npm run build`, start `npm start`.

**Publish webhook (instant updates):** Strapi admin → Settings → Webhooks → *Create*
URL `https://aljute.sa/api/revalidate`, header `x-revalidate-secret: <REVALIDATE_SECRET>`, events: Entry create/update/delete/publish/unpublish, Media update.

**CMS settings for the storefront:** `FRONTEND_URL=https://aljute.sa` (payment redirects and sitemap URLs) and `CORS_ORIGINS=https://aljute.sa,https://www.aljute.sa`.
