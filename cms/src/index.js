'use strict';

const seoDefaults = require('./bootstrap/seo-defaults');
const userLifecycle = require('./bootstrap/user-lifecycle');
const ensureLocales = require('./bootstrap/locales');
const ensurePermissions = require('./bootstrap/permissions');
const seed = require('./bootstrap/seed');

module.exports = {
  register({ strapi }) {
    // Auto-fill missing SEO titles/descriptions on save.
    seoDefaults(strapi);
  },

  async bootstrap({ strapi }) {
    await ensureLocales(strapi);
    await ensurePermissions(strapi);
    userLifecycle(strapi);
    await seed(strapi);
  },
};
