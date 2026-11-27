import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { locales, isLocale, dirOf, type Locale } from "@/lib/i18n";
import { getGlobal } from "@/lib/cms";
import { buildMetadata, orgJsonLd, websiteJsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { mediaUrl } from "@/lib/media";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { CartProvider } from "@/components/CartProvider";

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#0B1B33", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale = (isLocale(lang) ? lang : "ar") as Locale;
  const g = await getGlobal(locale);
  const base = buildMetadata({ locale, path: "", seo: g?.defaultSeo, title: g?.siteName });
  const icon = mediaUrl(g?.favicon);
  return {
    ...base,
    metadataBase: new URL(SITE_URL),
    title: { default: (base.title as { absolute: string } | undefined)?.absolute || g?.siteName || "نسيج الجوت", template: `%s | ${g?.siteName || "نسيج الجوت"}` },
    applicationName: g?.siteName || "Naseej Al Jute",
    icons: icon ? { icon } : undefined,
    formatDetection: { telephone: false },
  };
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const global = await getGlobal(lang);
  return (
    <html lang={lang === "ar" ? "ar-SA" : "en"} dir={dirOf(lang)}>
      <body className="flex min-h-screen flex-col">
        <JsonLd data={orgJsonLd(global, lang)} />
        <JsonLd data={websiteJsonLd(lang)} />
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-gold-500 focus:p-3">Skip to content</a>
          <Header locale={lang} global={global} />
          <main id="main" className="flex-1">{children}</main>
          <Footer locale={lang} global={global} />
        </CartProvider>
      </body>
    </html>
  );
}
