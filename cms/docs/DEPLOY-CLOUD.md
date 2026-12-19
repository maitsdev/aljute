# Deploying Naseej Al Jute to the cloud

The platform ships as two container images plus two managed services:

| Piece | What | Cloud option |
|---|---|---|
| `cms` image | Strapi 5 API, admin, marketplace, payments webhook, escrow cron | any container host |
| `web` image | Next.js storefront and partner portals | any container host |
| PostgreSQL | all data | Cloud SQL, Amazon RDS, Azure Database, Neon, Supabase, or the bundled container |
| S3-compatible bucket | uploaded images | Amazon S3, Cloudflare R2, Google Cloud Storage, or the bundled RustFS storage |

Containers keep nothing on disk, so they can be replaced, scaled out or moved between providers.
For Saudi data residency, pick a region in the Kingdom: **Google Cloud `me-central2` (Dammam)**, an
Oracle Cloud Jeddah or Riyadh region, or a local provider such as STC Cloud. AWS `me-central-1` is in the UAE.

## 1. One VM with Docker Compose (simplest)

Works on any Ubuntu VM: a Hostinger VPS, Google Compute Engine, AWS Lightsail or EC2, DigitalOcean, and others.

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
git clone https://github.com/maitsdev/aljute.git && cd aljute
cp .env.cloud.example .env && nano .env      # real secrets, domains, URLs
docker compose --profile proxy up -d --build
```

In production `.env`, set these:
```ini
PUBLIC_URL=https://cms.aljute.sa
FRONTEND_URL=https://aljute.sa
CORS_ORIGINS=https://aljute.sa,https://www.aljute.sa
S3_PUBLIC_URL=https://media.aljute.sa/aljute-media
```
Point the DNS A records for `aljute.sa`, `www`, `cms` and `media` at the VM. Caddy obtains the HTTPS certificates itself.
Then open `https://cms.aljute.sa/admin` and **create the super-admin straight away**.

The bundled database and media stay in the Docker volumes `db-data` and `media-data`. Back them up:
```bash
docker compose exec -T db pg_dump -U aljute aljute | gzip > backup-$(date +%F).sql.gz
```

## 2. Managed containers (scales automatically)

Push the images with the GitHub Actions workflow (`.github/workflows/ci.yml` publishes
`ghcr.io/<owner>/aljute-cms` and `aljute-web` on every push to `main`), then run them on
Google Cloud Run, AWS App Runner or ECS, Azure Container Apps, Render or Fly.io.

**CMS service** (port 1337, health check `/_health`, at least 1 GB of memory, keep **1 instance always on** because the escrow cron runs inside it):
```ini
NODE_ENV=production
PUBLIC_URL=https://cms.aljute.sa
FRONTEND_URL=https://aljute.sa
CORS_ORIGINS=https://aljute.sa,https://www.aljute.sa
APP_KEYS=… API_TOKEN_SALT=… ADMIN_JWT_SECRET=… TRANSFER_TOKEN_SALT=… JWT_SECRET=… ENCRYPTION_KEY=…
DATABASE_CLIENT=postgres
DATABASE_URL=postgres://USER:PASS@HOST:5432/aljute
DATABASE_SSL=true
UPLOAD_PROVIDER=s3
S3_BUCKET=aljute-media
S3_REGION=me-central2            # or auto for R2
S3_ENDPOINT=https://storage.googleapis.com   # GCS interop; R2: https://<account>.r2.cloudflarestorage.com; AWS: leave empty
S3_ACCESS_KEY_ID=…  S3_SECRET_ACCESS_KEY=…
S3_PUBLIC_URL=https://media.aljute.sa       # CDN or bucket public URL
MOYASAR_SECRET_KEY=…  MOYASAR_WEBHOOK_SECRET=…
CRON_ENABLED=true                # set false on extra replicas
```

**Web service** (port 3000, health check `/api/health`):
```ini
CMS_URL=https://cms.aljute.sa     # or the CMS's internal URL
REVALIDATE_SECRET=…
```
`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_CMS_URL` and `NEXT_PUBLIC_MEDIA_URL` are compiled in at **build** time.
Set them as GitHub repository variables, or as `--build-arg` values, and rebuild when they change.

### Example: Google Cloud Run in Dammam (me-central2)
```bash
REGION=me-central2
gcloud sql instances create aljute-db --database-version=POSTGRES_17 --region=$REGION --tier=db-g1-small
gcloud sql databases create aljute --instance=aljute-db
gcloud storage buckets create gs://aljute-media --location=$REGION --uniform-bucket-level-access
gcloud storage buckets add-iam-policy-binding gs://aljute-media --member=allUsers --role=roles/storage.objectViewer
# HMAC keys for the S3 interop API: Cloud Console → Cloud Storage → Settings → Interoperability
gcloud run deploy aljute-cms --image=ghcr.io/<owner>/aljute-cms:latest --region=$REGION --port=1337 \
  --memory=1Gi --min-instances=1 --add-cloudsql-instances=<project>:$REGION:aljute-db --env-vars-file=cms.env.yaml
gcloud run deploy aljute-web --image=ghcr.io/<owner>/aljute-web:latest --region=$REGION --port=3000 --env-vars-file=web.env.yaml
```
With Cloud SQL attached, use `DATABASE_HOST=/cloudsql/<project>:me-central2:aljute-db`, and leave `DATABASE_URL` and `DATABASE_SSL` unset.
Cloud Run can pull public GHCR images. For a private package, mirror the images to Artifact Registry first.

## Media bucket notes
- Uploads are public product and shop images, so the bucket (or a CDN in front of it) must allow anonymous **read**. Writes need the access key.
- `S3_ACL` stays empty for R2, GCS and modern AWS buckets ("bucket owner enforced"). Set it to `public-read` only for buckets that still use ACLs.
- Moving an existing install from `public/uploads` to a bucket: copy the folder into the bucket, then update `url` in the `files` table (`/uploads/…` → `S3_PUBLIC_URL/…`).

## After deploying
- Strapi admin → **Store Settings**: `marketplaceCommissionRate` (default 10%) and `escrowAutoReleaseDays` (default 7).
- Strapi admin → Settings → Webhooks: `https://aljute.sa/api/revalidate` with header `x-revalidate-secret`.
- Moyasar webhook: `https://cms.aljute.sa/api/payments/moyasar/webhook`.
- Approve tailor shops: **Tailor Shop** → check the details and price → set `moderationStatus` to approved → **Publish**.
- Shop payouts: shops enter an IBAN in their portal. Released amounts show in the shop's dashboard and on each order (`shopPayout`, `escrowStatus`). Bank transfers are made outside the platform.
