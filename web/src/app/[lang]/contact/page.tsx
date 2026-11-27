import type { Metadata } from "next";
import { getGlobal } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import PageHeader from "@/components/PageHeader";
import { InquiryForm } from "@/components/Forms";
import { IconPin, IconPhone } from "@/components/Icons";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/contact", title: locale === "ar" ? "تواصل معنا | نسيج الجوت — المدينة المنورة" : "Contact us | Naseej Al Jute — Madinah" });
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const c = (await getGlobal(locale))?.contact;
  return (
    <>
      <PageHeader title={t.contact} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.contact, url: `/${locale}/contact` }]} />
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1fr_22rem]">
        <div className="card p-8"><InquiryForm locale={locale} /></div>
        <aside className="bg-pattern h-fit space-y-4 rounded-2xl p-8 text-sm text-ivory">
          {c?.address && <p className="flex gap-2"><IconPin className="size-5 shrink-0 text-gold-500" />{c.address}</p>}
          {c?.phone && <p className="flex gap-2"><IconPhone className="size-5 text-gold-500" /><a dir="ltr" href={`tel:${c.phone}`}>{c.phone}</a></p>}
          {c?.whatsapp && <a className="btn-gold w-full" href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}>{t.whatsapp}</a>}
          {c?.email && <p><a href={`mailto:${c.email}`} className="text-gold-400">{c.email}</a></p>}
          {c?.workingHours && <p className="text-ivory/70">{c.workingHours}</p>}
          {c?.googleMapsUrl && <a className="btn-outline-gold w-full" href={c.googleMapsUrl} rel="noopener noreferrer" target="_blank">{t.directions}</a>}
        </aside>
      </div>
    </>
  );
}
