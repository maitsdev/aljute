import type { Metadata } from "next";
import { localeFrom } from "@/lib/page";
import Supplier from "@/components/account/Supplier";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: PageProps<"/[lang]/supplier">) {
  const locale = await localeFrom(params);
  return <Supplier locale={locale} />;
}
