import type { Metadata } from "next";
import { cms, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import type { Product, Fabric } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import { ProductCard, FabricCard, Grid } from "@/components/Cards";

export async function generateMetadata({ params }: PageProps<"/[lang]/search">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/search", title: getDict(locale).search, noindex: true });
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[lang]/search">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const q = str((await searchParams).q).trim().slice(0, 80);
  const [products, fabrics] = q
    ? await Promise.all([
      cms<Product[]>("/products", { locale, filters: { $or: [{ name: { $containsi: q } }, { shortDescription: { $containsi: q } }] }, populate: POP.productCard, pagination: { limit: 12 } }, 60),
      cms<Fabric[]>("/fabrics", { locale, filters: { $or: [{ name: { $containsi: q } }, { color: { $containsi: q } }, { code: { $containsi: q } }, { brand: { name: { $containsi: q } } }] }, populate: POP.fabricCard, pagination: { limit: 12 } }, 60),
    ])
    : [[], []];
  return (
    <>
      <PageHeader title={t.search} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.search, url: `/${locale}/search` }]}>
        <form action={`/${locale}/search`} className="mt-6 flex max-w-xl gap-2" role="search">
          <input name="q" defaultValue={q} placeholder={t.searchPlaceholder} className="input text-ink" aria-label={t.search} />
          <button className="btn-gold">{t.search}</button>
        </form>
      </PageHeader>
      <div className="container-x space-y-12 py-12">
        {q && !products?.length && !fabrics?.length && <p className="py-12 text-center text-muted">{t.noResults}</p>}
        {products?.length ? <section><h2 className="section-title mb-6">{t.thobes}</h2><Grid>{products.map((p) => <ProductCard key={p.documentId} p={p} locale={locale} />)}</Grid></section> : null}
        {fabrics?.length ? <section><h2 className="section-title mb-6">{t.fabrics}</h2><Grid>{fabrics.map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />)}</Grid></section> : null}
      </div>
    </>
  );
}
