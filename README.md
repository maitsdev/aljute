# Naseej Al Jute (نسيج الجوت)

Cloud-based thobe tailoring platform: an online store plus a **multi-shop tailoring marketplace**.
Customers compare reviewed tailor shops (price, lead time, verified reviews), design their thobe, pay into escrow and track
production stage by stage. Shops get an order board, payouts and reviews.

| Folder | What |
|---|---|
| [`cms/`](cms/README.md) | Headless Strapi 5 CMS + commerce API (content, SEO, accounts, designer, checkout, partner portals) |
| [`web/`](web/README.md) | Next.js 16 storefront: navy & gold, Arabic-first, thobe designer, cart/checkout, customer & partner portals |

## Run everything with Docker
```bash
cp .env.cloud.example .env      # set real secrets
docker compose up -d --build    # storefront http://localhost:3000 · CMS http://localhost:1337/admin
```
PostgreSQL and S3-compatible media storage are included. In the cloud, swap them for managed services.

## Deploy
- **Cloud** (one VM with Docker + automatic HTTPS, or managed containers such as Cloud Run in Dammam, AWS, Azure or Render): [cms/docs/DEPLOY-CLOUD.md](cms/docs/DEPLOY-CLOUD.md)
- **Hostinger** (PM2 + Nginx): [cms/docs/DEPLOY-HOSTINGER.md](cms/docs/DEPLOY-HOSTINGER.md)
- CI (`.github/workflows/ci.yml`) builds both apps and publishes `ghcr.io/<owner>/aljute-cms` and `aljute-web` images from `main`.
