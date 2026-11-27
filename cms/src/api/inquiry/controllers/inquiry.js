'use strict';

const { assert, isNonEmptyString, optionalString, isEmail, isPhone } = require('../../../utils/input');

const TYPES = ['contact', 'supplier_partnership', 'tailor_partnership', 'corporate', 'other'];

module.exports = () => ({
  /** Contact form & partnership requests. Only whitelisted fields are stored; status is always "new". */
  async submit(ctx) {
    const body = ctx.request.body?.data ?? ctx.request.body ?? {};
    const inquiryType = body.inquiryType || 'contact';
    assert(TYPES.includes(inquiryType), 'invalid inquiryType');
    assert(isNonEmptyString(body.name, 120), 'name is required');
    assert(isNonEmptyString(body.message, 3000), 'message is required (max 3000 chars)');
    assert(isEmail(body.email) || isPhone(body.phone), 'a valid email or phone is required');
    assert(optionalString(body.company, 120) && optionalString(body.subject, 160), 'company/subject too long');
    // Honeypot: bots fill hidden "website" fields.
    if (body.website) { ctx.status = 201; ctx.body = { data: { ok: true } }; return; }

    await strapi.documents('api::inquiry.inquiry').create({
      data: {
        inquiryType,
        name: body.name.trim(),
        email: isEmail(body.email) ? body.email : null,
        phone: isPhone(body.phone) ? body.phone : null,
        company: body.company || null,
        subject: body.subject || null,
        message: body.message.trim(),
      },
    });
    ctx.status = 201;
    ctx.body = { data: { ok: true } };
  },
});
