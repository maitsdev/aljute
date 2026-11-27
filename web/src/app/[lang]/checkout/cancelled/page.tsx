import type { Metadata } from "next";
import { localeFrom, str } from "@/lib/page";
import OrderResult from "@/components/shop/OrderResult";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params, searchParams }: PageProps<"/[lang]/checkout/cancelled">) {
  const locale = await localeFrom(params);
  const order = str((await searchParams).order).slice(0, 40);
  return <div className="container-x"><OrderResult locale={locale} orderNumber={order} cancelled /></div>;
}
