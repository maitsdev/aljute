"use client";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { formatPrice, formatDate } from "@/lib/format";
import { useSession, type SessionUser } from "../useSession";
import { Guard, AccountHeader, StatusBadge } from "./Shell";
import OrderTracking, { type MarketOrder } from "../marketplace/OrderTracking";
import { stageLabel } from "@/lib/marketplace";

type Order = MarketOrder & { orderNumber: string; createdAt: string; orderStatus: string; paymentStatus: string; total: number; items: { title: string; quantity: number }[]; paymentUrl?: string | null };
type Profile = Record<string, string | number | boolean | null> & { documentId: string; label: string; isDefault: boolean };
type Appt = { documentId: string; appointmentType: string; appointmentStatus: string; preferredDate: string; tailorShop?: { name: string } | null; service?: { title: string } | null };

const FIELDS = ["thobeLength", "shoulderWidth", "chest", "waist", "hips", "sleeveLength", "armhole", "bicep", "cuff", "neck", "frontLength", "backLength", "hemWidth", "height", "weight"] as const;
const FIELD_LABELS: Record<string, [string, string]> = {
  thobeLength: ["طول الثوب", "Thobe length"], shoulderWidth: ["عرض الكتف", "Shoulder"], chest: ["الصدر", "Chest"], waist: ["الخصر", "Waist"], hips: ["الورك", "Hips"],
  sleeveLength: ["طول الكم", "Sleeve length"], armhole: ["فتحة الإبط", "Armhole"], bicep: ["العضد", "Bicep"], cuff: ["الكبك/المعصم", "Cuff"], neck: ["الرقبة", "Neck"],
  frontLength: ["الطول الأمامي", "Front length"], backLength: ["الطول الخلفي", "Back length"], hemWidth: ["عرض الذيل", "Hem width"], height: ["الطول (سم)", "Height (cm)"], weight: ["الوزن (كجم)", "Weight (kg)"],
};

export default function Account({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { user, loading, reload } = useSession();
  const sp = useSearchParams();
  const [tab, setTab] = useState(sp.get("tab") || "orders");
  const tabs = [{ key: "orders", label: t.orders }, { key: "measurements", label: t.measurements }, { key: "appointments", label: t.appointments }, { key: "profile", label: t.profile }];
  return (
    <Guard locale={locale} user={user} loading={loading}>
      {user && (
        <>
          <AccountHeader locale={locale} user={user} title={t.account} tabs={tabs} tab={tab} setTab={setTab} />
          <div className="container-x py-10">
            {user.role === "supplier" && <Link href={`/${locale}/supplier`} className="btn-gold mb-6">{t.supplierPortal}</Link>}
            {user.role === "tailor" && <Link href={`/${locale}/tailor`} className="btn-gold mb-6">{t.tailorPortal}</Link>}
            {tab === "orders" && <Orders locale={locale} />}
            {tab === "measurements" && <Measurements locale={locale} />}
            {tab === "appointments" && <Appointments locale={locale} />}
            {tab === "profile" && <ProfileForm locale={locale} user={user} onSaved={reload} />}
          </div>
        </>
      )}
    </Guard>
  );
}

function Orders({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  // The list view has no review flag; the detail endpoint does.
  const expand = async (n: string) => {
    if (open === n) { setOpen(null); return; }
    setOpen(n);
    const r = await api<{ data: Order }>(`orders/me/${n}`).catch(() => null);
    if (r) setOrders((list) => list?.map((o) => (o.orderNumber === n ? r.data : o)) || null);
  };
  useEffect(() => { api<{ data: Order[] }>("orders/me?pageSize=50").then((r) => setOrders(r.data)).catch(() => setOrders([])); }, []);
  if (!orders) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  if (!orders.length) return <p className="py-12 text-center text-muted">{t.noResults} — <Link href={`/${locale}/design-your-thobe`} className="font-bold text-gold-700">{t.designThobe}</Link></p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full text-sm">
        <thead className="bg-sand text-start text-navy-900"><tr>{[t.orderNumber, t.date, t.status, t.payment, t.total, ""].map((h, i) => <th key={i} className="px-4 py-3 text-start">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {orders.map((o) => (
            <Fragment key={o.orderNumber}>
            <tr className={o.tailorShop ? "cursor-pointer hover:bg-sand/50" : ""} onClick={() => o.tailorShop && expand(o.orderNumber)} aria-expanded={o.tailorShop ? open === o.orderNumber : undefined}>
              <td className="px-4 py-3 font-bold" dir="ltr">{o.tailorShop && <span className="me-1 text-gold-600">{open === o.orderNumber ? "▾" : "▸"}</span>}{o.orderNumber}</td>
              <td className="px-4 py-3">{formatDate(o.createdAt, locale)}</td>
              <td className="px-4 py-3">{o.productionStage ? <span className="inline-block rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-bold text-gold-700">{stageLabel(o.productionStage, locale)}</span> : <StatusBadge status={o.orderStatus} locale={locale} />}</td>
              <td className="px-4 py-3"><StatusBadge status={o.paymentStatus} locale={locale} /></td>
              <td className="px-4 py-3 font-bold">{formatPrice(o.total, locale)}</td>
              <td className="px-4 py-3">{o.paymentUrl && o.paymentStatus !== "paid" ? <a href={o.paymentUrl} className="text-xs font-bold text-gold-700" onClick={(e) => e.stopPropagation()}>{t.payment} →</a> : null}</td>
            </tr>
            {open === o.orderNumber && (
              <tr><td colSpan={6} className="bg-ivory px-4 py-6 sm:px-8">
                <OrderTracking locale={locale} order={o} onChange={(u) => setOrders((list) => list?.map((x) => (x.orderNumber === o.orderNumber ? { ...x, ...u } : x)) || null)} />
              </td></tr>
            )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Measurements({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [list, setList] = useState<Profile[] | null>(null);
  const [editing, setEditing] = useState<Partial<Profile> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = () => api<{ data: Profile[] }>("measurement-profiles").then((r) => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = { label: fd.get("label"), unit: fd.get("unit"), fitPreference: fd.get("fitPreference"), notes: fd.get("notes") || null, isDefault: fd.get("isDefault") === "on" };
    for (const k of FIELDS) { const v = fd.get(k); body[k] = v === "" || v === null ? null : Number(v); }
    try {
      if (editing?.documentId) await api(`measurement-profiles/${editing.documentId}`, { method: "PUT", body });
      else await api("measurement-profiles", { body });
      setEditing(null); setError(null); load();
    } catch (err) { setError((err as Error).message); }
  };

  if (!list) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  if (editing) return (
    <form onSubmit={save} className="card space-y-6 p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <label><span className="label">{t.label}</span><input name="label" required maxLength={80} defaultValue={(editing.label as string) || ""} className="input" /></label>
        <label><span className="label">cm / inch</span><select name="unit" defaultValue={(editing.unit as string) || "cm"} className="input"><option value="cm">cm</option><option value="inch">inch</option></select></label>
        <label><span className="label">Fit</span><select name="fitPreference" defaultValue={(editing.fitPreference as string) || "regular"} className="input"><option value="slim">Slim</option><option value="regular">Regular</option><option value="relaxed">Relaxed</option></select></label>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {FIELDS.map((k) => <label key={k}><span className="label text-xs">{FIELD_LABELS[k][locale === "ar" ? 0 : 1]}</span><input name={k} type="number" step="0.5" min="0" max="300" defaultValue={(editing[k] as number) ?? ""} className="input" dir="ltr" /></label>)}
      </div>
      <label className="block"><span className="label">{t.notes}</span><textarea name="notes" rows={2} maxLength={1000} defaultValue={(editing.notes as string) || ""} className="input" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isDefault" defaultChecked={!!editing.isDefault} className="accent-navy-900" /> Default</label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3"><button className="btn-navy">{t.save}</button><button type="button" className="btn-outline" onClick={() => setEditing(null)}>{t.cancel}</button></div>
    </form>
  );
  return (
    <div className="space-y-4">
      <button className="btn-gold" onClick={() => setEditing({})}>+ {t.newProfile}</button>
      {!list.length && <p className="text-muted">{t.noProfiles}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => (
          <div key={p.documentId} className="card p-5">
            <div className="flex items-center justify-between"><h3 className="font-bold text-navy-900">{p.label}</h3>{p.isDefault && <span className="chip border-gold-500 text-gold-700">✓</span>}</div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {FIELDS.filter((k) => p[k]).slice(0, 6).map((k) => <div key={k} className="flex justify-between"><dt className="text-muted">{FIELD_LABELS[k][locale === "ar" ? 0 : 1]}</dt><dd className="font-bold">{String(p[k])}</dd></div>)}
            </dl>
            <div className="mt-4 flex gap-4 text-sm font-bold">
              <button className="text-navy-900" onClick={() => setEditing(p)}>{t.edit}</button>
              <button className="text-danger" onClick={async () => { await api(`measurement-profiles/${p.documentId}`, { method: "DELETE" }); load(); }}>{t.delete}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Appointments({ locale }: { locale: Locale }) {
  const t = getDict(locale) as Record<string, string>;
  const [list, setList] = useState<Appt[] | null>(null);
  useEffect(() => { api<{ data: Appt[] }>("appointments/me").then((r) => setList(r.data)).catch(() => setList([])); }, []);
  if (!list) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  if (!list.length) return <p className="py-12 text-center text-muted">{t.noResults} — <Link href={`/${locale}/services`} className="font-bold text-gold-700">{t.bookConsultation}</Link></p>;
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
      {list.map((a) => (
        <li key={a.documentId} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <div><b className="text-navy-900">{t[a.appointmentType]}</b>{(a.tailorShop?.name || a.service?.title) && <span className="text-muted"> · {a.tailorShop?.name || a.service?.title}</span>}<p className="text-muted">{formatDate(a.preferredDate, locale, true)}</p></div>
          <StatusBadge status={a.appointmentStatus} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

function ProfileForm({ locale, user, onSaved }: { locale: Locale; user: SessionUser; onSaved: () => void }) {
  const t = getDict(locale);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form className="card max-w-lg space-y-4 p-6" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try { await api("account/me", { method: "PUT", body: { fullName: fd.get("fullName"), phone: fd.get("phone") || null, preferredLocale: fd.get("preferredLocale") } }); setMsg(t.saved); onSaved(); }
      catch (err) { setMsg((err as Error).message); }
    }}>
      <p className="text-sm text-muted">{user.email}</p>
      <label className="block"><span className="label">{t.fullName}</span><input name="fullName" defaultValue={user.fullName || ""} className="input" /></label>
      <label className="block"><span className="label">{t.phone}</span><input name="phone" dir="ltr" defaultValue={user.phone || ""} className="input" /></label>
      <label className="block"><span className="label">Language</span><select name="preferredLocale" defaultValue={user.preferredLocale || locale} className="input"><option value="ar">العربية</option><option value="en">English</option></select></label>
      {msg && <p className="text-sm text-success">{msg}</p>}
      <button className="btn-navy">{t.save}</button>
    </form>
  );
}
