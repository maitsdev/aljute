'use strict';

const crypto = require('crypto');
const { toHalalas, fromHalalas } = require('../../../utils/money');
const { getStoreSettings } = require('../../../utils/settings');
const { getCustomizationGroups, resolveCustomization } = require('../../../utils/customization');
const { findPublished } = require('../../../utils/documents');
const { errors } = require('@strapi/utils');
const { assert, isNonEmptyString, optionalString, isPhone, isLocale, ValidationError } = require('../../../utils/input');
const moyasar = require('../../../utils/moyasar');

const ORDER_UID = 'api::order.order';
const marketplace = () => strapi.service('api::marketplace.marketplace');
const MAX_ITEMS = 30;
const MEASUREMENT_FIELDS = [
  'unit', 'height', 'weight', 'thobeLength', 'shoulderWidth', 'chest', 'waist', 'hips', 'sleeveLength', 'armhole',
  'bicep', 'cuff', 'neck', 'frontLength', 'backLength', 'hemWidth', 'fitPreference', 'notes',
];

const vatFor = (amount, settings) => {
  const rate = Number(settings.vatRate) || 0;
  return settings.pricesIncludeVat ? Math.round((amount * rate) / (100 + rate)) : Math.round((amount * rate) / 100);
};

module.exports = ({ strapi }) => ({
  /**
   * Price a cart server-side. Never trusts client prices.
   * item shapes:
   *   { type: 'product', product: documentId, quantity, size? }
   *   { type: 'fabric', fabric: documentId, meters, quantity }            (fabric sold by the metre)
   *   { type: 'custom_thobe', fabric: documentId, product?: documentId, options: { collar: 'classic-royal', ... }, quantity, notes? }
   * body.tailorShop (documentId, optional): marketplace order made by that shop. Its tailoring price replaces the
   * house price for custom thobes, and the order is routed to the shop's dashboard.
   */
  async quote(body = {}) {
    const settings = await getStoreSettings();
    const locale = isLocale(body.locale) ? body.locale : 'ar';
    const { items } = body;
    let shop = null;
    if (body.tailorShop !== undefined && body.tailorShop !== null && body.tailorShop !== '') {
      shop = await marketplace().orderableShop(body.tailorShop);
      assert(shop, 'This tailor shop is not taking online orders');
    }
    assert(Array.isArray(items) && items.length > 0 && items.length <= MAX_ITEMS, `items must contain 1-${MAX_ITEMS} entries`);

    let groups;
    const lines = [];
    for (const [index, item] of items.entries()) {
      assert(item && typeof item === 'object', `items[${index}] is invalid`);
      const quantity = item.quantity ?? 1;
      assert(Number.isInteger(quantity) && quantity >= 1 && quantity <= settings.maxItemQuantity,
        `items[${index}].quantity must be 1-${settings.maxItemQuantity}`);
      assert(optionalString(item.notes, 500), `items[${index}].notes is too long`);

      if (item.type === 'product') {
        const product = await findPublished('api::product.product', item.product, locale, { sizes: true });
        assert(product, `items[${index}]: product not found`);
        assert(product.productType !== 'tailored_thobe',
          `items[${index}]: "${product.name}" is made to measure — add it as a custom_thobe with a fabric`);
        let unit = toHalalas(product.price);
        let size = null;
        if (product.sizes?.length) {
          const entry = product.sizes.find((s) => s.size === item.size);
          assert(entry, `items[${index}]: choose a valid size`);
          if (product.trackInventory) assert(entry.stock >= quantity, `items[${index}]: size ${entry.size} is out of stock`);
          unit += toHalalas(entry.priceDelta);
          size = entry.size;
        } else if (product.trackInventory) {
          assert(product.stockQuantity >= quantity, `items[${index}]: "${product.name}" is out of stock`);
        }
        lines.push({
          itemType: 'product', title: product.name, sku: product.sku || null, product: product.documentId,
          size, quantity, unit, fabricUnit: 0, customization: null, notes: item.notes || null,
        });
        continue;
      }

      if (item.type === 'fabric' || item.type === 'custom_thobe') {
        const fabric = await findPublished('api::fabric.fabric', item.fabric, locale, { brand: true });
        assert(fabric, `items[${index}]: fabric not found`);
        assert(fabric.isAvailable, `items[${index}]: "${fabric.name}" is currently unavailable`);
        const perMeter = toHalalas(fabric.pricePerMeter);
        // Relations live on the default-locale version; resolve the brand there so sales are always attributed.
        const brand = fabric.brand?.documentId
          || (fabric.locale !== 'ar' ? (await findPublished('api::fabric.fabric', fabric.documentId, 'ar', { brand: true }))?.brand?.documentId : null)
          || null;

        if (item.type === 'fabric') {
          assert(fabric.sellByMeter, `items[${index}]: "${fabric.name}" is only sold as a tailored thobe`);
          const meters = Number(item.meters);
          assert(Number.isFinite(meters) && meters >= 0.5 && meters <= 100 && Math.round(meters * 10) === meters * 10,
            `items[${index}].meters must be between 0.5 and 100 (0.1 steps)`);
          const unit = Math.round(perMeter * meters);
          lines.push({
            itemType: 'fabric', title: fabric.name, sku: fabric.code || null, fabric: fabric.documentId, fabricBrand: brand,
            meters, quantity, unit, fabricUnit: unit, customization: null, notes: item.notes || null,
          });
          continue;
        }

        // custom_thobe = tailoring fee (style product > fabric override > store default) + fabric + option surcharges
        assert(fabric.isCustomizable, `items[${index}]: "${fabric.name}" cannot be used for tailoring`);
        let style = null;
        if (item.product) {
          style = await findPublished('api::product.product', item.product, locale);
          assert(style && style.productType === 'tailored_thobe' && style.isCustomizable, `items[${index}]: invalid thobe style`);
        }
        groups = groups || (await getCustomizationGroups(locale));
        const { choices, surcharge } = resolveCustomization(groups, item.options || {});
        const metersPerThobe = Number(fabric.metersPerThobe) || Number(settings.defaultMetersPerThobe);
        const fabricUnit = Math.round(perMeter * metersPerThobe);
        const housePrice = style ? style.price : fabric.tailoringPrice ?? settings.defaultTailoringPrice;
        const tailoring = toHalalas(shop && shop.tailoringPrice !== null && shop.tailoringPrice !== undefined ? shop.tailoringPrice : housePrice);
        const unit = tailoring + fabricUnit + surcharge;
        lines.push({
          itemType: 'custom_thobe',
          title: style ? `${style.name} — ${fabric.name}` : fabric.name,
          sku: fabric.code || null,
          product: style?.documentId || null,
          fabric: fabric.documentId,
          fabricBrand: brand,
          meters: metersPerThobe,
          quantity,
          unit,
          fabricUnit,
          customization: { style: style ? { documentId: style.documentId, name: style.name, thobeStyle: style.thobeStyle } : null,
            tailoringFee: tailoring / 100, fabricCost: fabricUnit / 100, choices },
          notes: item.notes || null,
        });
        continue;
      }

      throw new ValidationError(`items[${index}].type must be product, fabric or custom_thobe`);
    }

    const subtotal = lines.reduce((sum, l) => sum + l.unit * l.quantity, 0);
    const deliveryMethod = body.deliveryMethod === 'pickup' ? 'pickup' : 'delivery';
    assert(deliveryMethod !== 'delivery' || settings.deliveryEnabled, 'Delivery is currently unavailable');
    assert(deliveryMethod !== 'pickup' || settings.pickupEnabled, 'Store pickup is currently unavailable');
    const freeFrom = toHalalas(settings.freeShippingThreshold);
    const shipping = deliveryMethod === 'pickup' || (freeFrom > 0 && subtotal >= freeFrom) ? 0 : toHalalas(settings.shippingFlatFee);
    const taxable = subtotal + shipping;
    const vat = vatFor(taxable, settings);
    const total = settings.pricesIncludeVat ? taxable : taxable + vat;

    const tailoringTotal = lines.filter((l) => l.itemType === 'custom_thobe')
      .reduce((sum, l) => sum + (l.unit - l.fabricUnit) * l.quantity, 0);

    return {
      locale,
      shop,
      tailoringTotal,
      currency: settings.currency,
      deliveryMethod,
      lines,
      requiresMeasurements: lines.some((l) => l.itemType === 'custom_thobe'),
      totals: { subtotal, shipping, vat, total },
      settings,
    };
  },

  /** Public representation of a quote (amounts in SAR). */
  presentQuote(q) {
    return {
      currency: q.currency,
      deliveryMethod: q.deliveryMethod,
      requiresMeasurements: q.requiresMeasurements,
      pricesIncludeVat: q.settings.pricesIncludeVat,
      vatRate: Number(q.settings.vatRate),
      tailorShop: q.shop ? { documentId: q.shop.documentId, name: q.shop.name, slug: q.shop.slug, leadTimeDays: q.shop.leadTimeDays ?? 7 } : null,
      items: q.lines.map((l) => ({
        itemType: l.itemType, title: l.title, product: l.product || null, fabric: l.fabric || null, size: l.size || null,
        meters: l.meters ?? null, quantity: l.quantity, unitPrice: fromHalalas(l.unit), lineTotal: fromHalalas(l.unit * l.quantity),
        customization: l.customization,
      })),
      subtotal: fromHalalas(q.totals.subtotal),
      shippingFee: fromHalalas(q.totals.shipping),
      vatAmount: fromHalalas(q.totals.vat),
      total: fromHalalas(q.totals.total),
    };
  },

  async generateOrderNumber(prefix) {
    const d = new Date();
    const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    for (let i = 0; i < 5; i += 1) {
      const candidate = `${prefix}-${ymd}-${crypto.randomInt(0, 36 ** 5).toString(36).toUpperCase().padStart(5, '0')}`;
      const exists = await strapi.db.query(ORDER_UID).count({ where: { orderNumber: candidate } });
      if (!exists) return candidate;
    }
    throw new Error('Could not allocate an order number');
  },

  validateAddress(address) {
    assert(address && typeof address === 'object', 'shippingAddress is required for delivery');
    assert(isNonEmptyString(address.fullName, 120), 'shippingAddress.fullName is required');
    assert(isPhone(address.phone), 'shippingAddress.phone is invalid');
    assert(isNonEmptyString(address.city, 80), 'shippingAddress.city is required');
    const out = { fullName: address.fullName.trim(), phone: address.phone.trim(), city: address.city.trim() };
    for (const key of ['district', 'street', 'buildingNumber', 'postalCode', 'nationalAddressCode']) {
      assert(optionalString(address[key], 120), `shippingAddress.${key} is too long`);
      if (address[key]) out[key] = String(address[key]).trim();
    }
    assert(optionalString(address.notes, 500), 'shippingAddress.notes is too long');
    if (address.notes) out.notes = address.notes;
    return out;
  },

  async checkout(user, body = {}) {
    const q = await this.quote(body);
    const { settings } = q;

    // --- measurements (only for made-to-measure thobes)
    let measurementMethod = 'not_required';
    let measurementProfile = null;
    let measurementSnapshot = null;
    if (q.requiresMeasurements) {
      measurementMethod = body.measurementMethod;
      assert(['profile', 'in_store'].includes(measurementMethod), 'measurementMethod must be "profile" or "in_store" for tailored thobes');
      if (measurementMethod === 'profile') {
        assert(typeof body.measurementProfile === 'string', 'measurementProfile (documentId) is required');
        const profile = await strapi.documents('api::measurement-profile.measurement-profile').findFirst({
          filters: { documentId: body.measurementProfile, owner: { id: user.id } },
        });
        assert(profile, 'Measurement profile not found');
        measurementProfile = profile.documentId;
        measurementSnapshot = Object.fromEntries(MEASUREMENT_FIELDS.map((k) => [k, profile[k] ?? null]));
        measurementSnapshot.label = profile.label;
      }
    }

    // --- delivery
    const shippingAddress = q.deliveryMethod === 'delivery' ? this.validateAddress(body.shippingAddress) : null;

    // --- payment
    const paymentMethod = body.paymentMethod || 'moyasar';
    assert(['moyasar', 'cash_on_delivery'].includes(paymentMethod), 'paymentMethod must be moyasar or cash_on_delivery');
    assert(paymentMethod !== 'cash_on_delivery' || settings.allowCashOnDelivery, 'Cash on delivery is not available');
    if (paymentMethod === 'moyasar') {
      assert(settings.onlinePaymentEnabled, 'Online payment is currently unavailable');
      if (!moyasar.isConfigured()) throw new errors.ApplicationError('Online payment is not configured yet');
    }
    assert(optionalString(body.customerNotes, 1000), 'customerNotes is too long');

    // Marketplace split: commission on tailoring and option surcharges; the fabric part is settled with the fabric brand.
    const split = q.shop ? await marketplace().split(q.shop, q.tailoringTotal) : null;
    const orderNumber = await this.generateOrderNumber(settings.orderNumberPrefix);
    const order = await strapi.documents(ORDER_UID).create({
      data: {
        orderNumber,
        customer: user.documentId,
        customerName: user.fullName || shippingAddress?.fullName || user.username,
        customerEmail: user.email,
        customerPhone: user.phone || shippingAddress?.phone || null,
        ...(q.shop ? {
          tailorShop: q.shop.documentId,
          productionStage: 'awaiting_payment',
          stageHistory: [{ stage: 'awaiting_payment', at: new Date().toISOString(), by: 'customer' }],
          escrowStatus: 'none',
          platformFee: fromHalalas(split.platformFee),
          shopPayout: fromHalalas(split.shopPayout),
        } : {}),
        orderStatus: paymentMethod === 'cash_on_delivery' ? 'confirmed' : 'pending_payment',
        paymentStatus: 'unpaid',
        paymentMethod,
        currency: q.currency,
        items: q.lines.map((l) => ({
          itemType: l.itemType, title: l.title.slice(0, 255), sku: l.sku, product: l.product || null, fabric: l.fabric || null,
          fabricBrand: l.fabricBrand || null, size: l.size || null, meters: l.meters ?? null, quantity: l.quantity,
          unitPrice: fromHalalas(l.unit), fabricAmount: fromHalalas(l.fabricUnit * l.quantity),
          lineTotal: fromHalalas(l.unit * l.quantity), customization: l.customization, notes: l.notes,
        })),
        subtotal: fromHalalas(q.totals.subtotal),
        shippingFee: fromHalalas(q.totals.shipping),
        discount: 0,
        vatAmount: fromHalalas(q.totals.vat),
        total: fromHalalas(q.totals.total),
        deliveryMethod: q.deliveryMethod,
        shippingAddress,
        measurementMethod,
        measurementProfile,
        measurementSnapshot,
        customerNotes: body.customerNotes || null,
        locale: q.locale,
      },
    });

    if (paymentMethod === 'cash_on_delivery') {
      await this.applyStock(order.documentId);
      await marketplace().onOrderConfirmed(order.documentId);
      return { order: await this.getOrderForCustomer(user, orderNumber), paymentUrl: null };
    }

    const frontend = (process.env.FRONTEND_URL || '').replace(/\/$/, '');
    const publicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
    try {
      const invoice = await moyasar.createInvoice({
        amount: q.totals.total,
        currency: q.currency,
        description: `${q.shop ? `${q.shop.name} — ` : ''}order ${orderNumber}`,
        callbackUrl: publicUrl ? `${publicUrl}/api/payments/moyasar/webhook` : undefined,
        successUrl: `${frontend}/${q.locale}/checkout/success?order=${orderNumber}`,
        backUrl: `${frontend}/${q.locale}/checkout/cancelled?order=${orderNumber}`,
        metadata: { order_number: orderNumber },
      });
      await strapi.documents(ORDER_UID).update({
        documentId: order.documentId,
        data: { providerInvoiceId: invoice.id, paymentUrl: invoice.url, paymentStatus: 'pending' },
      });
      return { order: await this.getOrderForCustomer(user, orderNumber), paymentUrl: invoice.url };
    } catch (err) {
      strapi.log.error(`[checkout] Moyasar invoice failed for ${orderNumber}: ${err.message}`);
      await strapi.documents(ORDER_UID).update({ documentId: order.documentId, data: { paymentStatus: 'failed' } });
      throw new errors.ApplicationError('Payment gateway is unavailable, please try again');
    }
  },

  /**
   * Re-checks the order's Moyasar invoice and updates the order. Idempotent and safe to call
   * from the webhook, the customer "verify" endpoint or a cron.
   */
  async reconcile(order) {
    if (!order || order.paymentMethod !== 'moyasar' || !order.providerInvoiceId) return order;
    if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') return order;

    const invoice = await moyasar.fetchInvoice(order.providerInvoiceId);
    const amountOk = Number(invoice.amount) === toHalalas(order.total)
      && String(invoice.currency || '').toUpperCase() === String(order.currency || 'SAR').toUpperCase();

    if (invoice.status === 'paid' && amountOk) {
      const payment = (invoice.payments || []).find((p) => p.status === 'paid');
      // Atomic transition so stock is only applied once even with concurrent webhooks.
      const { count } = await strapi.db.query(ORDER_UID).updateMany({
        where: { id: order.id, paymentStatus: { $ne: 'paid' } },
        data: { paymentStatus: 'paid', orderStatus: 'confirmed', paidAt: new Date(), paymentReference: payment?.id || invoice.id },
      });
      if (count > 0) {
        await this.applyStock(order.documentId);
        await marketplace().onOrderConfirmed(order.documentId);
      }
    } else if (invoice.status === 'paid' && !amountOk) {
      strapi.log.error(`[payments] Amount mismatch on ${order.orderNumber}: invoice ${invoice.amount} ${invoice.currency}`);
    } else if (['failed', 'expired', 'canceled', 'cancelled'].includes(invoice.status)) {
      await strapi.db.query(ORDER_UID).updateMany({
        where: { id: order.id, paymentStatus: { $ne: 'paid' } },
        data: { paymentStatus: 'failed' },
      });
    }
    return strapi.documents(ORDER_UID).findOne({ documentId: order.documentId });
  },

  /** Decrement inventory for an order (published and draft rows share the same documentId). */
  async applyStock(orderDocumentId) {
    const order = await strapi.documents(ORDER_UID).findOne({
      documentId: orderDocumentId,
      populate: { items: { populate: { product: true, fabric: true } } },
    });
    for (const item of order?.items || []) {
      if (item.fabric && item.meters) {
        const rows = await strapi.db.query('api::fabric.fabric').findMany({ where: { documentId: item.fabric.documentId } });
        for (const row of rows) {
          const left = Math.max(0, Number(row.stockMeters || 0) - Number(item.meters) * item.quantity);
          await strapi.db.query('api::fabric.fabric').update({ where: { id: row.id }, data: { stockMeters: left } });
        }
      }
      if (item.itemType === 'product' && item.product) {
        const rows = await strapi.db.query('api::product.product').findMany({
          where: { documentId: item.product.documentId }, populate: { sizes: true },
        });
        for (const row of rows) {
          if (!row.trackInventory) continue;
          const data = { stockQuantity: Math.max(0, (row.stockQuantity || 0) - item.quantity) };
          if (item.size && row.sizes?.length) {
            data.sizes = row.sizes.map(({ id, size, stock, priceDelta }) => ({
              id, size, priceDelta, stock: size === item.size ? Math.max(0, (stock || 0) - item.quantity) : stock,
            }));
          }
          await strapi.db.query('api::product.product').update({ where: { id: row.id }, data });
        }
      }
    }
  },

  async getOrderForCustomer(user, orderNumber) {
    const order = await strapi.documents(ORDER_UID).findFirst({
      filters: { orderNumber, customer: { id: user.id } },
      populate: { items: true, shippingAddress: true, tailorShop: true },
    });
    if (!order) return null;
    const reviewed = order.tailorShop
      ? await strapi.db.query('api::review.review').count({ where: { order: { documentId: order.documentId } } })
      : 0;
    return { ...this.toDTO(order), reviewed: reviewed > 0 };
  },

  /** Strip private / internal fields before returning an order to its customer. */
  toDTO(order) {
    return {
      documentId: order.documentId,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      paymentUrl: order.paymentStatus === 'paid' ? null : order.paymentUrl,
      paidAt: order.paidAt,
      currency: order.currency,
      items: (order.items || []).map((i) => ({
        itemType: i.itemType, title: i.title, size: i.size, meters: i.meters, quantity: i.quantity,
        unitPrice: Number(i.unitPrice), lineTotal: Number(i.lineTotal), customization: i.customization, notes: i.notes,
      })),
      subtotal: Number(order.subtotal),
      shippingFee: Number(order.shippingFee),
      discount: Number(order.discount),
      vatAmount: Number(order.vatAmount),
      total: Number(order.total),
      deliveryMethod: order.deliveryMethod,
      shippingAddress: order.shippingAddress || null,
      measurementMethod: order.measurementMethod,
      measurementSnapshot: order.measurementSnapshot,
      customerNotes: order.customerNotes,
      ...this.marketplaceDTO(order),
    };
  },

  /** Marketplace fields shared by the customer and shop views. */
  marketplaceDTO(order) {
    if (!order.tailorShop && !order.productionStage) return { tailorShop: null };
    return {
      tailorShop: order.tailorShop ? { documentId: order.tailorShop.documentId, name: order.tailorShop.name, slug: order.tailorShop.slug,
        phone: order.tailorShop.phone || null, whatsapp: order.tailorShop.whatsapp || null } : null,
      productionStage: order.productionStage,
      stageHistory: Array.isArray(order.stageHistory) ? order.stageHistory : [],
      escrowStatus: order.escrowStatus,
      deliveredAt: order.deliveredAt,
      customerConfirmedAt: order.customerConfirmedAt,
      amendmentStatus: order.amendmentStatus,
      amendmentNotes: order.amendmentNotes,
    };
  },
});
