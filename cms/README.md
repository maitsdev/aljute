# Naseej Al Jute CMS (نسيج الجوت)

Headless **Strapi 5** CMS and commerce API for Naseej Al Jute, a men's thobe tailor in Madinah Al Munawwarah.
It covers premium fabrics, modern technology and classical craftsmanship, with an online store and an online thobe designer.

- **Arabic-first, bilingual** (ar default + en), SEO component on every page, sitemap and redirects API
- **Three account types:** Customer · Fabric Supplier (brand portal and sales report) · Tailor Shop (Madinah directory and bookings)
- **Thobe designer:** pick a fabric, then collar / placket / pocket / sleeve / sederi / notes, priced on the server
- **E-commerce:** server-side pricing with 15% VAT, delivery or pickup, measurement profiles, Moyasar online payment (mada, Visa/MC, Apple Pay), optional cash on delivery
- **Moderation:** partner brands, fabrics and shops stay drafts until an admin publishes them

## Quick start (local)
```bash
cd cms
cp .env.example .env    # then set real random secrets
npm install
npm run develop         # http://localhost:1337/admin
```
The first boot creates the `ar`/`en` locales, the Supplier and Tailor roles, all API permissions, and starter content (services, categories, thobe styles, designer steps, FAQ, pages, homepage, navigation).

## Docs
- [API reference](docs/API.md)
- [Content model, SEO structure and frontend mapping](docs/CONTENT-MODEL-AND-SEO.md)
- [Deploying on Hostinger](docs/DEPLOY-HOSTINGER.md)

## Project layout
```
config/                 server, database (sqlite dev / mysql prod), CORS, plugins
src/api/<type>/         content types (read-only REST) + custom endpoints
  account/ supplier/ tailor-portal/ customizer/ seo/ payment/   custom APIs
  order/services/checkout.js                                     pricing, orders, Moyasar reconciliation
src/components/         shared (seo, link, address…), sections (page builder), order, customization
src/bootstrap/          locales, roles & permissions, sign-up hook, SEO auto-fill, seed
src/utils/              money (halalas), validation, routes (URL patterns), Moyasar client
deploy/                 nginx config, MySQL backup script
ecosystem.config.js     PM2 for Hostinger VPS
```

## Notes
- Roles and permissions are declared in `src/bootstrap/permissions.js` and synced on boot (add-only).
- URL patterns used for the sitemap live in `src/utils/routes.js`. Keep them in sync with the frontend.
- Seeded prices and option surcharges are placeholders. Set real values in **Store Settings**, **Products** and **Customization Groups**.
