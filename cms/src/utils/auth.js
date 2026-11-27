'use strict';

/** Returns the authenticated user or throws 401. */
const requireUser = (ctx) => {
  const user = ctx.state.user;
  if (!user) ctx.throw(401, 'Authentication required');
  return user;
};

/** Ensures the user has one of the given role types (e.g. 'supplier', 'tailor'). */
const requireRole = (ctx, ...types) => {
  const user = requireUser(ctx);
  const roleType = user.role?.type;
  if (!types.includes(roleType)) ctx.throw(403, `This action requires a ${types.join(' or ')} account`);
  return user;
};

module.exports = { requireUser, requireRole };
