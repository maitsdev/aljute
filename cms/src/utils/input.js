'use strict';

const { errors } = require('@strapi/utils');

const { ValidationError } = errors;

/** Keep only whitelisted keys that are present (undefined is dropped, null is kept to allow clearing). */
const pick = (source, keys) => {
  const out = {};
  for (const key of keys) {
    if (source && Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) out[key] = source[key];
  }
  return out;
};

const assert = (condition, message) => {
  if (!condition) throw new ValidationError(message);
};

const isNonEmptyString = (v, max = 255) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const optionalString = (v, max = 255) => v === undefined || v === null || (typeof v === 'string' && v.length <= max);
const isPositiveNumber = (v, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;
const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
const isPhone = (v) => typeof v === 'string' && /^\+?[0-9\s-]{7,20}$/.test(v);
const isLocale = (v) => v === 'ar' || v === 'en';

/** Media ids must be integers (ids of files in the media library). */
const mediaIds = (value, { multiple = false, max = 10 } = {}) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const list = multiple ? value : [value];
  assert(Array.isArray(list) && list.length <= max && list.every((id) => Number.isInteger(id) && id > 0), 'Invalid media id');
  return multiple ? list : list[0];
};

module.exports = { pick, assert, isNonEmptyString, optionalString, isPositiveNumber, isEmail, isPhone, isLocale, mediaIds, ValidationError };
