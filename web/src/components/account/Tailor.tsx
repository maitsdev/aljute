"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { useSession } from "../useSession";
import { Guard, AccountHeader, StatusBadge } from "./Shell";
import Upload, { type UploadedMedia } from "./Upload";
import ShopOrders from "../marketplace/ShopOrders";
import { mk } from "@/lib/marketplace";

type Hours = { day: string; isClosed?: boolean; opensAt?: string | null; closesAt?: string | null; opensAt2?: string | null; closesAt2?: string | null };
type Shop = {
  name: string; slug: string; shortDescription?: string | null; phone?: string | null; whatsapp?: string | null; email?: string | null; website?: string | null; priceRange?: string;
  address?: { line1?: string | null; district?: string | null; city?: string | null } | null; geo?: { latitude?: number | null; longitude?: number | null; googleMapsUrl?: string | null } | null;
  openingHours?: Hours[]; logo?: UploadedMedia | null; coverImage?: UploadedMedia | null; gallery?: UploadedMedia[] | null; moderationStatus: string; reviewNote?: string | null; isLive: boolean;
  acceptsOnlineOrders?: boolean | null; tailoringPrice?: number | null; leadTimeDays?: number | null; establishedYear?: number | null; payoutIban?: string | null;
};
type Appt = { documentId: string; appointmentType: string; appointmentStatus: string; preferredDate: string; name: string; phone: string; notes?: string | null };

const DAYS = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];
const DAY_AR: Record<string, string> = { saturday: "السبت", sunday: "الأحد", monday: "الإثنين", tuesday: "الثلاثاء", wednesday: "الأربعاء", thursday: "الخميس", friday: "الجمعة" };

export default function Tailor({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { user, loading } = useSession();
  const m = mk(locale);
  const [tab, setTab] = useState("orders");
  return (
    <Guard locale={locale} user={user} loading={loading} role="tailor">
      {user && (
        <>
          <AccountHeader locale={locale} user={user} title={t.tailorPortal} tab={tab} setTab={setTab} tabs={[{ key: "orders", label: m.orders }, { key: "appointments", label: t.appointments }, { key: "shop", label: t.tailor }]} />
          <div className="container-x py-10">{tab === "orders" ? <ShopOrders locale={locale} /> : tab === "appointments" ? <Appointments locale={locale} /> : <ShopForm locale={locale} />}</div>
        </>
      )}
    </Guard>
  );
}

function Appointments({ locale }: { locale: Locale }) {
  const t = getDict(locale) as Record<string, string>;
  const [list, setList] = useState<Appt[] | null>(null);
  const load = () => api<{ data: Appt[] }>("tailor/appointments").then((r) => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  if (!list) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  if (!list.length) return <p className="py-12 text-center text-muted">{t.noResults}</p>;
  const set = async (id: string, appointmentStatus: string) => { await api(`tailor/appointments/${id}`, { method: "PATCH", body: { appointmentStatus } }); load(); };
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
      {list.map((a) => (
        <li key={a.documentId} className="flex flex-wrap items-center justify-between gap-4 p-5 text-sm">
          <div>
            <p><b className="text-navy-900">{a.name}</b> · <a dir="ltr" href={`tel:${a.phone}`} className="text-gold-700">{a.phone}</a></p>
            <p className="text-muted">{t[a.appointmentType]} · {formatDate(a.preferredDate, locale, true)}</p>
            {a.notes && <p className="mt-1 text-xs text-muted">{a.notes}</p>}
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={a.appointmentStatus} locale={locale} />
            {a.appointmentStatus === "requested" && <button className="btn-navy px-4 py-1.5 text-xs" onClick={() => set(a.documentId, "confirmed")}>✓</button>}
            {["requested", "confirmed"].includes(a.appointmentStatus) && <button className="btn-outline px-4 py-1.5 text-xs" onClick={() => set(a.documentId, a.appointmentStatus === "confirmed" ? "completed" : "cancelled")}>{a.appointmentStatus === "confirmed" ? "✓✓" : "✕"}</button>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ShopForm({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const m = mk(locale);
  const [shop, setShop] = useState<Shop | null>(null);
  const [hours, setHours] = useState<Hours[]>([]);
  const [logo, setLogo] = useState<UploadedMedia[]>([]);
  const [cover, setCover] = useState<UploadedMedia[]>([]);
  const [gallery, setGallery] = useState<UploadedMedia[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    api<{ data: Shop }>(`tailor/shop?locale=ar`).then(({ data }) => {
      setShop(data); setLogo(data.logo ? [data.logo] : []); setCover(data.coverImage ? [data.coverImage] : []); setGallery(data.gallery || []);
      setHours(DAYS.map((d) => data.openingHours?.find((h) => h.day === d) || { day: d, isClosed: d === "friday", opensAt: "09:00", closesAt: "13:00", opensAt2: "17:00", closesAt2: "23:00" }));
    }).catch((e) => setMsg(e.message));
  }, [locale]);
  if (!shop) return msg ? <p className="text-danger">{msg}</p> : <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  const hh = (v?: string | null) => (v ? v.slice(0, 5) : "");
  const setH = (i: number, k: keyof Hours, v: string | boolean) => setHours((list) => list.map((h, n) => (n === i ? { ...h, [k]: v } : h)));

  return (
    <form className="card space-y-6 p-6" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const lat = fd.get("latitude"); const lng = fd.get("longitude");
      const num = (k: string) => (fd.get(k) === "" || fd.get(k) === null ? null : Number(fd.get(k)));
      const iban = String(fd.get("payoutIban") || "").trim();
      try {
        await api(`tailor/shop?locale=ar`, { method: "PUT", body: {
          shortDescription: fd.get("shortDescription") || null, phone: fd.get("phone") || null, whatsapp: fd.get("whatsapp") || null, email: fd.get("email") || null,
          website: fd.get("website") || null, priceRange: fd.get("priceRange"),
          address: { line1: fd.get("line1") || null, district: fd.get("district") || null, city: fd.get("city") || null },
          geo: { latitude: lat ? Number(lat) : undefined, longitude: lng ? Number(lng) : undefined, googleMapsUrl: fd.get("googleMapsUrl") || null },
          openingHours: hours.map((h) => ({ day: h.day, isClosed: !!h.isClosed, opensAt: hh(h.opensAt) || undefined, closesAt: hh(h.closesAt) || undefined, opensAt2: hh(h.opensAt2) || undefined, closesAt2: hh(h.closesAt2) || undefined })),
          acceptsOnlineOrders: fd.get("acceptsOnlineOrders") === "on", tailoringPrice: num("tailoringPrice"), leadTimeDays: num("leadTimeDays"), establishedYear: num("establishedYear"),
          // The IBAN comes back masked; only send it when the owner typed a new one.
          ...(iban && iban !== shop.payoutIban ? { payoutIban: iban } : {}),
          logo: logo[0]?.id ?? null, coverImage: cover[0]?.id ?? null, gallery: gallery.map((g) => g.id),
        } });
        setMsg(t.saved);
      } catch (err) { setMsg((err as Error).message); }
    }}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-extrabold text-navy-900">{shop.name}</h2>
        <StatusBadge status={shop.moderationStatus} locale={locale} review />{shop.isLive && <><StatusBadge status="live" locale={locale} /><Link href={`/${locale}/tailors-in-madinah/${shop.slug}`} className="text-sm text-gold-700">↗</Link></>}
      </div>
      {shop.reviewNote && <p className="rounded-lg bg-gold-100 p-3 text-sm">{shop.reviewNote}</p>}
      <fieldset className="rounded-xl border border-gold-200 bg-gold-100/40 p-4">
        <legend className="px-2 text-sm font-extrabold text-navy-900">{m.marketplaceSettings}</legend>
        <label className="mb-4 flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="acceptsOnlineOrders" defaultChecked={shop.acceptsOnlineOrders !== false} className="accent-navy-900" />{m.acceptsOrders}</label>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label><span className="label">{m.tailoringPrice}</span><input name="tailoringPrice" type="number" min="0" step="1" dir="ltr" defaultValue={shop.tailoringPrice ?? ""} className="input" /></label>
          <label><span className="label">{m.leadTimeDays}</span><input name="leadTimeDays" type="number" min="1" max="90" dir="ltr" defaultValue={shop.leadTimeDays ?? 7} className="input" /></label>
          <label><span className="label">{m.establishedYear}</span><input name="establishedYear" type="number" min="1900" max={new Date().getFullYear()} dir="ltr" defaultValue={shop.establishedYear ?? ""} className="input" /></label>
          <label><span className="label">{m.payoutIban}</span><input name="payoutIban" dir="ltr" defaultValue={shop.payoutIban || ""} placeholder="SA00 0000 0000 0000 0000 0000" className="input" /><span className="mt-1 block text-[11px] text-muted">{m.ibanHint}</span></label>
        </div>
      </fieldset>
      <label className="block"><span className="label">{t.notes}</span><textarea name="shortDescription" maxLength={300} rows={3} defaultValue={shop.shortDescription || ""} className="input" /></label>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label><span className="label">{t.phone}</span><input name="phone" dir="ltr" defaultValue={shop.phone || ""} className="input" /></label>
        <label><span className="label">{t.whatsapp}</span><input name="whatsapp" dir="ltr" defaultValue={shop.whatsapp || ""} className="input" /></label>
        <label><span className="label">{t.email}</span><input name="email" type="email" dir="ltr" defaultValue={shop.email || ""} className="input" /></label>
        <label><span className="label">{t.address}</span><input name="line1" defaultValue={shop.address?.line1 || ""} className="input" /></label>
        <label><span className="label">{t.district}</span><input name="district" defaultValue={shop.address?.district || ""} className="input" /></label>
        <label><span className="label">{t.city}</span><input name="city" defaultValue={shop.address?.city || ""} className="input" /></label>
        <label><span className="label">Latitude</span><input name="latitude" type="number" step="any" dir="ltr" defaultValue={shop.geo?.latitude ?? ""} className="input" placeholder="24.4672" /></label>
        <label><span className="label">Longitude</span><input name="longitude" type="number" step="any" dir="ltr" defaultValue={shop.geo?.longitude ?? ""} className="input" placeholder="39.6111" /></label>
        <label><span className="label">Google Maps</span><input name="googleMapsUrl" type="url" dir="ltr" defaultValue={shop.geo?.googleMapsUrl || ""} className="input" /></label>
        <label><span className="label">Website</span><input name="website" type="url" dir="ltr" defaultValue={shop.website || ""} className="input" /></label>
        <label><span className="label">$</span><select name="priceRange" defaultValue={shop.priceRange || "mid"} className="input"><option value="budget">$</option><option value="mid">$$</option><option value="premium">$$$</option></select></label>
      </div>
      <fieldset>
        <legend className="label">{t.openingHours}</legend>
        <div className="space-y-2">
          {hours.map((h, i) => (
            <div key={h.day} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-24 font-bold">{locale === "ar" ? DAY_AR[h.day] : h.day}</span>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!h.isClosed} onChange={(e) => setH(i, "isClosed", e.target.checked)} className="accent-navy-900" />{t.closed}</label>
              {!h.isClosed && (["opensAt", "closesAt", "opensAt2", "closesAt2"] as const).map((k) => <input key={k} type="time" value={hh(h[k] as string)} onChange={(e) => setH(i, k, e.target.value)} className="input w-28 py-1.5" />)}
            </div>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-8"><Upload label="Logo" value={logo} onChange={setLogo} /><Upload label="Cover" value={cover} onChange={setCover} /><Upload label={t.images} value={gallery} onChange={setGallery} multiple /></div>
      <p className="text-xs text-muted">{locale === "ar" ? "تُراجع التعديلات من فريق نسيج الجوت قبل نشرها في الدليل." : "Changes are reviewed by Naseej Al Jute before going live in the directory."}</p>
      {msg && <p className="text-sm text-success">{msg}</p>}
      <button className="btn-navy">{t.save}</button>
    </form>
  );
}
