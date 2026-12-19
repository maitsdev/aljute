'use strict';

const { factories } = require('@strapi/strapi');

// No public REST routes: reviews are listed through /marketplace/shops/:slug/reviews
// and written through /orders/me/:orderNumber/review.
module.exports = factories.createCoreController('api::review.review');
