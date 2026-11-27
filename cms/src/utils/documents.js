'use strict';

/** Find a published document in the requested locale, falling back to the default locale ('ar'). */
const findPublished = async (uid, documentId, locale = 'ar', populate = {}) => {
  if (typeof documentId !== 'string' || !documentId) return null;
  const find = (loc) => strapi.documents(uid).findOne({ documentId, locale: loc, status: 'published', populate });
  let doc = await find(locale);
  if (!doc && locale !== 'ar') doc = await find('ar');
  return doc;
};

/** Same, but looked up by slug. */
const findPublishedBySlug = async (uid, slug, locale = 'ar', populate = {}) => {
  if (typeof slug !== 'string' || !slug) return null;
  const find = (loc) => strapi.documents(uid).findFirst({ filters: { slug }, locale: loc, status: 'published', populate });
  let doc = await find(locale);
  if (!doc && locale !== 'ar') doc = await find('ar');
  return doc;
};

module.exports = { findPublished, findPublishedBySlug };
