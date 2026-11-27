import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bySlug, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata, faqJsonLd } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import { SITE_URL } from "@/lib/site";
import { formatPrice } from "@/lib/format";
import type { Service } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import Blocks from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import { FaqList } from "@/components/Sections";
import { BookingForm } from "@/components/Forms";
import { IconCheck } from "@/components/Icons";

const get = (slug: string, locale: string) => bySlug<Service>("/services", slug, locale as "ar", { image: true, icon: true, highlights: true, faqs: true, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const s = await get(slug, locale);
  return s ? buildMetadata({ locale, path: `/services/${slug}`, seo: s.seo, title: s.title, description: s.summary, image: s.image }) : {};
}

export default async function ServicePage({ params }: PageProps<"/[lang]/services/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale);
  const s = await get(slug, locale);
  if (!s) notFound();
  const online = s.bookingType === "online";
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", name: s.title, description: s.summary, provider: { "@id": `${SITE_URL}/#organization` }, areaServed: { "@type": "City", name: "Madinah" }, ...(s.priceFrom ? { offers: { "@type": "Offer", priceCurrency: "SAR", price: s.priceFrom } } : {}) }} />
      {s.faqs?.length ? <JsonLd data={faqJsonLd(s.faqs)} /> : null}
      <PageHeader title={s.title} subtitle={s.summary} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.services, url: `/${locale}/services` }, { name: s.title, url: `/${locale}/services/${slug}` }]} />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[1fr_24rem]">
        <div>
          <Blocks blocks={s.description} />
          {s.highlights?.length ? <ul className="mt-8 grid gap-3 sm:grid-cols-2">{s.highlights.map((h) => <li key={h.title} className="flex gap-3"><IconCheck className="size-5 shrink-0 text-gold-600" /><span><b className="text-navy-900">{h.title}</b>{h.text && <span className="block text-sm text-muted">{h.text}</span>}</span></li>)}</ul> : null}
          {s.faqs?.length ? <div className="mt-12"><h2 className="section-title mb-6">{t.faq}</h2><FaqList faqs={s.faqs} /></div> : null}
        </div>
        <aside className="card h-fit p-6 lg:sticky lg:top-32">
          {s.priceFrom ? <p className="mb-4 text-sm text-muted">{t.from} <b className="text-xl text-gold-700">{formatPrice(s.priceFrom, locale)}</b></p> : null}
          {online ? (
            <div className="space-y-3"><Link href={`/${locale}/design-your-thobe`} className="btn-gold w-full">{s.ctaLabel || t.designThobe}</Link><Link href={`/${locale}/account?tab=measurements`} className="btn-outline w-full">{t.measurements}</Link></div>
          ) : (
            <><h2 className="mb-4 font-extrabold text-navy-900">{s.ctaLabel || t.bookConsultation}</h2><BookingForm locale={locale} service={s.documentId} defaultType={slug.includes("measurement") ? "measurement" : "fabric_consultation"} /></>
          )}
        </aside>
      </div>
    </>
  );
}
