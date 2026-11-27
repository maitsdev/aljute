'use strict';

const { requireUser } = require('../../../utils/auth');
const { pick, assert, isNonEmptyString, optionalString } = require('../../../utils/input');

const UID = 'api::measurement-profile.measurement-profile';
const NUMERIC = ['height', 'weight', 'thobeLength', 'shoulderWidth', 'chest', 'waist', 'hips', 'sleeveLength', 'armhole',
  'bicep', 'cuff', 'neck', 'frontLength', 'backLength', 'hemWidth'];
const FIELDS = ['label', 'unit', 'fitPreference', 'source', 'measuredAt', 'isDefault', 'notes', ...NUMERIC];
const MAX_PROFILES = 20;

const validate = (data, isCreate) => {
  if (isCreate || data.label !== undefined) assert(isNonEmptyString(data.label, 80), 'label is required (max 80 chars)');
  if (data.unit !== undefined) assert(['cm', 'inch'].includes(data.unit), 'unit must be cm or inch');
  if (data.fitPreference !== undefined) assert(['slim', 'regular', 'relaxed'].includes(data.fitPreference), 'invalid fitPreference');
  // Customers may only self-declare; in-store / home-visit profiles are created by staff in the admin panel.
  if (data.source !== undefined) assert(data.source === 'self', 'source can only be "self"');
  if (data.isDefault !== undefined) assert(typeof data.isDefault === 'boolean', 'isDefault must be boolean');
  if (data.measuredAt !== undefined && data.measuredAt !== null) assert(!Number.isNaN(Date.parse(data.measuredAt)), 'invalid measuredAt');
  assert(optionalString(data.notes, 1000), 'notes is too long');
  for (const key of NUMERIC) {
    const v = data[key];
    if (v === undefined || v === null) continue;
    assert(typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 300, `${key} must be a number between 0 and 300`);
  }
  return data;
};

const findOwned = (user, documentId) =>
  strapi.documents(UID).findFirst({ filters: { documentId, owner: { id: user.id } } });

const clearOtherDefaults = async (user, keepDocumentId) => {
  const others = await strapi.documents(UID).findMany({ filters: { owner: { id: user.id }, isDefault: true }, limit: 100 });
  for (const p of others) {
    if (p.documentId !== keepDocumentId) await strapi.documents(UID).update({ documentId: p.documentId, data: { isDefault: false } });
  }
};

const present = ({ id, owner, ...rest }) => rest;

module.exports = () => ({
  async list(ctx) {
    const user = requireUser(ctx);
    const profiles = await strapi.documents(UID).findMany({ filters: { owner: { id: user.id } }, sort: ['isDefault:desc', 'updatedAt:desc'], limit: 100 });
    ctx.body = { data: profiles.map(present) };
  },

  async get(ctx) {
    const user = requireUser(ctx);
    const profile = await findOwned(user, ctx.params.id);
    if (!profile) return ctx.notFound('Measurement profile not found');
    ctx.body = { data: present(profile) };
  },

  async create(ctx) {
    const user = requireUser(ctx);
    const data = validate(pick(ctx.request.body?.data ?? ctx.request.body, FIELDS), true);
    const count = await strapi.documents(UID).count({ filters: { owner: { id: user.id } } });
    assert(count < MAX_PROFILES, `You can keep up to ${MAX_PROFILES} measurement profiles`);
    const created = await strapi.documents(UID).create({
      data: { ...data, source: 'self', owner: user.documentId, isDefault: data.isDefault ?? count === 0 },
    });
    if (created.isDefault) await clearOtherDefaults(user, created.documentId);
    ctx.status = 201;
    ctx.body = { data: present(created) };
  },

  async update(ctx) {
    const user = requireUser(ctx);
    const existing = await findOwned(user, ctx.params.id);
    if (!existing) return ctx.notFound('Measurement profile not found');
    const data = validate(pick(ctx.request.body?.data ?? ctx.request.body, FIELDS), false);
    const updated = await strapi.documents(UID).update({ documentId: existing.documentId, data });
    if (data.isDefault) await clearOtherDefaults(user, existing.documentId);
    ctx.body = { data: present(updated) };
  },

  async remove(ctx) {
    const user = requireUser(ctx);
    const existing = await findOwned(user, ctx.params.id);
    if (!existing) return ctx.notFound('Measurement profile not found');
    await strapi.documents(UID).delete({ documentId: existing.documentId });
    ctx.status = 204;
  },
});
