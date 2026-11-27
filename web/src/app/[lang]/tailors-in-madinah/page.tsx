import type { Metadata } from "next";
import Link from "next/link";
import { cmsList } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import { SITE_URL, paths } from "@/lib/site";
import type { TailorShop } from "@/lib/types";
import PageHeader, { Pagination } from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import { TailorCard, Grid } from "@/components/Cards";

export async function generateMetadata({ params }: PageProps<"/[lang]/tailors-in-madinah">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({
    locale, path: "/tailors-in-madinah",
    title: locale === "ar" ? "دليل خياطين الثياب الرجالية في المدينة المنورة | نسيج الجوت" : "Men's Thobe Tailors in Madinah — Directory | Naseej Al Jute",
    description: locale === "ar" ? "قائمة محلات خياطة الثياب الرجالية في المدينة المنورة: العناوين، ساعات العمل، التواصل والحجز." : "Directory of men's thobe tailor shops in Madinah: addresses, opening hours, contact and booking.",
  });
}

export default async function TailorsPage({ params, searchParams }: PageProps<"/[lang]/tailors-in-madinah">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const page = Math.max(1, parseInt(str((await searchParams).page)) || 1);
  const { data, pageCount } = await cmsList<TailorShop>("/tailor-shops", { locale, sort: ["isFeatured:desc", "isVerified:desc", "name:asc"], populate: { coverImage: true, address: true }, pagination: { page, pageSize: 18 } });
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: t.tailors, itemListElement: data.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${paths.tailor(locale, s.slug)}`, name: s.name })) }} />
      <PageHeader title={locale === "ar" ? "دليل خياطين الثياب الرجالية في المدينة المنورة" : "Men's thobe tailors in Madinah"} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.tailors, url: `/${locale}/tailors-in-madinah` }]}
        subtitle={locale === "ar" ? "محلات خياطة موثوقة في المدينة المنورة — تواصل واحجز موعدك مباشرة." : "Trusted tailor shops across Madinah — contact them and book directly."}>
        <Link href={`/${locale}/register?type=tailor`} className="btn-gold mt-6">{locale === "ar" ? "أضف محل الخياطة الخاص بك" : "List your tailor shop"}</Link>
      </PageHeader>
      <div className="container-x py-12">
        {data.length ? <Grid cols={3}>{data.map((s) => <TailorCard key={s.documentId} s={s} locale={locale} />)}</Grid> : <p className="py-20 text-center text-muted">{t.noResults}</p>}
        <Pagination page={page} pageCount={pageCount} href={(p) => `/${locale}/tailors-in-madinah?page=${p}`} />
      </div>
    </>
  );
}
