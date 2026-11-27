'use strict';

const { requireUser } = require('../../../utils/auth');
const { pick, assert, optionalString, isPhone, isLocale } = require('../../../utils/input');

const USER_UID = 'plugin::users-permissions.user';

const partnerSummary = async (uid, user) => {
  const draft = await strapi.documents(uid).findFirst({ filters: { owner: { id: user.id } }, status: 'draft' });
  if (!draft) return null;
  const published = await strapi.documents(uid).findFirst({ filters: { documentId: draft.documentId }, status: 'published' });
  return {
    documentId: draft.documentId, name: draft.name, slug: draft.slug,
    moderationStatus: draft.moderationStatus, reviewNote: draft.reviewNote || null, isLive: Boolean(published),
  };
};

const profile = async (user) => {
  const full = await strapi.db.query(USER_UID).findOne({ where: { id: user.id }, populate: { role: true } });
  const out = {
    id: full.id, documentId: full.documentId, username: full.username, email: full.email, confirmed: full.confirmed,
    fullName: full.fullName, phone: full.phone, accountType: full.accountType, businessName: full.businessName,
    preferredLocale: full.preferredLocale, role: full.role?.type,
  };
  if (out.role === 'supplier') out.fabricBrand = await partnerSummary('api::fabric-brand.fabric-brand', full);
  if (out.role === 'tailor') out.tailorShop = await partnerSummary('api::tailor-shop.tailor-shop', full);
  return out;
};

module.exports = () => ({
  /** Profile + role + linked partner entity (fabric brand / tailor shop) with its review status. */
  async me(ctx) {
    ctx.body = { data: await profile(requireUser(ctx)) };
  },

  async updateMe(ctx) {
    const user = requireUser(ctx);
    const data = pick(ctx.request.body?.data ?? ctx.request.body, ['fullName', 'phone', 'preferredLocale']);
    assert(optionalString(data.fullName, 120), 'fullName is too long');
    assert(data.phone === undefined || data.phone === null || isPhone(data.phone), 'phone is invalid');
    assert(data.preferredLocale === undefined || isLocale(data.preferredLocale), 'preferredLocale must be ar or en');
    await strapi.db.query(USER_UID).update({ where: { id: user.id }, data });
    ctx.body = { data: await profile(user) };
  },
});
