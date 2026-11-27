# Content model, SEO structure and frontend mapping

## Locales
Arabic (`ar`) is the default and `x-default`; English (`en`) is secondary. Catalogue types are localized.
Prices, stock, images and enums are shared across locales: you edit them once and they apply in both languages.

## Content types

| Type | Kind | i18n | Draft/Publish | Purpose |
|---|---|---|---|---|
| Global | single | ✓ | – | Logo, mega-menu, footer, contact, social, theme colours, CR/VAT numbers, default SEO |
| Homepage | single | ✓ | ✓ | Page-builder `sections` + SEO |
| Store Settings | single | – | – | VAT, shipping, tailoring defaults, commission, COD/online payment switches |
| Page | collection | ✓ | ✓ | About, legal, partners, landing pages (page builder) |
| Service | collection | ✓ | ✓ | Bespoke Tailoring · Fabric Consultation · Digital Measurement Profile |
| Product Category | collection | ✓ | ✓ | Thobe & fabric categories (tree via `parent`/`children`, `season`) |
| Product | collection | ✓ | ✓ | `tailored_thobe` styles (price = tailoring fee), `ready_made_thobe` with sizes/stock, accessories, gift sets |
| Fabric Brand | collection | ✓ | ✓ | Partner supplier: owner, moderation, commission |
| Fabric | collection | ✓ | ✓ | Price/metre, metres/thobe, season, colour/hex, composition, GSM, stock, `isCustomizable`, `sellByMeter` |
| Customization Group | collection | ✓ | – | Designer step + options (`code`, label, image, `priceDelta`, default) |
| Tailor Shop | collection | ✓ | ✓ | Madinah directory: address, geo, hours, specialties, verification, plan |
| Article / Article Category | collection | ✓ | ✓ | Blog / style guides for organic search |
| FAQ, Testimonial | collection | ✓ | ✓ | Reusable in sections and services |
| Measurement Profile | collection | – | – | Customer-owned measurements |
| Order | collection | – | – | Created only by checkout; line items keep a snapshot of product/fabric/options |
| Appointment | collection | – | – | Consultation / measurement / fitting bookings |
| Inquiry | collection | – | – | Contact and partnership leads |
| Redirect | collection | – | – | Old-site → new-site 301s |

### Page-builder sections (Homepage & Page `sections`)
`hero-slider` · `category-showcase` · `product-carousel` · `fabric-carousel` · `brand-strip` · `services-grid` · `promo-banner` · `image-text` · `rich-text` · `testimonials` · `faq-list` · `stats` · `tailor-shop-list` · `customizer-cta` · `partner-cta` · `features`

The seeded homepage follows a Richy-style flow: hero slider → category mega-cards ("Shop now") → *Design your thobe* → tailored thobes → summer & winter fabrics → partner brands → services → Madinah tailor directory → partner CTA → FAQ.

## SEO structure

**Every indexable type has the `shared.seo` component:** `metaTitle` (≤70), `metaDescription` (≤170), `keywords`, `metaRobots`, `canonicalURL`, `preventIndexing`, `metaImage`, `openGraph` (title, description, image, type) and `structuredData` (a JSON-LD override).

- **Never empty.** On save, a missing `metaTitle` / `metaDescription` is filled from the entry (e.g. `"<name> | نسيج الجوت"` plus its summary), in each locale.
- **Clean, keyword-rich, stable URLs.** Latin `slug` (uid) per entry. Patterns are in `src/utils/routes.js`:

| Content | URL |
|---|---|
| Home | `/{ar\|en}` |
| Page | `/{locale}/{slug}` |
| Service | `/{locale}/services/{slug}` |
| Category | `/{locale}/category/{slug}` |
| Product / thobe style | `/{locale}/thobes/{slug}` |
| Fabric | `/{locale}/fabrics/{slug}` |
| Fabric brand | `/{locale}/brands/{slug}` |
| Tailor shop | `/{locale}/tailors-in-madinah/{slug}` |
| Article | `/{locale}/blog/{slug}` |

- **Sitemap with hreflang.** `GET /api/seo/sitemap` returns every published URL, `lastmod` and `ar`/`en`/`x-default` alternates, and excludes `preventIndexing`.
- **Redirects.** Add old `aljute.maits.sa` URLs in *Redirect* and the frontend serves them as 301s, so existing rankings carry over.
- **Drafts are invisible.** Unpublished partner content never reaches the public API or the sitemap.
- **The API itself is not indexed.** The CMS `robots.txt` disallows everything; only the storefront is crawlable.

### JSON-LD the frontend should output (unless `seo.structuredData` overrides it)
| Page | schema.org |
|---|---|
| All | `Organization` + `WebSite` (with `SearchAction`) from Global |
| Home / contact | `LocalBusiness` (`ClothingStore`), address Madinah, geo, opening hours, phone |
| Product / fabric | `Product` + `Offer` (`priceCurrency: SAR`, `availability`), `brand` |
| Category / listing | `CollectionPage` + `ItemList`, `BreadcrumbList` |
| Service | `Service` with `areaServed: Madinah` |
| Tailor shop | `LocalBusiness` (address, geo, `openingHoursSpecification`, `priceRange`) |
| Article | `Article` / `BlogPosting` |
| FAQ section | `FAQPage` |

### Frontend `<head>` checklist
`<html lang="ar" dir="rtl">` (or `en`/`ltr`) · `<title>` and meta description from `seo` · `<link rel="canonical">` · `<link rel="alternate" hreflang>` for `ar`, `en` and `x-default` · Open Graph and Twitter tags · `robots` meta from `metaRobots`/`preventIndexing` · media `alternativeText` as image `alt` · Next.js ISR or webhooks for freshness.

## Theme (Global → theme): navy & gold

| Token | Default | Use |
|---|---|---|
| primaryColor | `#0B1B33` | navy: header, footer, primary buttons, headings |
| accentColor | `#C6A355` | gold: CTAs on navy, prices, active states, dividers |
| secondaryAccentColor | `#A57E2E` | deep gold: gold text on light backgrounds (AA contrast), hover |
| backgroundColor | `#FBF8F2` | ivory page background |
| surfaceColor | `#F3ECDF` | sand: cards, section bands |
| textColor | `#101826` | ink body text |
| headingFont / bodyFont | `Tajawal` | Arabic and Latin |

The storefront (`web/`) uses the same palette, see `web/src/app/globals.css`.

## Frontend integration (recommended: Next.js App Router on Hostinger or Vercel)
- Fetch `global` and `homepage` server-side with ISR (`revalidate: 300`). Add a Strapi webhook (Settings → Webhooks) on publish → `POST /api/revalidate` on the frontend.
- Fabric page: an **"صمم ثوبك / Design your thobe"** button → `/[locale]/design-your-thobe?fabric=<slug>`. Render `steps` as the stepper (Overview → Collar → Chest → Chest pocket → Sleeve → Sederi → Notes), as in the reference customizer.
- Keep the cart client-side. Show totals from `POST /orders/quote`, never computed in the browser.
- Checkout: `POST /orders/checkout` → `window.location = paymentUrl` → success page calls `verify-payment`.
- Partner dashboards: `/[locale]/supplier/*` and `/[locale]/tailor/*`, guarded by `GET /account/me` → `role`.
