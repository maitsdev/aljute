import type { Metadata } from "next";
import { localeFrom } from "@/lib/page";
import Tailor from "@/components/account/Tailor";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: PageProps<"/[lang]/tailor">) {
  const locale = await localeFrom(params);
  return <Tailor locale={locale} />;
}
