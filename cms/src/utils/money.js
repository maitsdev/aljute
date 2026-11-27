'use strict';

/**
 * All money maths is done in integer halalas (1 SAR = 100 halalas) to avoid
 * floating-point rounding errors. Decimal DB columns may come back as strings.
 */
const toHalalas = (value) => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
};

const fromHalalas = (h) => Math.round(h) / 100;

module.exports = { toHalalas, fromHalalas };
