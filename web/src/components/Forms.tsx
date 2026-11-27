"use client";
import { useState } from "react";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";

export function BookingForm({ locale, service, tailorShop, defaultType = "fabric_consultation" }: { locale: Locale; service?: string; tailorShop?: string; defaultType?: string }) {
  const t = getDict(locale) as Record<string, string>;
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [min] = useState(() => new Date(Date.now() + 864e5).toISOString().slice(0, 16));
  return state === "done" ? <p className="rounded-xl bg-success/10 p-5 font-bold text-success">{t.sent}</p> : (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      setState("busy"); setError(null);
      try {
        await api("appointments", { body: { appointmentType: fd.get("appointmentType"), name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email") || undefined, preferredDate: new Date(String(fd.get("preferredDate"))).toISOString(), notes: fd.get("notes") || undefined, service, tailorShop, locale } });
        setState("done");
      } catch (err) { setError((err as Error).message); setState("idle"); }
    }}>
      <label className="block"><span className="label">{t.appointmentType}</span>
        <select name="appointmentType" defaultValue={defaultType} className="input">{["fabric_consultation", "measurement", "fitting", "home_visit"].map((k) => <option key={k} value={k}>{t[k]}</option>)}</select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">{t.name}</span><input name="name" required maxLength={120} className="input" autoComplete="name" /></label>
        <label className="block"><span className="label">{t.phone}</span><input name="phone" required dir="ltr" pattern="\+?[0-9\s-]{7,20}" className="input" autoComplete="tel" /></label>
      </div>
      <label className="block"><span className="label">{t.preferredDate}</span><input name="preferredDate" type="datetime-local" required min={min} className="input" /></label>
      <label className="block"><span className="label">{t.notes}</span><textarea name="notes" rows={3} maxLength={1000} className="input" /></label>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button className="btn-navy w-full" disabled={state === "busy"}>{t.bookConsultation}</button>
    </form>
  );
}

export function InquiryForm({ locale, defaultType = "contact" }: { locale: Locale; defaultType?: string }) {
  const t = getDict(locale);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const types: [string, string][] = locale === "ar"
    ? [["contact", "استفسار عام"], ["supplier_partnership", "شراكة موردي الأقمشة"], ["tailor_partnership", "انضمام محل خياطة"], ["corporate", "طلبات الشركات"], ["other", "أخرى"]]
    : [["contact", "General enquiry"], ["supplier_partnership", "Fabric supplier partnership"], ["tailor_partnership", "Tailor shop listing"], ["corporate", "Corporate orders"], ["other", "Other"]];
  return state === "done" ? <p className="rounded-xl bg-success/10 p-5 font-bold text-success">{t.sent}</p> : (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      setState("busy"); setError(null);
      try {
        await api("inquiries", { body: Object.fromEntries([...fd.entries()].filter(([, v]) => v !== "")) });
        setState("done");
      } catch (err) { setError((err as Error).message); setState("idle"); }
    }}>
      <select name="inquiryType" defaultValue={defaultType} className="input" aria-label={t.subject}>{types.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">{t.name}</span><input name="name" required maxLength={120} className="input" /></label>
        <label className="block"><span className="label">{t.phone}</span><input name="phone" dir="ltr" className="input" /></label>
      </div>
      <label className="block"><span className="label">{t.email}</span><input name="email" type="email" dir="ltr" className="input" /></label>
      <label className="block"><span className="label">{t.message}</span><textarea name="message" required rows={5} maxLength={3000} className="input" /></label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <button className="btn-navy" disabled={state === "busy"}>{t.send}</button>
    </form>
  );
}
