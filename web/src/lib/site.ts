export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Frontend paths — keep in sync with cms/src/utils/routes.js (sitemap + canonical URLs). */
export const paths = {
  home: (l: string) => `/${l}`,
  page: (l: string, slug: string) => `/${l}/${slug}`,
  service: (l: string, slug: string) => `/${l}/services/${slug}`,
  category: (l: string, slug: string) => `/${l}/category/${slug}`,
  product: (l: string, slug: string) => `/${l}/thobes/${slug}`,
  fabric: (l: string, slug: string) => `/${l}/fabrics/${slug}`,
  brand: (l: string, slug: string) => `/${l}/brands/${slug}`,
  tailor: (l: string, slug: string) => `/${l}/tailors-in-madinah/${slug}`,
  article: (l: string, slug: string) => `/${l}/blog/${slug}`,
  designer: (l: string, fabric?: string, style?: string) => {
    const q = new URLSearchParams();
    if (fabric) q.set("fabric", fabric);
    if (style) q.set("style", style);
    return `/${l}/design-your-thobe${q.size ? `?${q}` : ""}`;
  },
};
