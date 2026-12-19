import type { Metadata } from "next";
import { cms, bySlugOrDefault, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import { mediaUrl } from "@/lib/media";
import type { CustomizerConfig, Fabric, TailorShop } from "@/lib/types";
import type { CartShop } from "@/components/CartProvider";
import Breadcrumbs from "@/components/Breadcrumbs";
import Designer, { type DesignerFabric } from "@/components/Designer";

export async function generateMetadata({ params }: PageProps<"/[lang]/design-your-thobe">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const ar = locale === "ar";
  return buildMetadata({
    locale, path: "/design-your-thobe",
    title: ar ? "صمم ثوبك أونلاين | نسيج الجوت" : "Design Your Thobe Online | Naseej Al Jute",
    description: ar ? "اختر القماش والياقة والصدر والجيب والكم وأضف سديري، ونفصّل ثوبك على مقاسك في المدينة المنورة." : "Choose fabric, collar, placket, pocket and sleeve, add a sederi — tailored to your measurements in Madinah.",
  });
}

export default async function DesignPage({ params, searchParams }: PageProps<"/[lang]/design-your-thobe">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const sp = await searchParams;
  const fabricSlug = str(sp.fabric).slice(0, 120);
  const styleSlug = str(sp.style).slice(0, 120);
  const shopSlug = str(sp.shop).slice(0, 120);
  const [config, fabrics, shopDoc] = await Promise.all([
    cms<CustomizerConfig>("/customizer/config", { locale, ...(fabricSlug && { fabric: fabricSlug }), ...(styleSlug && { style: styleSlug }) }, 60),
    cms<Fabric[]>("/fabrics", { locale, filters: { isCustomizable: { $eq: true }, isAvailable: { $eq: true } }, sort: ["isFeatured:desc", "createdAt:desc"], populate: POP.fabricCard, pagination: { limit: 100 } }, 60),
    shopSlug ? bySlugOrDefault<TailorShop>("/tailor-shops", shopSlug, locale) : Promise.resolve(null),
  ]);
  const shop: CartShop | null = shopDoc && shopDoc.acceptsOnlineOrders !== false
    ? { documentId: shopDoc.documentId, name: shopDoc.name, slug: shopDoc.slug, leadTimeDays: shopDoc.leadTimeDays ?? 7,
      tailoringPrice: Number(shopDoc.tailoringPrice ?? config?.pricing.tailoringFee ?? 0) }
    : null;
  const fabricList: DesignerFabric[] = (fabrics || []).map((f) => ({
    documentId: f.documentId, slug: f.slug, name: f.name, colorHex: f.colorHex || null, season: f.season, brand: f.brand?.name || null,
    pricePerMeter: Number(f.pricePerMeter), metersPerThobe: Number(f.metersPerThobe) || null, image: mediaUrl(f.swatch || f.images?.[0], "thumbnail"),
  }));

  return (
    <div className="container-x py-8">
      <Breadcrumbs items={[{ name: t.home, url: `/${locale}` }, { name: t.designThobe, url: `/${locale}/design-your-thobe` }]} />
      <h1 className="mt-4 text-3xl font-extrabold text-navy-900">{t.designThobe}</h1>
      {config ? (
        <Designer locale={locale} config={config} fabrics={fabricList} initialFabric={config.fabric?.documentId || fabricList[0]?.documentId || null} initialStyle={config.selectedStyle || config.styles[0]?.documentId || null} shop={shop} />
      ) : <p className="py-20 text-center text-muted">{t.error}</p>}
    </div>
  );
}
