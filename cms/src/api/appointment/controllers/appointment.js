'use strict';

const { requireUser } = require('../../../utils/auth');
const { assert, isNonEmptyString, optionalString, isEmail, isPhone, isLocale } = require('../../../utils/input');
const { findPublished } = require('../../../utils/documents');

const UID = 'api::appointment.appointment';
const TYPES = ['fabric_consultation', 'measurement', 'fitting', 'home_visit'];

module.exports = () => ({
  /** Book a fabric consultation / measurement / fitting. Works for guests and logged-in customers. */
  async request(ctx) {
    const body = ctx.request.body?.data ?? ctx.request.body ?? {};
    const user = ctx.state.user;
    const locale = isLocale(body.locale) ? body.locale : 'ar';
    assert(TYPES.includes(body.appointmentType), `appointmentType must be one of ${TYPES.join(', ')}`);
    assert(isNonEmptyString(body.name, 120), 'name is required');
    assert(isPhone(body.phone), 'phone is invalid');
    assert(body.email === undefined || body.email === '' || isEmail(body.email), 'email is invalid');
    const when = Date.parse(body.preferredDate);
    assert(!Number.isNaN(when) && when > Date.now() && when < Date.now() + 180 * 86400000, 'preferredDate must be within the next 6 months');
    assert(optionalString(body.notes, 1000), 'notes is too long');

    let service = null;
    if (body.service) {
      service = await findPublished('api::service.service', body.service, locale);
      assert(service, 'service not found');
    }
    let tailorShop = null;
    if (body.tailorShop) {
      tailorShop = await findPublished('api::tailor-shop.tailor-shop', body.tailorShop, locale);
      assert(tailorShop, 'tailor shop not found');
    }

    const created = await strapi.documents(UID).create({
      data: {
        appointmentType: body.appointmentType,
        name: body.name.trim(),
        phone: body.phone.trim(),
        email: body.email || null,
        preferredDate: new Date(when).toISOString(),
        service: service?.documentId || null,
        tailorShop: tailorShop?.documentId || null,
        customer: user?.documentId || null,
        notes: body.notes || null,
      },
    });
    ctx.status = 201;
    ctx.body = { data: { documentId: created.documentId, appointmentStatus: created.appointmentStatus, preferredDate: created.preferredDate } };
  },

  async mine(ctx) {
    const user = requireUser(ctx);
    const list = await strapi.documents(UID).findMany({
      filters: { customer: { id: user.id } }, sort: ['preferredDate:desc'], limit: 50,
      populate: { service: { fields: ['title', 'slug'] }, tailorShop: { fields: ['name', 'slug'] } },
    });
    ctx.body = { data: list.map(({ id, customer, ...rest }) => rest) };
  },
});
