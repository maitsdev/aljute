'use strict';

const { toHalalas } = require('./money');
const { ValidationError } = require('./input');

/** Active designer steps for a locale (falls back to the default locale when untranslated). */
const getCustomizationGroups = async (locale = 'ar') => {
  const query = (loc) =>
    strapi.documents('api::customization-group.customization-group').findMany({
      locale: loc,
      filters: { isActive: true },
      sort: ['stepOrder:asc'],
      populate: { icon: true, options: { populate: { image: true } } },
      limit: 100,
    });
  let groups = await query(locale);
  if (!groups.length && locale !== 'ar') groups = await query('ar');
  return groups;
};

/**
 * Validates customer selections ({ [groupKey]: optionCode | text }) against the configured groups
 * and returns the normalized choice list plus the total surcharge in halalas.
 */
const resolveCustomization = (groups, selections = {}) => {
  if (selections === null || typeof selections !== 'object' || Array.isArray(selections)) {
    throw new ValidationError('options must be an object of { groupKey: optionCode }');
  }
  const byKey = new Map(groups.map((g) => [g.key, g]));
  for (const key of Object.keys(selections)) {
    if (!byKey.has(key)) throw new ValidationError(`Unknown customization step "${key}"`);
  }

  const choices = [];
  let surcharge = 0;
  for (const group of groups) {
    const raw = selections[group.key];
    if (group.selectionType === 'text') {
      if (raw === undefined || raw === null || raw === '') continue;
      if (typeof raw !== 'string' || raw.length > 500) throw new ValidationError(`"${group.key}" must be text up to 500 characters`);
      choices.push({ group: group.key, groupTitle: group.title, text: raw.trim() });
      continue;
    }
    const options = group.options || [];
    let option;
    if (raw !== undefined && raw !== null && raw !== '') {
      option = options.find((o) => o.code === raw);
      if (!option) throw new ValidationError(`Invalid option "${raw}" for "${group.key}"`);
    } else {
      option = options.find((o) => o.isDefault);
    }
    if (!option) {
      if (group.required) throw new ValidationError(`Please choose an option for "${group.title}"`);
      continue;
    }
    const delta = toHalalas(option.priceDelta);
    surcharge += delta;
    choices.push({ group: group.key, groupTitle: group.title, code: option.code, label: option.label, priceDelta: delta / 100 });
  }
  return { choices, surcharge };
};

module.exports = { getCustomizationGroups, resolveCustomization };
