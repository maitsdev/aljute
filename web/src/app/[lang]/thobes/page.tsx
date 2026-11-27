import type { Metadata } from "next";
import { cmsList, cms, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import type { Product, Category } from "@/lib/types";
import PageHeader, { FilterChips, Pagination } from "@/components/PageHeader";
import { ProductCard, Grid, CategoryCard } from "@/components/Cards";

const PAGE_SIZE = 12;
const STYLES = ["saudi", "kuwaiti", "qatari", "emirati"];

export async function generateMetadata({ params }: PageProps<"/[lang]/thobes">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const ar = locale === "ar";
  return buildMetadata({
    locale, path: "/thobes",
    title: ar ? "تفصيل الثياب الرجالية في المدينة المنورة | نسيج الجوت" : "Bespoke Men's Thobes in Madinah | Naseej Al Jute",
    description: ar ? "فصّل ثوبك السعودي أو الكويتي أو القطري أو الإماراتي على مقاسك بأقمشة صيفية وشتوية فاخرة." : "Tailor your Saudi, Kuwaiti, Qatari or Emirati thobe to your measurements in premium summer and winter fabrics.",
  });
}

export default async function ThobesPage({ params, searchParams }: PageProps<"/[lang]/thobes">) {
  const locale = await localeFrom(params);
  const t = getDict(locale) as Record<string, string>;
  const sp = await searchParams;
  const style = STYLES.includes(str(sp.style)) ? str(sp.style) : "";
  const season = ["summer", "winter"].includes(str(sp.season)) ? str(sp.season) : "";
  const page = Math.max(1, parseInt(str(sp.page)) || 1);
  const filters: Record<string, unknown> = { productType: { $in: ["tailored_thobe", "ready_made_thobe"] } };
  if (style) filters.thobeStyle = { $eq: style };
  if (season) filters.season = { $in: [season, "all_season"] };
  const [{ data, pageCount, total }, cats] = await Promise.all([
    cmsList<Product>("/products", { locale, filters, sort: ["sortOrder:asc", "createdAt:desc"], populate: POP.productCard, pagination: { page, pageSize: PAGE_SIZE } }),
    cms<Category[]>("/product-categories", { locale, filters: { categoryType: { $eq: "thobe" } }, sort: ["sortOrder:asc"], populate: { image: true } }),
  ]);
  const base = `/${locale}/thobes`;
  return (
    <>
      <PageHeader title={t.thobes} subtitle={locale === "ar" ? "اختر طراز ثوبك ثم القماش — ونحن نفصّله على مقاسك." : "Choose your style, then your fabric — we tailor it to your measurements."}
        crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.thobes, url: base }]} />
      <div className="container-x py-12">
        {cats?.length ? <div className="mb-12 grid grid-cols-3 gap-3 md:grid-cols-6">{cats.map((c) => <CategoryCard key={c.documentId} c={c} locale={locale} />)}</div> : null}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <FilterChips base={base} param="style" current={style} options={[{ value: "", label: t.all }, ...STYLES.map((s) => ({ value: s, label: t[s] }))]} />
          <p className="text-sm text-muted">{total} {t.results}</p>
        </div>
        {data.length ? <Grid>{data.map((p) => <ProductCard key={p.documentId} p={p} locale={locale} />)}</Grid> : <p className="py-20 text-center text-muted">{t.noResults}</p>}
        <Pagination page={page} pageCount={pageCount} href={(p) => `${base}?${new URLSearchParams({ ...(style && { style }), ...(season && { season }), page: String(p) })}`} />
      </div>
    </>
  );
}
