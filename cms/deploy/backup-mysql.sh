#!/usr/bin/env bash
# Nightly backup of the CMS database + uploads (Hostinger VPS). Cron:  15 3 * * * /var/www/aljute/cms/deploy/backup-mysql.sh
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
set -a; source "$APP_DIR/.env"; set +a
DEST="${BACKUP_DIR:-$HOME/backups/aljute}"; STAMP="$(date +%F-%H%M)"
mkdir -p "$DEST"
mysqldump -h "$DATABASE_HOST" -P "${DATABASE_PORT:-3306}" -u "$DATABASE_USERNAME" -p"$DATABASE_PASSWORD" \
  --single-transaction --routines "$DATABASE_NAME" | gzip > "$DEST/db-$STAMP.sql.gz"
tar -czf "$DEST/uploads-$STAMP.tar.gz" -C "$APP_DIR/public" uploads
find "$DEST" -type f -mtime +14 -delete
echo "backup ok: $DEST ($STAMP)"
