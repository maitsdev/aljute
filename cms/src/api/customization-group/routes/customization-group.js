'use strict';

const { factories } = require('@strapi/strapi');

// Read-only over REST. Content is written from the admin panel (or the partner portal endpoints).
module.exports = factories.createCoreRouter('api::customization-group.customization-group', { only: ['find', 'findOne'] });
