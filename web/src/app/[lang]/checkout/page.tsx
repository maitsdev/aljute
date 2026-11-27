import type { Metadata } from "next";
import { getDict } from "@/lib/i18n";
import { getStoreSettings } from "@/lib/cms";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import Checkout from "@/components/shop/Checkout";

export async function generateMetadata({ params }: PageProps<"/[lang]/checkout">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/checkout", title: getDict(locale).checkout, noindex: true });
}

export default async function CheckoutPage({ params }: PageProps<"/[lang]/checkout">) {
  const locale = await localeFrom(params);
  const settings = await getStoreSettings();
  return <div className="container-x py-10"><h1 className="mb-8 text-3xl font-extrabold text-navy-900">{getDict(locale).checkout}</h1><Checkout locale={locale} settings={settings} /></div>;
}
