'use strict';

module.exports = {
  /** Hourly: close orders delivered N days ago (Store Settings → escrowAutoReleaseDays) and release their payment. */
  escrowAutoRelease: {
    task: async ({ strapi }) => {
      await strapi.service('api::marketplace.marketplace').autoRelease();
    },
    options: { rule: '17 * * * *' },
  },
};
