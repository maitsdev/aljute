'use strict';

module.exports = {
  routes: [
    { method: 'GET', path: '/marketplace/shops', handler: 'marketplace.shops' },
    { method: 'GET', path: '/marketplace/shops/:slug/reviews', handler: 'marketplace.reviews' },
    { method: 'GET', path: '/marketplace/stats', handler: 'marketplace.stats' },
  ],
};
