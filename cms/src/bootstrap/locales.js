'use strict';

/** Arabic is the default locale; English is the secondary locale. */
module.exports = async (strapi) => {
  const svc = strapi.plugin('i18n').service('locales');
  const existing = await svc.find();
  const codes = existing.map((l) => l.code);
  if (!codes.includes('ar')) await svc.create({ code: 'ar', name: 'Arabic (ar)' });
  if (!codes.includes('en')) await svc.create({ code: 'en', name: 'English (en)' });
  if ((await svc.getDefaultLocale()) !== 'ar') {
    await svc.setDefaultLocale({ code: 'ar' });
    strapi.log.info('[bootstrap] default locale set to ar');
  }
};
