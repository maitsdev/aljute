"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function Inner({ locale, label }: { locale: string; label: string }) {
  const pathname = usePathname() || `/${locale}`;
  const search = useSearchParams();
  const other = locale === "ar" ? "en" : "ar";
  const href = pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${other}`) + (search?.size ? `?${search}` : "");
  return <Link href={href} hrefLang={other} lang={other} className="rounded-full px-2.5 py-2 text-sm font-bold text-ivory hover:text-gold-400">{label}</Link>;
}

export default function LanguageSwitch(props: { locale: string; label: string }) {
  return <Suspense fallback={<span className="px-2.5 text-sm font-bold text-ivory">{props.label}</span>}><Inner {...props} /></Suspense>;
}
