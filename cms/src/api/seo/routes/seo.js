'use strict';

module.exports = {
  routes: [
    { method: 'GET', path: '/seo/sitemap', handler: 'seo.sitemap', config: { auth: false } },
    { method: 'GET', path: '/seo/redirects', handler: 'seo.redirects', config: { auth: false } },
  ],
};
