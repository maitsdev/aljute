import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bySlug, cmsList, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import type { Category, Product, Fabric } from "@/lib/types";
import PageHeader, { Pagination } from "@/components/PageHeader";
import { ProductCard, FabricCard, Grid } from "@/components/Cards";

const get = (slug: string, locale: string) => bySlug<Category>("/product-categories", slug, locale as "ar", { image: true, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/category/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const c = await get(slug, locale);
  return c ? buildMetadata({ locale, path: `/category/${slug}`, seo: c.seo, title: c.name, description: c.description, image: c.image }) : {};
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/category/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const page = Math.max(1, parseInt(str((await searchParams).page)) || 1);
  const t = getDict(locale);
  const c = await get(slug, locale);
  if (!c) notFound();
  const isFabric = c.categoryType === "fabric";
  const filters = { categories: { documentId: { $eq: c.documentId } } };
  const list = isFabric
    ? await cmsList<Fabric>("/fabrics", { locale, filters, populate: POP.fabricCard, sort: ["isFeatured:desc"], pagination: { page, pageSize: 16 } })
    : await cmsList<Product>("/products", { locale, filters, populate: POP.productCard, sort: ["sortOrder:asc"], pagination: { page, pageSize: 16 } });
  const parent = isFabric ? { name: t.fabrics, url: `/${locale}/fabrics` } : { name: t.thobes, url: `/${locale}/thobes` };
  return (
    <>
      <PageHeader title={c.name} subtitle={c.description} crumbs={[{ name: t.home, url: `/${locale}` }, parent, { name: c.name, url: `/${locale}/category/${slug}` }]} />
      <div className="container-x py-12">
        {list.data.length ? (
          <Grid>{isFabric ? (list.data as Fabric[]).map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />) : (list.data as Product[]).map((p) => <ProductCard key={p.documentId} p={p} locale={locale} />)}</Grid>
        ) : <p className="py-20 text-center text-muted">{t.noResults}</p>}
        <Pagination page={page} pageCount={list.pageCount} href={(p) => `/${locale}/category/${slug}?page=${p}`} />
      </div>
    </>
  );
}
