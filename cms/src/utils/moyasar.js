'use strict';

/**
 * Minimal Moyasar client (https://moyasar.com — mada, Visa/Mastercard, Apple Pay, STC Pay).
 * Uses hosted invoices so the frontend only redirects the customer to `invoice.url`.
 * Payment state is ALWAYS confirmed by fetching the invoice from Moyasar with the secret key;
 * webhook / callback payloads are only used to know which order to re-check.
 */
const BASE_URL = process.env.MOYASAR_API_URL || 'https://api.moyasar.com/v1';

const authHeader = () => {
  const key = process.env.MOYASAR_SECRET_KEY;
  if (!key) throw new Error('MOYASAR_SECRET_KEY is not configured');
  return `Basic ${Buffer.from(`${key}:`).toString('base64')}`;
};

const request = async (method, path, body) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Moyasar ${method} ${path} failed: ${res.status} ${data?.message || ''}`.trim());
    err.status = res.status;
    err.details = data;
    throw err;
  }
  return data;
};

/** amount is in halalas (integer). */
const createInvoice = ({ amount, currency, description, callbackUrl, successUrl, backUrl, metadata }) =>
  request('POST', '/invoices', {
    amount,
    currency,
    description,
    callback_url: callbackUrl,
    success_url: successUrl,
    back_url: backUrl,
    metadata,
  });

const fetchInvoice = (id) => request('GET', `/invoices/${encodeURIComponent(id)}`);

const isConfigured = () => Boolean(process.env.MOYASAR_SECRET_KEY);

module.exports = { createInvoice, fetchInvoice, isConfigured };
