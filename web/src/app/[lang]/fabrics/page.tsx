import type { Metadata } from "next";
import { cmsList, cms, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import type { Fabric, FabricBrand } from "@/lib/types";
import PageHeader, { FilterChips, Pagination } from "@/components/PageHeader";
import { FabricCard, Grid } from "@/components/Cards";

const PAGE_SIZE = 16;

export async function generateMetadata({ params }: PageProps<"/[lang]/fabrics">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const ar = locale === "ar";
  return buildMetadata({
    locale, path: "/fabrics",
    title: ar ? "أقمشة ثياب رجالية صيفية وشتوية | نسيج الجوت" : "Summer & Winter Thobe Fabrics | Naseej Al Jute",
    description: ar ? "تشكيلة أقمشة ثياب فاخرة من علامات عالمية — اختر قماشك وصمم ثوبك أونلاين." : "Premium thobe fabrics from international brands — pick your fabric and design your thobe online.",
  });
}

export default async function FabricsPage({ params, searchParams }: PageProps<"/[lang]/fabrics">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const sp = await searchParams;
  const season = ["summer", "winter"].includes(str(sp.season)) ? str(sp.season) : "";
  const brand = str(sp.brand).slice(0, 80);
  const page = Math.max(1, parseInt(str(sp.page)) || 1);
  const filters: Record<string, unknown> = {};
  if (season) filters.season = { $in: [season, "all_season"] };
  if (brand) filters.brand = { slug: { $eq: brand } };
  const [{ data, pageCount, total }, brands] = await Promise.all([
    cmsList<Fabric>("/fabrics", { locale, filters, sort: ["isFeatured:desc", "createdAt:desc"], populate: POP.fabricCard, pagination: { page, pageSize: PAGE_SIZE } }),
    cms<FabricBrand[]>("/fabric-brands", { locale, fields: ["name", "slug"], sort: ["sortOrder:asc", "name:asc"], pagination: { limit: 50 } }),
  ]);
  const base = `/${locale}/fabrics`;
  return (
    <>
      <PageHeader title={t.fabrics} subtitle={locale === "ar" ? "اختر القماش ثم اضغط «صمم ثوبك» لتفصيله على مقاسك." : "Pick a fabric, then press “Design your thobe” to have it tailored."}
        crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.fabrics, url: base }]} />
      <div className="container-x py-12">
        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <FilterChips base={base} param="season" current={season} options={[{ value: "", label: t.all }, { value: "summer", label: t.summer }, { value: "winter", label: t.winter }]} />
            <p className="text-sm text-muted">{total} {t.results}</p>
          </div>
          {brands && brands.length > 1 && <FilterChips base={base} param="brand" current={brand} options={[{ value: "", label: t.brands }, ...brands.map((b) => ({ value: b.slug, label: b.name }))]} />}
        </div>
        {data.length ? <Grid>{data.map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />)}</Grid> : <p className="py-20 text-center text-muted">{t.noResults}</p>}
        <Pagination page={page} pageCount={pageCount} href={(p) => `${base}?${new URLSearchParams({ ...(season && { season }), ...(brand && { brand }), page: String(p) })}`} />
      </div>
    </>
  );
}
