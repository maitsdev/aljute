import type { Metadata } from "next";
import { Suspense } from "react";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import AuthForm from "@/components/account/AuthForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/login", title: getDict(locale).login, noindex: true });
}

export default async function Page({ params }: PageProps<"/[lang]/login">) {
  const locale = await localeFrom(params);
  return <div className="bg-sand py-16"><div className="container-x"><Suspense><AuthForm locale={locale} mode="login" /></Suspense></div></div>;
}
