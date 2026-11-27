import type { Metadata } from "next";
import { cms } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata, faqJsonLd } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { Faq } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import JsonLd from "@/components/JsonLd";
import { FaqList } from "@/components/Sections";

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/faq", title: locale === "ar" ? "الأسئلة الشائعة | نسيج الجوت" : "FAQ | Naseej Al Jute" });
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const faqs = (await cms<Faq[]>("/faqs", { locale, sort: ["group:asc", "sortOrder:asc"], pagination: { limit: 100 } })) || [];
  return (
    <>
      <JsonLd data={faqJsonLd(faqs)} />
      <PageHeader title={t.faq} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.faq, url: `/${locale}/faq` }]} />
      <div className="container-x max-w-3xl py-12"><FaqList faqs={faqs} /></div>
    </>
  );
}
