'use strict';

const DEFAULTS = {
  currency: 'SAR',
  vatRate: 15,
  pricesIncludeVat: true,
  deliveryEnabled: true,
  pickupEnabled: true,
  shippingFlatFee: 30,
  freeShippingThreshold: 500,
  defaultTailoringPrice: 150,
  defaultMetersPerThobe: 3.5,
  defaultSupplierCommissionRate: 15,
  orderNumberPrefix: 'NJ',
  allowCashOnDelivery: false,
  onlinePaymentEnabled: true,
  maxItemQuantity: 20,
  marketplaceCommissionRate: 10,
  escrowAutoReleaseDays: 7,
};

/** Store settings single type merged over safe defaults (null fields fall back). */
const getStoreSettings = async () => {
  const doc = await strapi.documents('api::store-setting.store-setting').findFirst();
  const merged = { ...DEFAULTS };
  if (doc) {
    for (const key of Object.keys(DEFAULTS)) {
      if (doc[key] !== null && doc[key] !== undefined) merged[key] = doc[key];
    }
  }
  return merged;
};

module.exports = { getStoreSettings, DEFAULTS };
