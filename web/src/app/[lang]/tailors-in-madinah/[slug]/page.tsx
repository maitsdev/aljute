import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { bySlugOrDefault as bySlug, cms, POP } from "@/lib/cms";
import { formatPrice, formatDate } from "@/lib/format";
import { mk, type Review } from "@/lib/marketplace";
import Stars from "@/components/marketplace/Stars";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import { SITE_URL, paths } from "@/lib/site";
import { mediaUrl } from "@/lib/media";
import type { TailorShop } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import Blocks from "@/components/Blocks";
import CmsImage from "@/components/CmsImage";
import JsonLd from "@/components/JsonLd";
import { BookingForm } from "@/components/Forms";
import { IconPin, IconPhone } from "@/components/Icons";

const DAY_AR: Record<string, string> = { saturday: "السبت", sunday: "الأحد", monday: "الإثنين", tuesday: "الثلاثاء", wednesday: "الأربعاء", thursday: "الخميس", friday: "الجمعة" };
const SCHEMA_DAY: Record<string, string> = { saturday: "Saturday", sunday: "Sunday", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday" };
const hm = (v?: string | null) => (v ? v.slice(0, 5) : "");

const get = (slug: string, locale: string) => bySlug<TailorShop>("/tailor-shops", slug, locale as "ar", { logo: true, coverImage: true, gallery: true, address: true, geo: true, openingHours: true, specialties: true, socialLinks: true, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/tailors-in-madinah/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const s = await get(slug, locale);
  return s ? buildMetadata({ locale, path: `/tailors-in-madinah/${slug}`, seo: s.seo, title: s.name, description: s.shortDescription, image: s.coverImage || s.logo }) : {};
}

export default async function TailorPage({ params }: PageProps<"/[lang]/tailors-in-madinah/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale);
  const s = await get(slug, locale);
  if (!s) notFound();
  const m = mk(locale);
  const reviews = (await cms<Review[]>(`/marketplace/shops/${encodeURIComponent(s.slug)}/reviews`, { locale, pageSize: 20 })) || [];
  const orderable = s.acceptsOnlineOrders !== false;
  const hours = s.openingHours || [];
  const ld = {
    "@context": "https://schema.org", "@type": "LocalBusiness", additionalType: "https://schema.org/ClothingStore", "@id": `${SITE_URL}${paths.tailor(locale, s.slug)}`,
    name: s.name, description: s.shortDescription || undefined, image: [mediaUrl(s.coverImage), mediaUrl(s.logo)].filter(Boolean), telephone: s.phone || undefined, url: s.website || `${SITE_URL}${paths.tailor(locale, s.slug)}`,
    priceRange: s.priceRange === "budget" ? "$" : s.priceRange === "premium" ? "$$$" : "$$",
    address: { "@type": "PostalAddress", streetAddress: s.address?.line1 || undefined, addressLocality: s.address?.city || "Madinah", addressRegion: "Al Madinah", postalCode: s.address?.postalCode || undefined, addressCountry: "SA" },
    ...(s.geo?.latitude && s.geo?.longitude ? { geo: { "@type": "GeoCoordinates", latitude: s.geo.latitude, longitude: s.geo.longitude } } : {}),
    openingHoursSpecification: hours.filter((h) => !h.isClosed && h.opensAt).flatMap((h) => [
      { "@type": "OpeningHoursSpecification", dayOfWeek: SCHEMA_DAY[h.day], opens: hm(h.opensAt), closes: hm(h.closesAt) },
      ...(h.opensAt2 ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: SCHEMA_DAY[h.day], opens: hm(h.opensAt2), closes: hm(h.closesAt2) }] : []),
    ]),
    ...(s.rating && s.reviewCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: s.rating, reviewCount: s.reviewCount } } : {}),
  };
  const maps = s.geo?.googleMapsUrl || (s.geo?.latitude ? `https://www.google.com/maps?q=${s.geo.latitude},${s.geo.longitude}` : null);
  return (
    <>
      <JsonLd data={ld} />
      <PageHeader title={s.name} subtitle={s.shortDescription} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.tailors, url: `/${locale}/tailors-in-madinah` }, { name: s.name, url: paths.tailor(locale, s.slug) }]} />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-8">
          {s.coverImage && <div className="relative aspect-[16/7] overflow-hidden rounded-2xl"><CmsImage media={s.coverImage} alt={s.name} priority className="object-cover" sizes="(max-width:1024px) 100vw, 60vw" /></div>}
          <Blocks blocks={s.description} />
          {s.specialties?.length ? <div className="flex flex-wrap gap-2">{s.specialties.map((x) => <span key={x.title} className="chip">{x.title}</span>)}</div> : null}
          {s.gallery?.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{s.gallery.map((g) => <div key={g.id} className="relative aspect-square overflow-hidden rounded-xl"><CmsImage media={g} sizes="33vw" className="object-cover" /></div>)}</div> : null}
          <section aria-labelledby="reviews">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="reviews" className="text-xl font-extrabold text-navy-900">{m.reviews}</h2>
              {s.rating ? <span className="flex items-center gap-2 text-sm"><Stars value={Number(s.rating)} /> <b>{Number(s.rating).toFixed(1)}</b> <span className="text-muted">({s.reviewCount})</span></span> : null}
            </div>
            {reviews.length ? (
              <ul className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <li key={r.documentId} className="card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="flex items-center gap-2"><Stars value={r.rating} /><b className="text-navy-900">{r.authorName || "—"}</b></span>
                      <span className="text-xs text-muted">{formatDate(r.createdAt, locale)}</span>
                    </div>
                    {r.fitRating ? <p className="mt-1 text-xs text-muted">{m.fitRating}: {r.fitRating}/5</p> : null}
                    {r.comment && <p className="mt-3 text-sm leading-relaxed">{r.comment}</p>}
                    {r.shopReply && <p className="mt-3 border-s-2 border-gold-500 ps-3 text-sm text-muted"><b className="text-navy-900">{s.name}:</b> {r.shopReply}</p>}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-4 text-sm text-muted">{m.noReviews}</p>}
          </section>
        </div>
        <aside className="space-y-6">
          <div className="card space-y-4 p-6">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-xs text-muted">{m.from}</dt><dd className="text-xl font-extrabold text-gold-700">{s.tailoringPrice !== null && s.tailoringPrice !== undefined ? formatPrice(Number(s.tailoringPrice), locale) : "—"}</dd></div>
              <div><dt className="text-xs text-muted">{m.leadTime}</dt><dd className="text-xl font-extrabold text-navy-900">{s.leadTimeDays ?? 7} <span className="text-sm font-bold">{m.days}</span></dd></div>
              {s.establishedYear ? <div><dt className="text-xs text-muted">{m.est}</dt><dd className="font-bold">{s.establishedYear}</dd></div> : null}
              <div><dt className="text-xs text-muted">{m.completed}</dt><dd className="font-bold">{s.completedOrders || 0}</dd></div>
            </dl>
            {s.isVerified && <p className="chip border-success/40 text-success">✓ {m.verified}</p>}
            {orderable && <Link href={`/${locale}/design-your-thobe?shop=${encodeURIComponent(s.slug)}`} className="btn-gold w-full">{m.orderHere}</Link>}
          </div>
          <div className="card space-y-3 p-6 text-sm">
            {(s.address?.line1 || s.address?.district) && <p className="flex gap-2"><IconPin className="size-5 shrink-0 text-gold-600" />{[s.address?.line1, s.address?.district, s.address?.city].filter(Boolean).join("، ")}</p>}
            {s.phone && <p className="flex gap-2"><IconPhone className="size-5 text-gold-600" /><a dir="ltr" href={`tel:${s.phone}`}>{s.phone}</a></p>}
            <div className="flex flex-wrap gap-2 pt-2">
              {s.whatsapp && <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} className="btn-gold px-4 py-2" rel="noopener noreferrer" target="_blank">{t.whatsapp}</a>}
              {s.phone && <a href={`tel:${s.phone}`} className="btn-outline px-4 py-2">{t.call}</a>}
              {maps && <a href={maps} className="btn-outline px-4 py-2" rel="noopener noreferrer" target="_blank">{t.directions}</a>}
            </div>
          </div>
          {hours.length ? (
            <div className="card p-6">
              <h2 className="mb-3 font-extrabold text-navy-900">{t.openingHours}</h2>
              <dl className="space-y-1.5 text-sm">{hours.map((h) => <div key={h.day} className="flex justify-between"><dt className="text-muted">{locale === "ar" ? DAY_AR[h.day] : SCHEMA_DAY[h.day]}</dt><dd dir="ltr" className="font-bold">{h.isClosed ? t.closed : `${hm(h.opensAt)}–${hm(h.closesAt)}${h.opensAt2 ? ` · ${hm(h.opensAt2)}–${hm(h.closesAt2)}` : ""}`}</dd></div>)}</dl>
            </div>
          ) : null}
          <div className="card p-6"><h2 className="mb-4 font-extrabold text-navy-900">{t.bookConsultation}</h2><BookingForm locale={locale} tailorShop={s.documentId} defaultType="measurement" /></div>
        </aside>
      </div>
    </>
  );
}
