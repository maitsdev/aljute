"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { formatPrice, formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useSession } from "../useSession";
import { Guard, AccountHeader, StatusBadge } from "./Shell";
import Upload, { type UploadedMedia } from "./Upload";

type Fabric = {
  documentId: string; name: string; slug: string; code?: string | null; description?: string | null; season: string; composition?: string | null; color?: string | null;
  colorHex?: string | null; pattern?: string; weightGsm?: number | null; originCountry?: string | null; pricePerMeter: number; metersPerThobe: number; stockMeters: number;
  isAvailable: boolean; isCustomizable: boolean; sellByMeter: boolean; images?: UploadedMedia[] | null; swatch?: UploadedMedia | null; moderationStatus: string; reviewNote?: string | null; isLive: boolean;
};
type Sales = { summary: { currency: string; orders: number; unitsSold: number; metersSold: number; grossSales: number; commissionRate: number; commission: number; netPayout: number }; byFabric: { name: string; units: number; meters: number; gross: number }[]; recent: { orderNumber: string; paidAt: string; fabric: string; quantity: number; meters: number; amount: number; orderStatus: string }[] };
type Brand = { name: string; slug: string; tagline?: string | null; country?: string | null; website?: string | null; contactEmail?: string | null; contactPhone?: string | null; logo?: UploadedMedia | null; coverImage?: UploadedMedia | null; moderationStatus: string; reviewNote?: string | null; isLive: boolean };

export default function Supplier({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { user, loading } = useSession();
  const [tab, setTab] = useState("sales");
  return (
    <Guard locale={locale} user={user} loading={loading} role="supplier">
      {user && (
        <>
          <AccountHeader locale={locale} user={user} title={t.supplierPortal} tab={tab} setTab={setTab}
            tabs={[{ key: "sales", label: t.sales }, { key: "fabrics", label: t.fabrics }, { key: "brand", label: t.brand_ }]} />
          <div className="container-x py-10">
            {user.fabricBrand && user.fabricBrand.moderationStatus !== "approved" && (
              <div className="mb-6 rounded-xl border border-gold-200 bg-gold-100 p-4 text-sm">
                <StatusBadge status={user.fabricBrand.moderationStatus} locale={locale} review /> <span className="ms-2">{user.fabricBrand.name}</span>
                {user.fabricBrand.reviewNote && <p className="mt-2 text-muted">{user.fabricBrand.reviewNote}</p>}
              </div>
            )}
            {tab === "sales" && <SalesView locale={locale} />}
            {tab === "fabrics" && <Fabrics locale={locale} />}
            {tab === "brand" && <BrandForm locale={locale} />}
          </div>
        </>
      )}
    </Guard>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="card p-5"><p className="text-xs text-muted">{label}</p><p className="mt-1 text-2xl font-extrabold text-navy-900">{value}</p></div>;
}

function SalesView({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const [sales, setSales] = useState<Sales | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<{ data: Sales }>("supplier/sales").then((r) => setSales(r.data)).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="text-danger">{error}</p>;
  if (!sales) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  const s = sales.summary;
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label={t.grossSales} value={formatPrice(s.grossSales, locale)} />
        <Kpi label={`${t.commission} (${s.commissionRate}%)`} value={formatPrice(s.commission, locale)} />
        <Kpi label={t.netPayout} value={formatPrice(s.netPayout, locale)} />
        <Kpi label={`${t.unitsSold} / ${t.metersSold}`} value={`${s.unitsSold} / ${s.metersSold}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-extrabold text-navy-900">{t.fabrics}</h2>
          {!sales.byFabric.length && <p className="text-sm text-muted">{t.noResults}</p>}
          <ul className="space-y-3">
            {sales.byFabric.map((f) => {
              const pct = s.grossSales ? Math.round((f.gross / s.grossSales) * 100) : 0;
              return <li key={f.name} className="text-sm"><div className="flex justify-between"><span className="font-bold">{f.name}</span><span>{formatPrice(f.gross, locale)}</span></div><div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-gold-500" style={{ width: `${pct}%` }} /></div></li>;
            })}
          </ul>
        </div>
        <div className="card overflow-x-auto p-5">
          <h2 className="mb-4 font-extrabold text-navy-900">{t.orders}</h2>
          <table className="w-full text-xs"><tbody className="divide-y divide-line">
            {sales.recent.map((r, i) => <tr key={i}><td className="py-2" dir="ltr">{r.orderNumber}</td><td>{formatDate(r.paidAt, locale)}</td><td>{r.fabric}</td><td>{r.quantity}</td><td className="font-bold">{formatPrice(r.amount, locale)}</td></tr>)}
          </tbody></table>
          {!sales.recent.length && <p className="text-sm text-muted">{t.noResults}</p>}
        </div>
      </div>
    </div>
  );
}

const EMPTY: Partial<Fabric> = { season: "all_season", pattern: "plain", metersPerThobe: 3.5, stockMeters: 0, isAvailable: true, isCustomizable: true, sellByMeter: false };

function Fabrics({ locale }: { locale: Locale }) {
  const t = getDict(locale) as Record<string, string>;
  const [list, setList] = useState<Fabric[] | null>(null);
  const [editing, setEditing] = useState<Partial<Fabric> | null>(null);
  const load = () => api<{ data: Fabric[] }>(`supplier/fabrics?locale=ar`).then((r) => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);  

  if (editing) return <FabricForm locale={locale} initial={editing} onDone={() => { setEditing(null); load(); }} />;
  if (!list) return <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  return (
    <div className="space-y-4">
      <button className="btn-gold" onClick={() => setEditing(EMPTY)}>+ {t.newFabric}</button>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="bg-sand"><tr>{["", t.fabrics, t.pricePerMeter, t.stockMeters, t.status, t.available, ""].map((h, i) => <th key={i} className="px-4 py-3 text-start">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((f) => (
              <tr key={f.documentId}>
                <td className="px-4 py-2"><span className="relative block size-10 overflow-hidden rounded" style={{ background: f.colorHex || "#F3ECDF" }}>{f.images?.[0] && <Image src={mediaUrl(f.images[0].url)!} alt="" fill sizes="40px" className="object-cover" />}</span></td>
                <td className="px-4 py-2"><b>{f.name}</b><span className="block text-xs text-muted">{f.code}</span></td>
                <td className="px-4 py-2">{formatPrice(f.pricePerMeter, locale)}</td>
                <td className="px-4 py-2"><input type="number" min={0} defaultValue={f.stockMeters} className="input w-24 py-1.5" onBlur={(e) => api(`supplier/fabrics/${f.documentId}/availability`, { method: "PATCH", body: { stockMeters: Number(e.target.value) } })} /></td>
                <td className="px-4 py-2 space-x-1"><StatusBadge status={f.moderationStatus} locale={locale} review />{f.isLive && <StatusBadge status="live" locale={locale} />}</td>
                <td className="px-4 py-2"><input type="checkbox" defaultChecked={f.isAvailable} className="size-4 accent-navy-900" onChange={(e) => api(`supplier/fabrics/${f.documentId}/availability`, { method: "PATCH", body: { isAvailable: e.target.checked } })} /></td>
                <td className="px-4 py-2 whitespace-nowrap">
                  <button className="font-bold text-navy-900" onClick={() => setEditing(f)}>{t.edit}</button>
                  {f.isLive && <Link href={`/${locale}/fabrics/${f.slug}`} className="ms-3 text-gold-700">↗</Link>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="p-8 text-center text-muted">{t.noResults}</p>}
      </div>
    </div>
  );
}

function FabricForm({ locale, initial, onDone }: { locale: Locale; initial: Partial<Fabric>; onDone: () => void }) {
  const t = getDict(locale) as Record<string, string>;
  const [images, setImages] = useState<UploadedMedia[]>(initial.images || []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const num = (k: string) => (fd.get(k) === "" ? null : Number(fd.get(k)));
    const body = {
      name: fd.get("name"), code: fd.get("code") || null, description: fd.get("description") || null, season: fd.get("season"), pattern: fd.get("pattern"),
      composition: fd.get("composition") || null, color: fd.get("color") || null, colorHex: fd.get("colorHex") || null, originCountry: fd.get("originCountry") || null,
      weightGsm: num("weightGsm"), pricePerMeter: num("pricePerMeter"), metersPerThobe: num("metersPerThobe"), stockMeters: num("stockMeters") ?? 0,
      isAvailable: fd.get("isAvailable") === "on", isCustomizable: fd.get("isCustomizable") === "on", sellByMeter: fd.get("sellByMeter") === "on",
      images: images.map((m) => m.id),
    };
    setBusy(true); setError(null);
    try {
      if (initial.documentId) await api(`supplier/fabrics/${initial.documentId}?locale=ar`, { method: "PUT", body });
      else await api(`supplier/fabrics?locale=ar`, { body });
      onDone();
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-6 p-6">
      <h2 className="text-xl font-extrabold text-navy-900">{initial.documentId ? initial.name : t.newFabric}</h2>
      {initial.reviewNote && <p className="rounded-lg bg-gold-100 p-3 text-sm">{initial.reviewNote}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FabricInput initial={initial} name="name" label={t.name} required maxLength={120} />
        <FabricInput initial={initial} name="code" label={t.code} maxLength={60} />
        <FabricInput initial={initial} name="pricePerMeter" label={`${t.pricePerMeter} (SAR)`} type="number" step="0.01" min="0.01" required dir="ltr" />
        <label className="block"><span className="label">{t.season}</span><select name="season" defaultValue={initial.season} className="input"><option value="summer">{t.summer}</option><option value="winter">{t.winter}</option><option value="all_season">{t.all_season}</option></select></label>
        <label className="block"><span className="label">Pattern</span><select name="pattern" defaultValue={initial.pattern} className="input">{["plain", "striped", "textured", "checked", "twill", "other"].map((p) => <option key={p}>{p}</option>)}</select></label>
        <FabricInput initial={initial} name="color" label={t.color} maxLength={60} />
        <label className="block"><span className="label">HEX</span><input name="colorHex" type="text" pattern="#[0-9A-Fa-f]{6}" placeholder="#FFFFFF" defaultValue={initial.colorHex || ""} className="input" dir="ltr" /></label>
        <FabricInput initial={initial} name="composition" label={t.composition} maxLength={120} />
        <FabricInput initial={initial} name="originCountry" label={t.origin} maxLength={80} />
        <FabricInput initial={initial} name="weightGsm" label={`${t.weight} (g/m²)`} type="number" min="0" dir="ltr" />
        <FabricInput initial={initial} name="metersPerThobe" label="m / thobe" type="number" step="0.1" min="0" max="10" dir="ltr" />
        <FabricInput initial={initial} name="stockMeters" label={t.stockMeters} type="number" min="0" dir="ltr" />
      </div>
      <label className="block"><span className="label">{t.notes}</span><textarea name="description" rows={3} maxLength={3000} defaultValue={initial.description || ""} className="input" /></label>
      <Upload label={t.images} value={images} onChange={setImages} multiple />
      <div className="flex flex-wrap gap-6 text-sm">
        {(["isAvailable", "isCustomizable", "sellByMeter"] as const).map((k) => <label key={k} className="flex items-center gap-2"><input type="checkbox" name={k} defaultChecked={!!initial[k]} className="accent-navy-900" />{k === "isAvailable" ? t.available : k === "isCustomizable" ? t.designThobe : t.buyFabric}</label>)}
      </div>
      <p className="text-xs text-muted">{locale === "ar" ? "تُراجع التعديلات من فريق نسيج الجوت قبل نشرها." : "Changes are reviewed by Naseej Al Jute before going live."}</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-3"><button className="btn-navy" disabled={busy}>{t.save}</button><button type="button" className="btn-outline" onClick={onDone}>{t.cancel}</button></div>
    </form>
  );
}

function FabricInput({ initial, name, label, type = "text", ...rest }: { initial: Partial<Fabric>; name: keyof Fabric; label: string; type?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block"><span className="label">{label}</span><input name={name} type={type} defaultValue={(initial[name] as string | number | undefined) ?? ""} className="input" {...rest} /></label>;
}

function BrandForm({ locale }: { locale: Locale }) {
  const t = getDict(locale) as Record<string, string>;
  const [brand, setBrand] = useState<Brand | null>(null);
  const [logo, setLogo] = useState<UploadedMedia[]>([]);
  const [cover, setCover] = useState<UploadedMedia[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    api<{ data: Brand }>(`supplier/brand?locale=ar`).then((r) => { setBrand(r.data); setLogo(r.data.logo ? [r.data.logo] : []); setCover(r.data.coverImage ? [r.data.coverImage] : []); }).catch((e) => setMsg(e.message));
  }, [locale]);
  if (!brand) return msg ? <p className="text-danger">{msg}</p> : <div className="h-40 animate-pulse rounded-xl bg-sand" />;
  return (
    <form className="card max-w-2xl space-y-4 p-6" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      try {
        await api(`supplier/brand?locale=ar`, { method: "PUT", body: { tagline: fd.get("tagline") || null, country: fd.get("country") || null, website: fd.get("website") || null, contactEmail: fd.get("contactEmail") || null, contactPhone: fd.get("contactPhone") || null, logo: logo[0]?.id ?? null, coverImage: cover[0]?.id ?? null } });
        setMsg(t.saved);
      } catch (err) { setMsg((err as Error).message); }
    }}>
      <div className="flex items-center gap-3"><h2 className="text-xl font-extrabold text-navy-900">{brand.name}</h2><StatusBadge status={brand.moderationStatus} locale={locale} review />{brand.isLive && <StatusBadge status="live" locale={locale} />}</div>
      <label className="block"><span className="label">Tagline</span><input name="tagline" maxLength={160} defaultValue={brand.tagline || ""} className="input" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="label">{t.origin}</span><input name="country" defaultValue={brand.country || ""} className="input" /></label>
        <label className="block"><span className="label">Website</span><input name="website" type="url" dir="ltr" defaultValue={brand.website || ""} className="input" /></label>
        <label className="block"><span className="label">{t.email}</span><input name="contactEmail" type="email" dir="ltr" defaultValue={brand.contactEmail || ""} className="input" /></label>
        <label className="block"><span className="label">{t.phone}</span><input name="contactPhone" dir="ltr" defaultValue={brand.contactPhone || ""} className="input" /></label>
      </div>
      <div className="flex flex-wrap gap-8"><Upload label="Logo" value={logo} onChange={setLogo} /><Upload label="Cover" value={cover} onChange={setCover} /></div>
      {msg && <p className="text-sm text-success">{msg}</p>}
      <button className="btn-navy">{t.save}</button>
    </form>
  );
}
