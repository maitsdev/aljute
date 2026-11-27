import type { Metadata } from "next";
import type { Locale } from "./i18n";
import { locales, defaultLocale } from "./i18n";
import type { Seo, Media, Global } from "./types";
import { mediaUrl } from "./media";
import { SITE_URL } from "./site";

type Args = {
  locale: Locale;
  /** path WITHOUT the locale prefix, e.g. "/fabrics/nj-summer-white" ("" for home) */
  path: string;
  seo?: Seo | null;
  title?: string;
  description?: string | null;
  image?: Media | null;
  type?: "website" | "article";
  noindex?: boolean;
  /** locales the document exists in (defaults to all) */
  available?: string[];
};

/** Builds <title>, description, canonical, hreflang alternates, Open Graph, Twitter and robots. */
export function buildMetadata({ locale, path, seo, title, description, image, type = "website", noindex, available }: Args): Metadata {
  const metaTitle = seo?.metaTitle || title;
  const metaDescription = seo?.metaDescription || description || undefined;
  const canonical = seo?.canonicalURL || `${SITE_URL}/${locale}${path}`;
  const langs = (available?.length ? available : locales) as string[];
  const languages: Record<string, string> = {};
  for (const l of langs) languages[l === "ar" ? "ar-SA" : "en"] = `${SITE_URL}/${l}${path}`;
  languages["x-default"] = `${SITE_URL}/${langs.includes(defaultLocale) ? defaultLocale : langs[0]}${path}`;
  const og = seo?.openGraph;
  const ogImage = mediaUrl(og?.ogImage || seo?.metaImage || image);
  const robotsOff = noindex || seo?.preventIndexing || /noindex/i.test(seo?.metaRobots || "");

  return {
    title: metaTitle ? { absolute: metaTitle } : undefined,
    description: metaDescription,
    keywords: seo?.keywords || undefined,
    alternates: { canonical, languages },
    robots: robotsOff ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: (og?.ogType as "website" | "article") || type,
      url: canonical,
      title: og?.ogTitle || metaTitle,
      description: og?.ogDescription || metaDescription,
      siteName: locale === "ar" ? "نسيج الجوت" : "Naseej Al Jute",
      locale: locale === "ar" ? "ar_SA" : "en_US",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: { card: ogImage ? "summary_large_image" : "summary", title: og?.ogTitle || metaTitle, description: metaDescription, images: ogImage ? [ogImage] : undefined },
  };
}

// ---------------------------------------------------------------- JSON-LD
export const orgJsonLd = (g: Global | null, locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  "@id": `${SITE_URL}/#organization`,
  name: g?.siteName || "نسيج الجوت",
  alternateName: locale === "ar" ? "Naseej Al Jute" : "نسيج الجوت",
  url: `${SITE_URL}/${locale}`,
  logo: mediaUrl(g?.logo) || `${SITE_URL}/icon.png`,
  description: g?.defaultSeo?.metaDescription || undefined,
  telephone: g?.contact?.phone || undefined,
  email: g?.contact?.email || undefined,
  address: { "@type": "PostalAddress", addressLocality: locale === "ar" ? "المدينة المنورة" : "Madinah", addressRegion: "Al Madinah", addressCountry: "SA" },
  areaServed: { "@type": "City", name: "Madinah" },
  currenciesAccepted: "SAR",
  paymentAccepted: "mada, Visa, Mastercard, Apple Pay",
  sameAs: (g?.socialLinks || []).map((s) => s.url),
});

export const websiteJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  url: `${SITE_URL}/${locale}`,
  name: locale === "ar" ? "نسيج الجوت" : "Naseej Al Jute",
  inLanguage: locale,
  potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/${locale}/search?q={query}`, "query-input": "required name=query" },
});

export const breadcrumbJsonLd = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.url}` })),
});

export const faqJsonLd = (faqs: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
});

export const productJsonLd = (p: { name: string; description?: string | null; images: (string | null)[]; url: string; price: number; sku?: string | null; brand?: string | null; available?: boolean; category?: string }) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: p.name,
  description: p.description || undefined,
  image: p.images.filter(Boolean),
  sku: p.sku || undefined,
  category: p.category,
  brand: { "@type": "Brand", name: p.brand || "Naseej Al Jute" },
  offers: {
    "@type": "Offer",
    url: `${SITE_URL}${p.url}`,
    priceCurrency: "SAR",
    price: Number(p.price).toFixed(2),
    availability: p.available === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    seller: { "@id": `${SITE_URL}/#organization` },
  },
});
