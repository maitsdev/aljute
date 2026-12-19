# Naseej Al Jute — Storefront (نسيج الجوت)

Next.js 16 (App Router, TypeScript, Tailwind CSS 4) storefront for the [Strapi CMS](../cms/README.md).
Arabic-first (RTL, default) with English (LTR). Layout follows Richy's structure, restyled in **navy & gold**.

## Colour system: navy & gold

| Token | Hex | Role |
|---|---|---|
| `navy-950` | `#07111F` | announcement bar, deepest shadows |
| `navy-900` | `#0B1B33` | **primary**: header, footer, primary buttons, headings |
| `navy-800` / `700` | `#12284A` / `#1B3765` | hover states, cards on navy, sederi colour |
| `gold-500` | `#C6A355` | **accent**: CTAs on navy, active tabs, price highlights, hairlines |
| `gold-400` | `#D8BC77` | gold text and links on navy |
| `gold-600` / `700` | `#A57E2E` / `#8A6A26` | gold text on light backgrounds (AA contrast) |
| `gold-100` / `200` | `#F7EFDC` / `#EEDFB8` | selected-option fills, soft highlights |
| `ivory` | `#FBF8F2` | page background (warm; flatters fabric photos) |
| `sand` | `#F3ECDF` | section bands, image placeholders |
| `line` | `#E5DCCB` | borders |
| `ink` / `muted` | `#101826` / `#5E6677` | body text / secondary text |

Contrast: navy-900 on ivory is 15.8:1, gold-500 on navy-900 is 7.0:1, and gold-700 on ivory is 4.8:1.
The logo's orange-gold sits naturally on navy. Navy bands carry a faint gold eight-point-star lattice (`.bg-pattern`).
Font: Tajawal (self-hosted via `@fontsource`, no Google Fonts call). The same tokens are the CMS **Global → theme** defaults.

## Pages
| Route | Notes |
|---|---|
| `/{ar,en}` | CMS page-builder homepage (hero → categories → *Design your thobe* → thobes → fabrics → brands → services → tailors → partners → FAQ) |
| `/thobes`, `/thobes/[slug]` | style filter (Saudi/Kuwaiti/Qatari/Emirati), tailored styles lead into the designer |
| `/fabrics`, `/fabrics/[slug]` | season/brand filters, **Design your thobe** button, buy by the metre |
| `/design-your-thobe?fabric=&style=` | stepper: Overview → Collar → Chest → Chest pocket → Sleeve → Sederi → Notes, live SVG preview + price |
| `/category/[slug]`, `/brands`, `/brands/[slug]`, `/search` | |
| `/services`, `/services/[slug]` | consultation / measurement booking |
| `/marketplace` | tailor marketplace: filters (city, specialty, max price, verified), sort, compare up to 3 shops, guarantees, "list your shop" |
| `/tailors-in-madinah`, `/tailors-in-madinah/[slug]` | directory with LocalBusiness schema, hours, WhatsApp, directions, booking |
| `/blog`, `/blog/[slug]`, `/faq`, `/contact`, `/[slug]` | CMS pages (about, terms, privacy, shipping, partners) |
| `/cart`, `/checkout`, `/checkout/success|cancelled` | server-priced quote, measurements, delivery/pickup, Moyasar or COD |
| `/login`, `/register?type=customer|supplier|tailor` | |
| `/account` | orders (marketplace orders expand to a production timeline: confirm receipt, request an alteration, review the shop), measurement profiles, appointments, profile |
| `/supplier` | sales KPIs, fabrics (create/edit, images, stock & availability), brand profile |
| `/tailor` | order board (stages, measurements, earnings), payouts summary, bookings, shop listing editor (price, lead time, IBAN, hours, map) |

## SEO
- `generateMetadata` on every page: title, description, canonical, `hreflang` for ar-SA, en and x-default, Open Graph, Twitter, robots
- JSON-LD: ClothingStore organisation, WebSite + SearchAction, BreadcrumbList, Product + Offer, Service, LocalBusiness with opening hours, FAQPage, BlogPosting, ItemList
- `sitemap.xml` from the CMS `/api/seo/sitemap`; `robots.txt` blocks account, cart and checkout pages
- CMS **Redirect** entries are applied in `src/proxy.ts` (301/308); `/` goes to `/ar` (or `/en` for English browsers)
- Pages are cached and tagged `cms`; Strapi's publish webhook calls `/api/revalidate` so edits go live immediately

## Security model
- JWT and refresh tokens live in **httpOnly cookies**; the browser never sees them
- The browser reaches Strapi only through `/api/cms/*`, an allow-list of the endpoints the storefront needs; expired tokens refresh transparently
- Prices are never trusted from the browser: the cart shows `/orders/quote`, and checkout re-prices on the server

## Develop
```bash
cp .env.example .env.local      # CMS on :1337
npm install
npm run dev                     # http://localhost:3000
```

## Docker
`docker build -t aljute-web --build-arg NEXT_PUBLIC_SITE_URL=… --build-arg NEXT_PUBLIC_CMS_URL=… --build-arg NEXT_PUBLIC_MEDIA_URL=… .`
Runtime env: `CMS_URL`, `REVALIDATE_SECRET`. Health check: `/api/health`. See [../cms/docs/DEPLOY-CLOUD.md](../cms/docs/DEPLOY-CLOUD.md).

## Deploy (Hostinger)
See [../cms/docs/DEPLOY-HOSTINGER.md](../cms/docs/DEPLOY-HOSTINGER.md#storefront-nextjs). In short:
`npm ci && npm run build && npm start` (runs the standalone server on `PORT`, default 3000).
