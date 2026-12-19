# Naseej Al Jute — API reference

Base URL: `https://cms.aljute.sa/api` · JSON · Authenticated calls send `Authorization: Bearer <jwt>`.
Locale: add `?locale=ar` (default) or `?locale=en` to content requests.

## 1. Catalogue & content (read-only, public)

Standard Strapi 5 REST with `filters`, `populate`, `sort`, `pagination`, `fields`, `locale`. Only `find`/`findOne` exist; there are no write routes.

| Endpoint | Notes |
|---|---|
| `GET /global` | Site name, logo, header mega-menu, footer, contact, social, theme colours, default SEO |
| `GET /homepage` | `sections` dynamic zone (`populate[sections][populate]=*`) + `seo` |
| `GET /store-setting` | Currency, VAT, shipping fee, free-shipping threshold (for cart UI) |
| `GET /pages?filters[slug][$eq]=about` | About, legal, partner pages (page-builder sections) |
| `GET /services` | Bespoke Tailoring, Fabric Consultation, Digital Measurement Profile |
| `GET /product-categories?filters[categoryType][$eq]=thobe` | Summer/Winter, Saudi/Kuwaiti/Qatari/Emirati… |
| `GET /products?filters[thobeStyle][$eq]=saudi&populate=images` | Thobe styles and ready-made items |
| `GET /fabrics?filters[brand][slug][$eq]=al-noor&populate[0]=images&populate[1]=brand` | Approved fabrics only |
| `GET /fabric-brands` | Approved partner brands only |
| `GET /tailor-shops` | Approved Madinah tailor directory |
| `GET /articles`, `/article-categories`, `/faqs`, `/testimonials`, `/redirects` | |
| `GET /customization-groups` | Raw designer steps (prefer `/customizer/config`) |

Partner-only fields (`owner`, `moderationStatus`, `reviewNote`, `commissionRate`, private contact data) are never returned.

## 2. Thobe designer

`GET /customizer/config?fabric=<fabric-slug>&style=<product-slug>&locale=ar` (public)

Returns `fabric`, `styles[]` (tailored thobe styles with their tailoring fee), `steps[]` and `pricing`.
`steps[]` is: collar → placket → pocket → sleeve → sederi → notes. Each step has `options[]`: `{ code, label, image, priceDelta, isDefault }`.

Flow: fabric page → **"Design your thobe"** button → `/{locale}/design-your-thobe?fabric=<slug>` → call this endpoint → the customer picks options → add `{ type: 'custom_thobe', ... }` to the cart.

## 3. Accounts

| Endpoint | Body / notes |
|---|---|
| `POST /auth/local/register` | `{ username, email, password, fullName?, phone?, accountType?: 'customer'\|'supplier'\|'tailor', businessName?, preferredLocale? }` → `{ jwt, refreshToken, user }` |
| `POST /auth/local` | `{ identifier, password }` |
| `POST /auth/refresh` | `{ refreshToken }` (refresh-token mode) |
| `POST /auth/forgot-password`, `/auth/reset-password` | requires email provider |
| `GET /account/me` | profile + `role` + linked `fabricBrand` / `tailorShop` with `moderationStatus`, `isLive` |
| `PUT /account/me` | `{ fullName?, phone?, preferredLocale? }` |

`accountType: 'supplier'` gets the **Fabric Supplier** role and a draft fabric brand. `'tailor'` gets the **Tailor Shop** role and a draft shop listing. Both are `pending` until an admin publishes them.

## 4. Customer

### Measurement profiles (owner-scoped)
`GET|POST /measurement-profiles`, `GET|PUT|DELETE /measurement-profiles/:documentId`

Fields: `label, unit (cm|inch), height, weight, thobeLength, shoulderWidth, chest, waist, hips, sleeveLength, armhole, bicep, cuff, neck, frontLength, backLength, hemWidth, fitPreference (slim|regular|relaxed), isDefault, notes`.

### Cart & checkout
Cart items:
```jsonc
{ "type": "product", "product": "<documentId>", "quantity": 1, "size": "56" }          // ready-made
{ "type": "fabric", "fabric": "<documentId>", "meters": 3, "quantity": 1 }             // fabric by the metre
{ "type": "custom_thobe", "fabric": "<documentId>", "product": "<style documentId>",
  "quantity": 2, "options": { "collar": "french", "sleeve": "cufflinks", "sederi": "classic-sederi", "notes": "…" } }
```

| Endpoint | Body |
|---|---|
| `POST /orders/quote` (public) | `{ items, deliveryMethod: 'delivery'\|'pickup', locale, tailorShop? }` → server-priced totals (+ `tailorShop` summary) |
| `POST /orders/checkout` | `{ items, deliveryMethod, shippingAddress?, measurementMethod: 'profile'\|'in_store', measurementProfile?, paymentMethod: 'moyasar'\|'cash_on_delivery', customerNotes?, locale, tailorShop? }` → `{ order, paymentUrl }` |
| `GET /orders/me?page=1&pageSize=10` | customer's orders |
| `GET /orders/me/:orderNumber` | one order |
| `POST /orders/me/:orderNumber/verify-payment` | call on the Moyasar success page |
| `POST /orders/me/:orderNumber/confirm` | marketplace: customer confirms receipt → order `completed`, escrow `released` |
| `POST /orders/me/:orderNumber/amendment` | marketplace: `{ notes }` fit-guarantee alteration → back to `accepted`, escrow `disputed` |
| `POST /orders/me/:orderNumber/review` | marketplace, completed orders only, once: `{ rating: 1-5, fitRating?: 1-5, comment? }` |

Pricing (all server-side, SAR, VAT-inclusive by default):
`custom_thobe` = tailoring fee (chosen shop's tailoringPrice → style price → fabric.tailoringPrice → store default) + fabric.pricePerMeter × metersPerThobe + option surcharges.
Shipping is free at or above the threshold, and pickup is free. VAT is 15%, taken from Store Settings.

### Bookings
`POST /appointments` (guest or logged in): `{ appointmentType: 'fabric_consultation'|'measurement'|'fitting'|'home_visit', name, phone, email?, preferredDate, service?, tailorShop?, notes? }`
`GET /appointments/me`

### Contact / partnership
`POST /inquiries`: `{ inquiryType, name, email|phone, message, company?, subject? }`. Leave the hidden `website` field empty; it is a honeypot.

### Marketplace (public)
| Endpoint | Notes |
|---|---|
| `GET /marketplace/shops?locale=&q=&city=&specialty=&verified=true&minRating=&maxPrice=&sort=rating\|reviews\|price_asc\|price_desc\|fastest\|newest&page=&pageSize=` | shop cards: tailoringPrice, leadTimeDays, rating, reviewCount, completedOrders, isVerified… |
| `GET /marketplace/shops/:slug/reviews` | visible verified reviews (author shown as first name + initial) |
| `GET /marketplace/stats` | shops, verified shops, cities, completed orders |

**Marketplace order lifecycle** (`productionStage`): `awaiting_payment` → `awaiting_shop` (paid, or COD confirmed; escrow `held` for online payment) →
`accepted` → `cutting` → `sewing` → `finishing` → `quality_check` → `ready` → `out_for_delivery` (delivery only) → `delivered` → `completed`.
Every change is appended to `stageHistory`. The shop moves stages forward (it may skip some). The customer closes the order with `confirm`, or the hourly
cron does it `escrowAutoReleaseDays` after delivery. Commission (`marketplaceCommissionRate`, or the shop's private `commissionRate`) applies
to the tailoring and option part. The result is stored on the order as `platformFee` and `shopPayout`.

## 5. Fabric supplier portal (role: supplier)

| Endpoint | Notes |
|---|---|
| `GET /supplier/brand` / `PUT /supplier/brand` | tagline, description (blocks), logo, coverImage, country, website, contact. Edits → re-review |
| `GET /supplier/fabrics?locale=ar` | own fabrics incl. drafts: `moderationStatus`, `isLive` |
| `POST /supplier/fabrics` | name, code, pricePerMeter, season, composition, color, colorHex, pattern, weightGsm, originCountry, widthCm, metersPerThobe, images[], swatch, stockMeters, isAvailable, isCustomizable, sellByMeter, careInstructions, categories[] |
| `GET/PUT /supplier/fabrics/:documentId?locale=en` | `locale=en` adds or edits the English translation |
| `PATCH /supplier/fabrics/:documentId/availability` | `{ isAvailable?, stockMeters? }`, applies live without review |
| `GET /supplier/sales?from=2026-01-01&to=2026-12-31` | paid orders: gross, commission, net payout, by fabric, recent lines (no customer data) |
| `POST /upload` (multipart `files`) | returns media ids to use in the fields above |

## 6. Tailor shop portal (role: tailor)

| Endpoint | Notes |
|---|---|
| `GET /tailor/shop` / `PUT /tailor/shop` | shortDescription, description, logo, coverImage, gallery[], address, geo, phone, whatsapp, email, website, socialLinks[], openingHours[], specialties[], priceRange, acceptsOnlineOrders, tailoringPrice, leadTimeDays, establishedYear, payoutIban (SA IBAN, returned masked). Edits → re-review |
| `GET /tailor/orders?stage=open\|<stage>` | marketplace orders for this shop + `meta.payouts` (held, released, cashOnDelivery, open/completed counts) |
| `PATCH /tailor/orders/:orderNumber` | `{ stage, note? }`, forward only (rework allowed while an alteration is open) |
| `PUT /tailor/reviews/:documentId/reply` | `{ reply }` public answer under a review |
| `GET /tailor/appointments` | bookings made for this shop |
| `PATCH /tailor/appointments/:documentId` | `{ appointmentStatus: 'confirmed'\|'completed'\|'cancelled' }` |

## 7. Payments & SEO

| Endpoint | Notes |
|---|---|
| `POST /payments/moyasar/webhook` | Moyasar callback/webhook. Re-verifies with Moyasar's API before changing anything |
| `GET /seo/sitemap` | all indexable URLs with hreflang alternates → build `sitemap.xml` |
| `GET /seo/redirects` | 301/302 rules → frontend middleware |

## Moderation workflow (admin)

1. A partner registers → a draft brand or shop appears in **Content Manager** with `moderationStatus = pending`.
2. The admin reviews it, sets `moderationStatus = approved` (or `rejected` with a `reviewNote`), then clicks **Publish**.
3. Fabrics work the same way. A partner's later edits are saved to the draft; the live version doesn't change until the admin publishes again.
