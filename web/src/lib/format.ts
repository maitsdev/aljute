import type { Locale } from "./i18n";

export const formatPrice = (amount: number | string | null | undefined, locale: Locale) => {
  const n = Number(amount ?? 0);
  const num = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-SA", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
  }).format(n);
  return locale === "ar" ? `${num} ر.س` : `SAR ${num}`;
};

export const formatDate = (iso: string | null | undefined, locale: Locale, withTime = false) =>
  iso ? new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", { dateStyle: "medium", ...(withTime ? { timeStyle: "short" } : {}) }).format(new Date(iso)) : "";
