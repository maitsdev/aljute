'use strict';

// Owner-scoped CRUD: a customer only ever sees their own measurement profiles.
module.exports = {
  routes: [
    { method: 'GET', path: '/measurement-profiles', handler: 'measurement-profile.list' },
    { method: 'POST', path: '/measurement-profiles', handler: 'measurement-profile.create' },
    { method: 'GET', path: '/measurement-profiles/:id', handler: 'measurement-profile.get' },
    { method: 'PUT', path: '/measurement-profiles/:id', handler: 'measurement-profile.update' },
    { method: 'DELETE', path: '/measurement-profiles/:id', handler: 'measurement-profile.remove' },
  ],
};
