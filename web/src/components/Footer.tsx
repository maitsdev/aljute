import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import type { Global } from "@/lib/types";
import Logo from "./Logo";
import { IconPhone, IconPin } from "./Icons";

const SOCIAL_LABEL: Record<string, string> = { instagram: "Instagram", x: "X", tiktok: "TikTok", snapchat: "Snapchat", youtube: "YouTube", facebook: "Facebook", whatsapp: "WhatsApp", linkedin: "LinkedIn", threads: "Threads" };

export default function Footer({ locale, global }: { locale: Locale; global: Global | null }) {
  const t = getDict(locale);
  const c = global?.contact;
  return (
    <footer className="bg-pattern mt-24 text-ivory">
      <div className="h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" />
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-5">
          <Logo locale={locale} className="items-start" />
          <p className="max-w-xs text-sm leading-7 text-ivory/70">{global?.footerText || t.since}</p>
          <ul className="space-y-2 text-sm text-ivory/80">
            {c?.address && <li className="flex items-start gap-2"><IconPin className="mt-0.5 size-4 shrink-0 text-gold-500" />{c.address}</li>}
            {c?.phone && <li className="flex items-center gap-2"><IconPhone className="size-4 text-gold-500" /><a dir="ltr" href={`tel:${c.phone}`}>{c.phone}</a></li>}
            {c?.whatsapp && <li><a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} className="text-gold-400 hover:underline">{t.whatsapp}: <span dir="ltr">{c.whatsapp}</span></a></li>}
            {c?.email && <li><a href={`mailto:${c.email}`} className="hover:text-gold-400">{c.email}</a></li>}
          </ul>
        </div>
        {(global?.footerColumns || []).map((col) => (
          <div key={col.title}>
            <h2 className="mb-4 text-sm font-extrabold text-gold-400">{col.title}</h2>
            <ul className="space-y-2.5 text-sm">
              {(col.links || []).map((l) => <li key={l.url}><Link href={l.url} className="text-ivory/75 transition hover:text-gold-400">{l.label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-ivory/10">
        <div className="container-x flex flex-col items-center justify-between gap-4 py-6 text-xs text-ivory/60 md:flex-row">
          <p>© {new Date().getFullYear()} {global?.siteName || t.brand}. {t.rights}.{global?.commercialRegistration && <> · {t.crNumber}: {global.commercialRegistration}</>}{global?.vatNumber && <> · {t.vatNumber}: {global.vatNumber}</>}</p>
          <div className="flex flex-wrap items-center gap-2">
            {["mada", "VISA", "Mastercard", "Apple Pay"].map((p) => <span key={p} className="rounded border border-ivory/20 bg-ivory/5 px-2 py-1 font-bold text-ivory/80">{p}</span>)}
          </div>
          {global?.socialLinks?.length ? (
            <ul className="flex gap-3">{global.socialLinks.map((s) => <li key={s.url}><a href={s.url} rel="noopener noreferrer" target="_blank" className="hover:text-gold-400">{SOCIAL_LABEL[s.platform] || s.platform}</a></li>)}</ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
