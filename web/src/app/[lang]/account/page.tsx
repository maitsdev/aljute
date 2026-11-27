import type { Metadata } from "next";
import { Suspense } from "react";
import { localeFrom } from "@/lib/page";
import Account from "@/components/account/Account";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const locale = await localeFrom(params);
  return <Suspense><Account locale={locale} /></Suspense>;
}
