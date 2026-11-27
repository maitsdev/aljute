import type { Locale } from "./i18n";
import { isLocale } from "./i18n";
import { notFound } from "next/navigation";

/** Resolve and validate the [lang] param. */
export async function localeFrom(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
