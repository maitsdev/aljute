'use strict';

module.exports = {
  routes: [
    // Public, read-only: everything the "Design your thobe" page needs in one request.
    { method: 'GET', path: '/customizer/config', handler: 'customizer.config', config: { auth: false } },
  ],
};
