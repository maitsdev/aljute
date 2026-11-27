'use strict';

const crypto = require('crypto');

/** Latin-only, URL-safe slug (Strapi uid fields accept [A-Za-z0-9-_.~]). */
const slugify = (value) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

const shortId = (len = 6) => crypto.randomBytes(8).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, len).toLowerCase();

/** Unique-ish slug for user-submitted entries (Arabic-only names fall back to the prefix). */
const uniqueSlug = (value, prefix) => `${slugify(value) || prefix}-${shortId()}`;

module.exports = { slugify, shortId, uniqueSlug };
