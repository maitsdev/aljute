"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { auth } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";

export default function AuthForm({ locale, mode }: { locale: Locale; mode: "login" | "register" }) {
  const t = getDict(locale);
  const router = useRouter();
  const sp = useSearchParams();
  const initialType = (["customer", "supplier", "tailor"].includes(sp.get("type") || "") ? sp.get("type") : "customer") as "customer" | "supplier" | "tailor";
  const [type, setType] = useState(initialType);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = sp.get("next")?.startsWith(`/${locale}`) ? sp.get("next")! : null;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true); setError(null);
    try {
      const res = await auth<{ user: { accountType?: string } }>(mode, mode === "login" ? { identifier: f.identifier, password: f.password } : {
        username: f.email.split("@")[0].replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 20) + Math.floor(Math.random() * 1000),
        email: f.email, password: f.password, fullName: f.fullName, phone: f.phone, accountType: type, businessName: f.businessName || undefined, preferredLocale: locale,
      });
      const accountType = res.user?.accountType || type;
      const home = accountType === "supplier" ? `/${locale}/supplier` : accountType === "tailor" ? `/${locale}/tailor` : `/${locale}/account`;
      router.push(next || home);
      router.refresh();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4 p-8">
      <h1 className="text-2xl font-extrabold text-navy-900">{mode === "login" ? t.login : t.register}</h1>
      {mode === "register" && (
        <fieldset>
          <legend className="label">{t.accountType}</legend>
          <div className="grid grid-cols-3 gap-2">
            {(["customer", "supplier", "tailor"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setType(k)} aria-pressed={type === k} className={`rounded-lg border-2 px-2 py-2.5 text-xs font-bold ${type === k ? "border-gold-500 bg-gold-100 text-navy-900" : "border-line"}`}>{t[k]}</button>
            ))}
          </div>
        </fieldset>
      )}
      {mode === "login" ? (
        <label className="block"><span className="label">{t.identifier}</span><input name="identifier" required className="input" autoComplete="username" /></label>
      ) : (
        <>
          <label className="block"><span className="label">{t.fullName}</span><input name="fullName" required maxLength={120} className="input" autoComplete="name" /></label>
          {type !== "customer" && <label className="block"><span className="label">{t.businessName}</span><input name="businessName" required maxLength={120} className="input" autoComplete="organization" /></label>}
          <label className="block"><span className="label">{t.email}</span><input name="email" type="email" required className="input" autoComplete="email" /></label>
          <label className="block"><span className="label">{t.phone}</span><input name="phone" dir="ltr" pattern="\+?[0-9\s-]{7,20}" className="input" autoComplete="tel" placeholder="+9665xxxxxxxx" /></label>
        </>
      )}
      <label className="block"><span className="label">{t.password}</span><input name="password" type="password" required minLength={mode === "register" ? 8 : 1} className="input" autoComplete={mode === "login" ? "current-password" : "new-password"} /></label>
      {error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
      <button className="btn-navy w-full" disabled={busy}>{busy ? "…" : mode === "login" ? t.login : t.register}</button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link href={`/${locale}/${mode === "login" ? "register" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-gold-700">{mode === "login" ? t.register : t.login}</Link>
      </p>
    </form>
  );
}
