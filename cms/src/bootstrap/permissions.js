'use strict';

/**
 * Roles & API permissions are declared here and synced on every boot so environments stay
 * identical (dev / staging / Hostinger production). Permissions are only ever ADDED, so
 * extra permissions granted manually in the admin panel are kept.
 *
 *  public        -> guest visitors
 *  authenticated -> Customer (default role on sign-up)
 *  supplier      -> Fabric brand partner
 *  tailor        -> Tailor shop partner
 */
const CATALOG_COLLECTIONS = ['page', 'service', 'product-category', 'product', 'fabric-brand', 'fabric', 'customization-group',
  'tailor-shop', 'article', 'article-category', 'faq', 'testimonial', 'redirect'];
const CATALOG_SINGLES = ['global', 'homepage', 'store-setting'];

const CATALOG = [
  ...CATALOG_COLLECTIONS.flatMap((n) => [`api::${n}.${n}.find`, `api::${n}.${n}.findOne`]),
  ...CATALOG_SINGLES.map((n) => `api::${n}.${n}.find`),
];

const MARKETPLACE = ['shops', 'reviews', 'stats'].map((a) => `api::marketplace.marketplace.${a}`);

const PUBLIC = [...CATALOG, ...MARKETPLACE, 'api::order.order.quote', 'api::appointment.appointment.request', 'api::inquiry.inquiry.submit'];

const CUSTOMER = [
  ...PUBLIC,
  'api::account.account.me', 'api::account.account.updateMe',
  'api::measurement-profile.measurement-profile.list', 'api::measurement-profile.measurement-profile.get',
  'api::measurement-profile.measurement-profile.create', 'api::measurement-profile.measurement-profile.update',
  'api::measurement-profile.measurement-profile.remove',
  'api::order.order.checkout', 'api::order.order.myOrders', 'api::order.order.myOrder', 'api::order.order.verifyPayment',
  'api::order.order.confirmReceipt', 'api::order.order.requestAmendment', 'api::order.order.review',
  'api::appointment.appointment.mine',
];

const SUPPLIER = [
  ...CUSTOMER, 'plugin::upload.content-api.upload',
  ...['getBrand', 'updateBrand', 'listFabrics', 'createFabric', 'getFabric', 'updateFabric', 'setAvailability', 'sales']
    .map((a) => `api::supplier.supplier.${a}`),
];

const TAILOR = [
  ...CUSTOMER, 'plugin::upload.content-api.upload',
  ...['getShop', 'updateShop', 'listAppointments', 'updateAppointment', 'listOrders', 'updateOrder', 'replyReview'].map((a) => `api::tailor-portal.tailor-portal.${a}`),
];

const ROLE = 'plugin::users-permissions.role';
const PERMISSION = 'plugin::users-permissions.permission';

const ensureRole = async (strapi, type, name, description) => {
  let role = await strapi.db.query(ROLE).findOne({ where: { type } });
  if (!role) {
    role = await strapi.db.query(ROLE).create({ data: { type, name, description } });
    strapi.log.info(`[bootstrap] created role "${type}"`);
  }
  return role;
};

const grant = async (strapi, role, actions) => {
  const existing = await strapi.db.query(PERMISSION).findMany({ where: { role: role.id }, select: ['action'] });
  const have = new Set(existing.map((p) => p.action));
  const missing = [...new Set(actions)].filter((a) => !have.has(a));
  for (const action of missing) {
    await strapi.db.query(PERMISSION).create({ data: { action, role: role.id } });
  }
  if (missing.length) strapi.log.info(`[bootstrap] granted ${missing.length} permission(s) to "${role.type}"`);
};

module.exports = async (strapi) => {
  const publicRole = await strapi.db.query(ROLE).findOne({ where: { type: 'public' } });
  const customer = await strapi.db.query(ROLE).findOne({ where: { type: 'authenticated' } });
  const supplier = await ensureRole(strapi, 'supplier', 'Fabric Supplier', 'Fabric brand partner: manages its fabrics and sees its sales');
  const tailor = await ensureRole(strapi, 'tailor', 'Tailor Shop', 'Marketplace tailor shop: listing, orders board, payouts and reviews');

  // Partners are customers too: copy the plugin's own auth/user permissions from the authenticated role.
  const authPerms = await strapi.db.query(PERMISSION).findMany({ where: { role: customer.id }, select: ['action'] });
  const pluginAuth = authPerms.map((p) => p.action).filter((a) => a.startsWith('plugin::users-permissions.'));

  await grant(strapi, publicRole, PUBLIC);
  await grant(strapi, customer, CUSTOMER);
  await grant(strapi, supplier, [...SUPPLIER, ...pluginAuth]);
  await grant(strapi, tailor, [...TAILOR, ...pluginAuth]);

  // Allow the extra profile fields on POST /api/auth/local/register and enable sign-up.
  const store = strapi.store({ type: 'plugin', name: 'users-permissions' });
  const advanced = (await store.get({ key: 'advanced' })) || {};
  if (!advanced.allow_register || advanced.default_role !== 'authenticated') {
    await store.set({ key: 'advanced', value: { ...advanced, allow_register: true, default_role: 'authenticated' } });
  }
};

module.exports.ROLES = { PUBLIC, CUSTOMER, SUPPLIER, TAILOR };
