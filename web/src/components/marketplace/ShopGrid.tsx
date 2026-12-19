"use client";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { mk, type ShopCard } from "@/lib/marketplace";
import CmsImage from "../CmsImage";
import Stars from "./Stars";
import { IconPin } from "../Icons";

/** Marketplace shop cards with a "compare up to 3" tray. */
export default function ShopGrid({ locale, shops }: { locale: Locale; shops: ShopCard[] }) {
  const m = mk(locale);
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 3 ? [...p, id] : p));
  const chosen = shops.filter((s) => picked.includes(s.documentId));

  if (!shops.length) return <p className="py-16 text-center text-muted">{m.noShops}</p>;
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((s) => (
          <article key={s.documentId} className={`card relative flex flex-col overflow-hidden transition ${picked.includes(s.documentId) ? "ring-2 ring-gold-500" : ""}`}>
            <div className="relative h-32 bg-pattern">
              {s.coverImage && <CmsImage media={s.coverImage} alt="" className="object-cover" />}
              {s.isVerified && <span className="absolute end-3 top-3 rounded-full bg-gold-500 px-2.5 py-1 text-[11px] font-bold text-navy-950">✓ {m.verified}</span>}
              {s.logo && <span className="absolute -bottom-6 start-5 size-14 overflow-hidden rounded-xl border-2 border-white bg-white shadow"><CmsImage media={s.logo} alt="" sizes="56px" className="object-cover" /></span>}
            </div>
            <div className="flex flex-1 flex-col gap-3 p-5 pt-8">
              <div>
                <h3 className="text-lg font-extrabold text-navy-900">{s.name}</h3>
                {(s.district || s.city) && <p className="mt-0.5 flex items-center gap-1 text-sm text-muted"><IconPin className="size-4 text-gold-600" />{[s.city, s.district].filter(Boolean).join(locale === "ar" ? "، " : ", ")}</p>}
              </div>
              <p className="flex items-center gap-2 text-sm">
                {s.rating ? <><Stars value={s.rating} /><b>{s.rating.toFixed(1)}</b><span className="text-muted">({s.reviewCount} {m.reviews})</span></> : <span className="text-muted">{m.noReviews}</span>}
              </p>
              {s.specialties.length ? <div className="flex flex-wrap gap-1.5">{s.specialties.slice(0, 4).map((x) => <span key={x} className="chip text-xs">{x}</span>)}</div> : null}
              <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-xs">
                <div><dt className="text-muted">{m.from}</dt><dd className="text-base font-extrabold text-gold-700">{formatPrice(s.tailoringPrice, locale)}</dd></div>
                <div><dt className="text-muted">{m.leadTime}</dt><dd className="text-base font-extrabold text-navy-900">{s.leadTimeDays} {m.days}</dd></div>
                <div><dt className="text-muted">{m.est}</dt><dd className="text-base font-extrabold text-navy-900">{s.establishedYear || "—"}</dd></div>
              </dl>
              <div className="flex items-center gap-2">
                <Link href={`/${locale}/tailors-in-madinah/${s.slug}`} className="btn-outline flex-1 px-3 py-2 text-sm">{m.viewShop}</Link>
                {s.acceptsOnlineOrders && <Link href={`/${locale}/design-your-thobe?shop=${encodeURIComponent(s.slug)}`} className="btn-gold flex-1 px-3 py-2 text-sm">{m.orderHere}</Link>}
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                <input type="checkbox" className="accent-navy-900" checked={picked.includes(s.documentId)} onChange={() => toggle(s.documentId)}
                  disabled={!picked.includes(s.documentId) && picked.length >= 3} />{m.compare}
              </label>
            </div>
          </article>
        ))}
      </div>

      {picked.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold-500/40 bg-navy-900 text-ivory shadow-2xl">
          <div className="container-x flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <span>{chosen.map((s) => s.name).join(" · ")} <span className="text-ivory/60">({picked.length}/3)</span></span>
            <div className="flex gap-2">
              <button className="btn-outline-gold py-2" onClick={() => { setPicked([]); setOpen(false); }}>{m.clear}</button>
              <button className="btn-gold py-2" disabled={picked.length < 2} onClick={() => setOpen(true)}>{m.compareSelected}</button>
            </div>
          </div>
        </div>
      )}

      {open && chosen.length >= 2 && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/70 p-4" role="dialog" aria-modal="true" aria-label={m.compareSelected} onClick={() => setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-2xl bg-ivory p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-extrabold text-navy-900">{m.compareSelected}</h2><button className="text-2xl text-muted" aria-label="close" onClick={() => setOpen(false)}>×</button></div>
            <table className="w-full text-sm">
              <thead><tr><th />{chosen.map((s) => <th key={s.documentId} className="p-3 text-start text-navy-900">{s.name}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {([
                  [m.from, (s: ShopCard) => formatPrice(s.tailoringPrice, locale), "tailoringPrice"],
                  [m.leadTime, (s: ShopCard) => `${s.leadTimeDays} ${m.days}`, "leadTimeDays"],
                  [m.rating, (s: ShopCard) => (s.rating ? `${s.rating.toFixed(1)} (${s.reviewCount})` : "—"), null],
                  [m.completed, (s: ShopCard) => String(s.completedOrders), null],
                  [m.est, (s: ShopCard) => String(s.establishedYear || "—"), null],
                  [m.city, (s: ShopCard) => s.city || "—", null],
                  [m.specialty, (s: ShopCard) => s.specialties.join("، ") || "—", null],
                  [m.verified, (s: ShopCard) => (s.isVerified ? "✓" : "—"), null],
                ] as [string, (s: ShopCard) => string, "tailoringPrice" | "leadTimeDays" | null][]).map(([label, fn, best]) => {
                  const min = best ? Math.min(...chosen.map((s) => s[best])) : null;
                  return (
                    <tr key={label}>
                      <th className="p-3 text-start font-bold text-muted">{label}</th>
                      {chosen.map((s) => <td key={s.documentId} className={`p-3 ${best && s[best] === min ? "font-extrabold text-success" : ""}`}>{fn(s)}</td>)}
                    </tr>
                  );
                })}
                <tr><th />{chosen.map((s) => <td key={s.documentId} className="p-3">{s.acceptsOnlineOrders && <Link href={`/${locale}/design-your-thobe?shop=${encodeURIComponent(s.slug)}`} className="btn-gold px-3 py-2 text-xs">{m.orderHere}</Link>}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
