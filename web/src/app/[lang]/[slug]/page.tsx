import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bySlug, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { Page } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import Sections, { SECTIONS_POPULATE } from "@/components/Sections";
import { InquiryForm } from "@/components/Forms";

/** CMS pages: about, terms, privacy-policy, shipping-returns, partners, landing pages… */
const get = (slug: string, locale: string) => bySlug<Page>("/pages", slug, locale as "ar", { coverImage: true, sections: SECTIONS_POPULATE, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const p = await get(slug, locale);
  return p ? buildMetadata({ locale, path: `/${slug}`, seo: p.seo, title: p.title, description: p.excerpt, image: p.coverImage }) : {};
}

export default async function CmsPage({ params }: PageProps<"/[lang]/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale);
  const p = await get(slug, locale);
  if (!p) notFound();
  const firstIsRichText = p.sections?.[0]?.__component === "sections.rich-text";
  return (
    <>
      <PageHeader title={p.title} subtitle={firstIsRichText ? null : p.excerpt} crumbs={[{ name: t.home, url: `/${locale}` }, { name: p.title, url: `/${locale}/${slug}` }]} />
      <Sections sections={p.sections} locale={locale} />
      {p.template === "partner" && (
        <section className="container-x grid gap-6 pb-12 md:grid-cols-2">
          <div id="supplier" className="card p-8"><h2 className="text-xl font-extrabold text-navy-900">{t.supplier}</h2><p className="mt-2 text-sm text-muted">{locale === "ar" ? "اعرض أقمشتك وتابع مبيعاتك من بوابة الموردين." : "Showcase your fabrics and track your sales in the supplier portal."}</p><a href={`/${locale}/register?type=supplier`} className="btn-navy mt-6">{t.register}</a></div>
          <div id="tailor" className="card p-8"><h2 className="text-xl font-extrabold text-navy-900">{t.tailor}</h2><p className="mt-2 text-sm text-muted">{locale === "ar" ? "انضم لدليل خياطين المدينة المنورة واستقبل حجوزات العملاء." : "Join the Madinah tailor directory and receive customer bookings."}</p><a href={`/${locale}/register?type=tailor`} className="btn-navy mt-6">{t.register}</a></div>
          <div className="card p-8 md:col-span-2"><InquiryForm locale={locale} defaultType="supplier_partnership" /></div>
        </section>
      )}
    </>
  );
}
