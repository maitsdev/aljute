import type { Metadata } from "next";
import { cms } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { FabricBrand } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import { BrandCard, Grid } from "@/components/Cards";

export async function generateMetadata({ params }: PageProps<"/[lang]/brands">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/brands", title: locale === "ar" ? "علامات أقمشة الثياب | نسيج الجوت" : "Thobe Fabric Brands | Naseej Al Jute", description: locale === "ar" ? "تصفح أقمشة الثياب حسب العلامة التجارية واختر قماشك المفضل." : "Browse thobe fabrics by brand and choose your favourite." });
}

export default async function BrandsPage({ params }: PageProps<"/[lang]/brands">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const brands = (await cms<FabricBrand[]>("/fabric-brands", { locale, populate: { logo: true }, sort: ["sortOrder:asc", "name:asc"], pagination: { limit: 100 } })) || [];
  return (
    <>
      <PageHeader title={t.brands} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.brands, url: `/${locale}/brands` }]} />
      <div className="container-x py-12"><Grid cols={6}>{brands.map((b) => <BrandCard key={b.documentId} b={b} locale={locale} />)}</Grid></div>
    </>
  );
}
