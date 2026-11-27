import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bySlug, cms, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { FabricBrand, Fabric } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import Blocks from "@/components/Blocks";
import { FabricCard, Grid } from "@/components/Cards";

const get = (slug: string, locale: string) => bySlug<FabricBrand>("/fabric-brands", slug, locale as "ar", { logo: true, coverImage: true, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/brands/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const b = await get(slug, locale);
  return b ? buildMetadata({ locale, path: `/brands/${slug}`, seo: b.seo, title: b.name, description: b.tagline, image: b.coverImage || b.logo }) : {};
}

export default async function BrandPage({ params }: PageProps<"/[lang]/brands/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale);
  const b = await get(slug, locale);
  if (!b) notFound();
  const fabrics = (await cms<Fabric[]>("/fabrics", { locale, filters: { brand: { documentId: { $eq: b.documentId } } }, populate: POP.fabricCard, sort: ["isFeatured:desc", "createdAt:desc"], pagination: { limit: 100 } })) || [];
  return (
    <>
      <PageHeader title={b.name} subtitle={b.tagline} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.brands, url: `/${locale}/brands` }, { name: b.name, url: `/${locale}/brands/${slug}` }]} />
      <div className="container-x py-12">
        {b.description?.length ? <div className="mb-12 max-w-3xl"><Blocks blocks={b.description} /></div> : null}
        {fabrics.length ? <Grid>{fabrics.map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />)}</Grid> : <p className="py-20 text-center text-muted">{t.noResults}</p>}
      </div>
    </>
  );
}
