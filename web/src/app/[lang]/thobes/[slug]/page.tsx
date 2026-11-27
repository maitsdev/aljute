import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bySlug, cms, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata, productJsonLd } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import { paths } from "@/lib/site";
import { mediaUrl } from "@/lib/media";
import { formatPrice } from "@/lib/format";
import type { Product, Fabric } from "@/lib/types";
import Breadcrumbs from "@/components/Breadcrumbs";
import CmsImage from "@/components/CmsImage";
import JsonLd from "@/components/JsonLd";
import ThobeArt from "@/components/ThobeArt";
import Blocks from "@/components/Blocks";
import { AddProduct } from "@/components/AddToCart";
import { FabricCard, Grid, SectionHeading } from "@/components/Cards";

const get = (slug: string, locale: string) =>
  bySlug<Product>("/products", slug, locale as "ar", { images: true, sizes: true, specifications: true, categories: true, defaultFabric: { fields: ["colorHex", "name", "slug"] }, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/thobes/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const p = await get(slug, locale);
  if (!p) return {};
  return buildMetadata({ locale, path: `/thobes/${slug}`, seo: p.seo, title: p.name, description: p.shortDescription, image: p.images?.[0] });
}

export default async function ProductPage({ params }: PageProps<"/[lang]/thobes/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale) as Record<string, string>;
  const p = await get(slug, locale);
  if (!p) notFound();
  const tailored = p.productType === "tailored_thobe";
  const fabrics = tailored ? await cms<Fabric[]>("/fabrics", { locale, filters: { isCustomizable: { $eq: true }, isAvailable: { $eq: true } }, sort: ["isFeatured:desc"], populate: POP.fabricCard, pagination: { limit: 8 } }) : null;
  const img = p.images?.[0];

  return (
    <div className="container-x py-10">
      <JsonLd data={productJsonLd({ name: p.name, description: p.shortDescription, images: (p.images || []).map((m) => mediaUrl(m)), url: paths.product(locale, p.slug), price: p.price, sku: p.sku, category: t.thobes })} />
      <Breadcrumbs items={[{ name: t.home, url: `/${locale}` }, { name: t.thobes, url: `/${locale}/thobes` }, { name: p.name, url: paths.product(locale, p.slug) }]} />
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
          {img ? <CmsImage media={img} alt={p.name} priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" /> : <ThobeArt color={p.defaultFabric?.colorHex} className="absolute inset-0 m-auto h-[88%]" title={p.name} />}
        </div>
        <div>
          {p.badge && <span className="chip mb-3 border-gold-500 text-gold-700">{p.badge}</span>}
          <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">{p.name}</h1>
          <p className="mt-4 text-2xl font-extrabold text-gold-700">{tailored && <span className="me-2 text-sm font-medium text-muted">{t.tailoringFee}</span>}{formatPrice(p.price, locale)}</p>
          <p className="text-xs text-muted">{t.vatIncl}{tailored ? (locale === "ar" ? " · + سعر القماش" : " · + fabric") : ""}</p>
          {p.shortDescription && <p className="mt-6 leading-8 text-ink/80">{p.shortDescription}</p>}
          {p.leadTimeDays ? <p className="mt-4 text-sm text-muted">{t.leadTime}: <b className="text-navy-900">{p.leadTimeDays} {t.days}</b></p> : null}

          <div className="mt-8">
            {tailored ? (
              <Link href={paths.designer(locale, p.defaultFabric?.slug, p.slug)} className="btn-gold w-full sm:w-auto">{t.designThobe}</Link>
            ) : (
              <AddProduct product={p.documentId} title={p.name} price={Number(p.price)} image={mediaUrl(img, "thumbnail")} sizes={p.sizes} locale={locale}
                labels={{ addToCart: t.addToCart, added: t.added, quantity: t.quantity, size: t.size, cart: t.cart, checkout: t.checkout }} />
            )}
          </div>
          {p.specifications?.length ? (
            <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-white">
              {p.specifications.map((s) => <div key={s.label} className="flex justify-between px-5 py-3 text-sm"><dt className="text-muted">{s.label}</dt><dd className="font-bold text-navy-900">{s.value}</dd></div>)}
            </dl>
          ) : null}
          <div className="mt-8"><Blocks blocks={p.description} /></div>
        </div>
      </div>
      {fabrics?.length ? (
        <section className="mt-20">
          <SectionHeading title={t.chooseFabric} subtitle={locale === "ar" ? "اختر القماش لتبدأ تصميم ثوبك." : "Pick a fabric to start designing your thobe."} />
          <Grid>{fabrics.map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />)}</Grid>
        </section>
      ) : null}
    </div>
  );
}
