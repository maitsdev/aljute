import type { Metadata } from "next";
import { cms } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { Service } from "@/lib/types";
import PageHeader from "@/components/PageHeader";
import { ServiceCard, Grid } from "@/components/Cards";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/services", title: locale === "ar" ? "خدمات التفصيل واستشارة الأقمشة | نسيج الجوت" : "Tailoring & Fabric Consultation Services | Naseej Al Jute", description: locale === "ar" ? "التفصيل حسب الطلب، استشارة الأقمشة، وملف المقاسات الرقمي في المدينة المنورة." : "Bespoke tailoring, fabric consultation and a digital measurement profile in Madinah." });
}

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const services = (await cms<Service[]>("/services", { locale, sort: ["sortOrder:asc"], populate: { icon: true } })) || [];
  return (
    <>
      <PageHeader title={t.services} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.services, url: `/${locale}/services` }]} />
      <div className="container-x py-12"><Grid cols={3}>{services.map((s, i) => <ServiceCard key={s.documentId} s={s} locale={locale} index={i} />)}</Grid></div>
    </>
  );
}
