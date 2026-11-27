import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

type Entry = { loc: string; lastmod?: string; alternates: Record<string, string>; changefreq?: string; priority?: number };

/** Built from the CMS /seo/sitemap endpoint: every published URL with ar/en/x-default alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cms = (process.env.CMS_URL || "http://localhost:1337").replace(/\/$/, "");
  try {
    const res = await fetch(`${cms}/api/seo/sitemap`, { next: { revalidate: 3600, tags: ["cms"] } });
    const json = await res.json();
    return (json.data.entries as Entry[]).map((e) => ({
      url: e.loc.replace(json.data.baseUrl || SITE_URL, SITE_URL),
      lastModified: e.lastmod,
      changeFrequency: e.changefreq as MetadataRoute.Sitemap[number]["changeFrequency"],
      priority: e.priority,
      alternates: { languages: Object.fromEntries(Object.entries(e.alternates).map(([k, v]) => [k === "ar" ? "ar-SA" : k, v.replace(json.data.baseUrl || SITE_URL, SITE_URL)])) },
    }));
  } catch {
    return [{ url: `${SITE_URL}/ar` }, { url: `${SITE_URL}/en` }];
  }
}
