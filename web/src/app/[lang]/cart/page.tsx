import type { Metadata } from "next";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import Cart from "@/components/shop/Cart";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/cart", title: getDict(locale).cart, noindex: true });
}

export default async function CartPage({ params }: PageProps<"/[lang]/cart">) {
  const locale = await localeFrom(params);
  return <div className="container-x py-10"><h1 className="mb-8 text-3xl font-extrabold text-navy-900">{getDict(locale).cart}</h1><Cart locale={locale} /></div>;
}
