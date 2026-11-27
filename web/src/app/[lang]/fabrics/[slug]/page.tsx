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
import type { Fabric } from "@/lib/types";
import Breadcrumbs from "@/components/Breadcrumbs";
import CmsImage from "@/components/CmsImage";
import JsonLd from "@/components/JsonLd";
import ThobeArt from "@/components/ThobeArt";
import { BuyFabric } from "@/components/AddToCart";
import { FabricCard, Grid, SectionHeading } from "@/components/Cards";

const get = (slug: string, locale: string) =>
  bySlug<Fabric>("/fabrics", slug, locale as "ar", { images: true, swatch: true, brand: { populate: { logo: true } }, categories: true, seo: POP.seo, localizations: { fields: ["locale"] } });

export async function generateMetadata({ params }: PageProps<"/[lang]/fabrics/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const f = await get(slug, locale);
  if (!f) return {};
  return buildMetadata({ locale, path: `/fabrics/${slug}`, seo: f.seo, title: f.name, description: f.description, image: f.images?.[0] || f.swatch });
}

export default async function FabricPage({ params }: PageProps<"/[lang]/fabrics/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale) as Record<string, string>;
  const f = await get(slug, locale);
  if (!f) notFound();
  const more = f.brand ? await cms<Fabric[]>("/fabrics", { locale, filters: { brand: { documentId: { $eq: f.brand.documentId } }, documentId: { $ne: f.documentId } }, populate: POP.fabricCard, pagination: { limit: 4 } }) : null;
  const specs = [
    [t.brand_, f.brand?.name], [t.code, f.code], [t.season, t[f.season]], [t.color, f.color], [t.composition, f.composition],
    [t.weight, f.weightGsm ? `${f.weightGsm} g/m²` : null], [t.origin, f.originCountry],
  ].filter(([, v]) => v) as [string, string][];
  const gallery = [...(f.images || []), ...(f.swatch ? [f.swatch] : [])];

  return (
    <div className="container-x py-10">
      <JsonLd data={productJsonLd({ name: f.name, description: f.description, images: gallery.map((m) => mediaUrl(m)), url: paths.fabric(locale, f.slug), price: f.pricePerMeter, sku: f.code, brand: f.brand?.name, available: f.isAvailable, category: t.fabrics })} />
      <Breadcrumbs items={[{ name: t.home, url: `/${locale}` }, { name: t.fabrics, url: `/${locale}/fabrics` }, { name: f.name, url: paths.fabric(locale, f.slug) }]} />
      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="grid gap-3">
          <div className="relative aspect-square overflow-hidden rounded-2xl" style={{ backgroundColor: f.colorHex || "#F3ECDF" }}>
            {gallery[0] ? <CmsImage media={gallery[0]} alt={f.name} priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
              : <ThobeArt color={f.colorHex} className="absolute inset-0 m-auto h-[85%]" title={f.name} />}
          </div>
          {gallery.length > 1 && <div className="grid grid-cols-4 gap-3">{gallery.slice(1, 5).map((m) => <div key={m.id} className="relative aspect-square overflow-hidden rounded-lg"><CmsImage media={m} sizes="25vw" className="object-cover" /></div>)}</div>}
        </div>
        <div>
          {f.brand && <Link href={paths.brand(locale, f.brand.slug)} className="eyebrow">{f.brand.name}</Link>}
          <h1 className="mt-2 text-3xl font-extrabold text-navy-900 sm:text-4xl">{f.name}</h1>
          <p className="mt-4 text-2xl font-extrabold text-gold-700">{formatPrice(f.pricePerMeter, locale)} <span className="text-base font-medium text-muted">/ {t.perMeter}</span></p>
          <p className="text-xs text-muted">{t.vatIncl}</p>
          <p className={`mt-3 text-sm font-bold ${f.isAvailable ? "text-success" : "text-danger"}`}>{f.isAvailable ? t.available : t.unavailable}</p>
          {f.description && <p className="mt-6 leading-8 text-ink/80">{f.description}</p>}

          {f.isAvailable && f.isCustomizable && (
            <div className="mt-8 rounded-2xl bg-pattern p-6 text-ivory">
              <p className="text-lg font-extrabold">{t.designThobe}</p>
              <p className="mt-1 text-sm text-ivory/70">{locale === "ar" ? "اختر الياقة والصدر والجيب والكم وأضف سديري — بهذا القماش." : "Choose collar, placket, pocket and sleeve, add a sederi — in this fabric."}</p>
              <Link href={paths.designer(locale, f.slug)} className="btn-gold mt-5 w-full">{t.designThobe}</Link>
            </div>
          )}
          {f.isAvailable && f.sellByMeter && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-bold text-navy-900">{t.buyFabric}</p>
              <BuyFabric fabric={f.documentId} title={f.name} pricePerMeter={Number(f.pricePerMeter)} colorHex={f.colorHex} image={mediaUrl(gallery[0], "thumbnail")} locale={locale}
                labels={{ addToCart: t.addToCart, added: t.added, quantity: t.quantity, meters: t.meters, cart: t.cart, checkout: t.checkout }} />
            </div>
          )}
          <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-white">
            {specs.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-5 py-3 text-sm"><dt className="text-muted">{k}</dt><dd className="font-bold text-navy-900">{v}</dd></div>)}
          </dl>
          {f.careInstructions && <p className="mt-6 text-sm text-muted">{f.careInstructions}</p>}
        </div>
      </div>
      {more?.length ? <section className="mt-20"><SectionHeading title={t.related} /><Grid>{more.map((x) => <FabricCard key={x.documentId} f={x} locale={locale} />)}</Grid></section> : null}
    </div>
  );
}
