"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import type { SessionUser } from "../useSession";

/** Wrapper for account / partner areas: requires login (and an optional role). */
export function Guard({ locale, user, loading, role, children }: { locale: Locale; user: SessionUser | null; loading: boolean; role?: string; children: React.ReactNode }) {
  const t = getDict(locale);
  if (loading) return <div className="container-x py-16"><div className="h-64 animate-pulse rounded-2xl bg-sand" /></div>;
  if (!user) return (
    <div className="container-x py-20 text-center">
      <p className="text-lg font-bold text-navy-900">{t.login}</p>
      <Link href={`/${locale}/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "")}`} className="btn-navy mt-6">{t.login}</Link>
    </div>
  );
  if (role && user.role !== role) return <div className="container-x py-20 text-center text-muted">403</div>;
  return <>{children}</>;
}

export function AccountHeader({ locale, user, title, tabs, tab, setTab }: { locale: Locale; user: SessionUser; title: string; tabs: { key: string; label: string }[]; tab: string; setTab: (k: string) => void }) {
  const t = getDict(locale);
  const router = useRouter();
  return (
    <div className="bg-pattern text-ivory">
      <div className="container-x pt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="eyebrow text-gold-400">{title}</p><h1 className="mt-1 text-2xl font-extrabold">{user.fullName || user.username}</h1></div>
          <button className="btn-outline-gold py-2" onClick={async () => { await auth("logout"); router.push(`/${locale}`); router.refresh(); }}>{t.logout}</button>
        </div>
        <nav className="mt-8 flex gap-1 overflow-x-auto" role="tablist">
          {tabs.map((x) => (
            <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}
              className={`whitespace-nowrap rounded-t-lg px-5 py-3 text-sm font-bold ${tab === x.key ? "bg-ivory text-navy-900" : "text-ivory/80 hover:text-gold-400"}`}>{x.label}</button>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function StatusBadge({ status, locale, review = false }: { status: string; locale: Locale; review?: boolean }) {
  const t = getDict(locale) as Record<string, string>;
  const color = /^(paid|approved|confirmed|completed|delivered|live)$/.test(status) ? "bg-success/10 text-success" : /fail|reject|cancel|suspend/.test(status) ? "bg-danger/10 text-danger" : "bg-gold-100 text-gold-700";
  // "pending" means "awaiting review" for partner content, "processing" for payments.
  const label = (status === "pending" && review ? t.pendingReview : t[status]) || status.replace(/_/g, " ");
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${color}`}>{label}</span>;
}
