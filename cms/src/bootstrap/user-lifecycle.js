'use strict';

const { uniqueSlug } = require('../utils/slug');

const USER = 'plugin::users-permissions.user';
const ROLE = 'plugin::users-permissions.role';
const PARTNER = {
  supplier: { roleType: 'supplier', uid: 'api::fabric-brand.fabric-brand', prefix: 'brand' },
  tailor: { roleType: 'tailor', uid: 'api::tailor-shop.tailor-shop', prefix: 'tailor' },
};

/**
 * Sign-up for the three account types goes through the standard
 * POST /api/auth/local/register with { accountType: 'customer' | 'supplier' | 'tailor', businessName, ... }.
 *
 *  - beforeCreate: swaps the default "authenticated" role for the partner role.
 *  - afterCreate : creates the partner's Fabric Brand / Tailor Shop as a DRAFT with
 *                  moderationStatus "pending". Nothing is public until an admin publishes it.
 */
module.exports = (strapi) => {
  strapi.db.lifecycles.subscribe({
    models: [USER],

    async beforeCreate(event) {
      const { data } = event.params;
      const partner = PARTNER[data.accountType];
      if (!partner) return;
      const authenticated = await strapi.db.query(ROLE).findOne({ where: { type: 'authenticated' } });
      const currentRole = typeof data.role === 'object' ? data.role?.id ?? data.role?.connect?.[0]?.id : data.role;
      // Only replace the default role (admins creating users with an explicit other role are untouched).
      if (currentRole && authenticated && Number(currentRole) !== authenticated.id) return;
      const role = await strapi.db.query(ROLE).findOne({ where: { type: partner.roleType } });
      if (role) data.role = role.id;
    },

    async afterCreate(event) {
      const user = event.result;
      const partner = PARTNER[user.accountType];
      if (!partner) return;
      try {
        const name = (user.businessName || user.fullName || user.username || '').toString().slice(0, 120) || partner.prefix;
        await strapi.documents(partner.uid).create({
          locale: 'ar',
          data: {
            name,
            slug: uniqueSlug(name, partner.prefix),
            owner: user.documentId,
            moderationStatus: 'pending',
            ...(partner.roleType === 'supplier'
              ? { contactEmail: user.email, contactPhone: user.phone || null }
              : { email: user.email, phone: user.phone || null }),
          },
        });
        strapi.log.info(`[partners] ${partner.roleType} "${name}" registered — awaiting review`);
      } catch (err) {
        strapi.log.error(`[partners] could not create ${partner.uid} for user ${user.id}: ${err.message}`);
      }
    },
  });
};
