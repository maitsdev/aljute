'use strict';

const { toHalalas, fromHalalas } = require('../../../utils/money');
const { getStoreSettings } = require('../../../utils/settings');
const { getCustomizationGroups } = require('../../../utils/customization');
const { findPublishedBySlug } = require('../../../utils/documents');
const { isLocale } = require('../../../utils/input');
const { media } = require('../../../utils/present');

/**
 * GET /api/customizer/config?fabric=<slug>&style=<product slug>&locale=ar
 * Returns the selected fabric, the available thobe styles, the designer steps
 * (collar, placket, pocket, sleeve, sederi, notes) and the base price breakdown.
 */
module.exports = () => ({
  async config(ctx) {
    const locale = isLocale(ctx.query.locale) ? ctx.query.locale : 'ar';
    const settings = await getStoreSettings();

    const fabric = ctx.query.fabric
      ? await findPublishedBySlug('api::fabric.fabric', String(ctx.query.fabric), locale, {
        images: true, swatch: true, brand: { fields: ['name', 'slug'], populate: { logo: true } },
      })
      : null;
    if (ctx.query.fabric && (!fabric || !fabric.isCustomizable || !fabric.isAvailable)) return ctx.notFound('Fabric not available for tailoring');

    const styles = await strapi.documents('api::product.product').findMany({
      locale, status: 'published', filters: { productType: 'tailored_thobe', isCustomizable: true },
      sort: ['sortOrder:asc', 'name:asc'], limit: 50, populate: { images: true },
    });
    const style = ctx.query.style ? styles.find((s) => s.slug === ctx.query.style) || null : null;

    const groups = await getCustomizationGroups(locale);
    const metersPerThobe = Number(fabric?.metersPerThobe) || Number(settings.defaultMetersPerThobe);
    const fabricCost = fabric ? Math.round(toHalalas(fabric.pricePerMeter) * metersPerThobe) : 0;
    const tailoringFee = toHalalas(style ? style.price : fabric?.tailoringPrice ?? settings.defaultTailoringPrice);
    const defaultsSurcharge = groups.reduce((sum, g) => sum + toHalalas((g.options || []).find((o) => o.isDefault)?.priceDelta), 0);

    ctx.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    ctx.body = {
      data: {
        locale,
        fabric: fabric && {
          documentId: fabric.documentId, name: fabric.name, slug: fabric.slug, code: fabric.code, color: fabric.color,
          colorHex: fabric.colorHex, season: fabric.season, composition: fabric.composition, pricePerMeter: Number(fabric.pricePerMeter),
          images: media(fabric.images), swatch: media(fabric.swatch),
          brand: fabric.brand && { documentId: fabric.brand.documentId, name: fabric.brand.name, slug: fabric.brand.slug, logo: media(fabric.brand.logo) },
        },
        styles: styles.map((s) => ({
          documentId: s.documentId, name: s.name, slug: s.slug, thobeStyle: s.thobeStyle, season: s.season,
          tailoringFee: Number(s.price), image: media(s.images?.[0]),
        })),
        selectedStyle: style?.documentId || null,
        steps: groups.map((g) => ({
          key: g.key, title: g.title, description: g.description, stepOrder: g.stepOrder, selectionType: g.selectionType,
          required: g.required, icon: media(g.icon),
          options: (g.options || []).map((o) => ({
            code: o.code, label: o.label, description: o.description, image: media(o.image), priceDelta: Number(o.priceDelta || 0), isDefault: o.isDefault,
          })),
        })),
        pricing: {
          currency: settings.currency,
          pricesIncludeVat: settings.pricesIncludeVat,
          metersPerThobe,
          fabricCost: fromHalalas(fabricCost),
          tailoringFee: fromHalalas(tailoringFee),
          startingPrice: fromHalalas(fabricCost + tailoringFee + defaultsSurcharge),
        },
      },
    };
  },
});
