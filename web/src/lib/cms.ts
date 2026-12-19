import "server-only";
import qs from "qs";
import type { Locale } from "./i18n";

const CMS_URL = (process.env.CMS_URL || "http://localhost:1337").replace(/\/$/, "");
export const CMS_TAG = "cms";

type Query = Record<string, unknown>;

/**
 * Cached GET against the Strapi REST API. Every response is tagged "cms" so a single
 * Strapi publish webhook (→ /api/revalidate) refreshes the whole catalogue.
 * Returns null instead of throwing so a CMS hiccup degrades a section, not the page.
 */
export async function cms<T = unknown>(path: string, query: Query = {}, revalidate = 300): Promise<T | null> {
  const url = `${CMS_URL}/api${path}${Object.keys(query).length ? `?${qs.stringify(query, { encodeValuesOnly: true })}` : ""}`;
  try {
    const res = await fetch(url, { next: { revalidate, tags: [CMS_TAG] }, headers: { Accept: "application/json" } });
    if (!res.ok) {
      if (res.status !== 404) console.error(`[cms] ${res.status} ${url}`);
      return null;
    }
    const json = await res.json();
    return (json?.data ?? null) as T;
  } catch (err) {
    console.error(`[cms] ${url} failed: ${(err as Error).message}`);
    return null;
  }
}

/** Collection fetch that also returns pagination meta. */
export async function cmsList<T>(path: string, query: Query = {}, revalidate = 300): Promise<{ data: T[]; total: number; pageCount: number }> {
  const url = `${CMS_URL}/api${path}?${qs.stringify(query, { encodeValuesOnly: true })}`;
  try {
    const res = await fetch(url, { next: { revalidate, tags: [CMS_TAG] } });
    if (!res.ok) return { data: [], total: 0, pageCount: 0 };
    const json = await res.json();
    return { data: json.data ?? [], total: json.meta?.pagination?.total ?? 0, pageCount: json.meta?.pagination?.pageCount ?? 0 };
  } catch {
    return { data: [], total: 0, pageCount: 0 };
  }
}

const seoPopulate = { populate: { metaImage: true, openGraph: { populate: { ogImage: true } } } };
export const POP = {
  seo: seoPopulate,
  fabricCard: { images: true, swatch: true, brand: { fields: ["name", "slug"] } },
  productCard: { images: true, defaultFabric: { fields: ["colorHex", "name"] } },
};

export const getGlobal = (locale: Locale) =>
  cms<import("./types").Global>("/global", {
    locale,
    populate: {
      logo: true, logoLight: true, favicon: true, contact: true, socialLinks: true, theme: true,
      headerMenu: { populate: { image: true, children: true } },
      footerColumns: { populate: { links: true } },
      defaultSeo: seoPopulate,
    },
  });

export const getStoreSettings = () => cms<import("./types").StoreSettings>("/store-setting");

/** Fetch one document by slug (published, localized). */
export async function bySlug<T>(path: string, slug: string, locale: Locale, populate: unknown = "*"): Promise<T | null> {
  const list = await cms<T[]>(path, { locale, filters: { slug: { $eq: slug } }, populate, pagination: { limit: 1 } });
  return list?.[0] ?? null;
}

/** Same, falling back to the default (Arabic) entry when this locale has no translation yet. */
export async function bySlugOrDefault<T>(path: string, slug: string, locale: Locale, populate: unknown = "*"): Promise<T | null> {
  return (await bySlug<T>(path, slug, locale, populate)) ?? (locale === "ar" ? null : bySlug<T>(path, slug, "ar", populate));
}
