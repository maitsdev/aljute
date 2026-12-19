"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import type { Locale } from "@/lib/i18n";
import { formatDate, formatPrice } from "@/lib/format";
import { mk, stageLabel, escrowLabel, SHOP_STAGES, STAGES, type StageEntry } from "@/lib/marketplace";

type ShopOrder = {
  orderNumber: string; createdAt: string; customerName?: string | null; customerPhone?: string | null; productionStage: string; stageHistory: StageEntry[];
  paymentMethod: string; escrowStatus: string; shopPayout: number; deliveryMethod: string; shippingAddress?: Record<string, string> | null;
  measurementMethod: string; measurementSnapshot?: Record<string, string | number | null> | null; customerNotes?: string | null;
  amendmentStatus?: string | null; amendmentNotes?: string | null;
  items: { title: string; quantity: number; customization?: { choices?: { group?: string; label?: string; value?: string }[] } | null; notes?: string | null }[];
};
type Payouts = { held: number; released: number; cashOnDelivery: number; openOrders: number; completedOrders: number };

const MEASURE_KEYS = ["thobeLength", "shoulderWidth", "chest", "waist", "hips", "sleeveLength", "armhole", "bicep", "cuff", "neck", "frontLength", "backLength", "hemWidth", "height", "weight", "fitPreference", "unit"];

/** Tailor portal: production board for marketplace orders, with payout summary. */
export default function ShopOrders({ locale }: { locale: Locale }) {
  const m = mk(locale);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [orders, setOrders] = useState<ShopOrder[] | null>(null);
  const [payouts, setPayouts] = useState<Payouts | null>(null);
  const load = () => api<{ data: ShopOrder[]; meta: { payouts: Payouts } }>(`tailor/orders${filter === "open" ? "?stage=open" : ""}`)
    .then((r) => { setOrders(r.data); setPayouts(r.meta.payouts); }).catch(() => setOrders([]));
  useEffect(() => { load(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      {payouts && (
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {([[m.payoutHeld, formatPrice(payouts.held, locale)], [m.payoutReleased, formatPrice(payouts.released, locale)], [m.payoutCod, formatPrice(payouts.cashOnDelivery, locale)], [m.openOrders, String(payouts.openOrders)]] as const).map(([k, v]) => (
            <div key={k} className="card p-5"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 text-2xl font-extrabold text-navy-900">{v}</dd></div>
          ))}
        </dl>
      )}
      <div className="flex gap-2">
        {(["open", "all"] as const).map((f) => <button key={f} className={`chip ${filter === f ? "border-navy-900 bg-navy-900 text-ivory" : ""}`} onClick={() => setFilter(f)}>{f === "open" ? m.openOrders : m.allOrders}</button>)}
      </div>
      {!orders ? <div className="h-40 animate-pulse rounded-xl bg-sand" /> : !orders.length ? <p className="py-12 text-center text-muted">—</p> : (
        <ul className="space-y-4">{orders.map((o) => <OrderCard key={o.orderNumber} locale={locale} order={o} onSaved={load} />)}</ul>
      )}
    </div>
  );
}

function OrderCard({ locale, order: o, onSaved }: { locale: Locale; order: ShopOrder; onSaved: () => void }) {
  const m = mk(locale);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reworking = ["requested", "in_progress"].includes(o.amendmentStatus || "");
  const idx = STAGES.indexOf(o.productionStage as (typeof STAGES)[number]);
  const next = SHOP_STAGES.filter((s) => (reworking ? true : STAGES.indexOf(s) > idx) && (s !== "out_for_delivery" || o.deliveryMethod === "delivery"));
  const closed = ["completed", "cancelled"].includes(o.productionStage);
  const ms = o.measurementSnapshot;

  return (
    <li className="card overflow-hidden">
      <button className="flex w-full flex-wrap items-center justify-between gap-3 p-5 text-start" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <div>
          <p className="font-extrabold text-navy-900" dir="ltr">{o.orderNumber}</p>
          <p className="text-xs text-muted">{o.customerName} · {formatDate(o.createdAt, locale)} · {o.items.map((i) => `${i.quantity}× ${i.title}`).join("، ")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {reworking && <span className="rounded-full bg-danger/10 px-2.5 py-0.5 font-bold text-danger">{m.alterationOpen}</span>}
          <span className="rounded-full bg-gold-100 px-2.5 py-0.5 font-bold text-gold-700">{stageLabel(o.productionStage, locale)}</span>
          <span className="font-extrabold text-navy-900">{m.yourEarning}: {formatPrice(o.shopPayout, locale)}</span>
        </div>
      </button>
      {open && (
        <div className="grid gap-6 border-t border-line bg-ivory p-5 lg:grid-cols-2">
          <div className="space-y-4 text-sm">
            {reworking && <p className="rounded-lg bg-danger/5 p-3"><b>{m.alterationOpen}:</b> {o.amendmentNotes}</p>}
            {o.items.map((i, n) => (
              <div key={n}>
                <p className="font-bold text-navy-900">{i.quantity}× {i.title}</p>
                {i.customization?.choices?.length ? <ul className="mt-1 text-xs text-muted">{i.customization.choices.map((c, k) => <li key={k}>{c.group}: {c.label || c.value}</li>)}</ul> : null}
                {i.notes && <p className="text-xs">{i.notes}</p>}
              </div>
            ))}
            {o.customerNotes && <p className="text-xs"><b>{m.note.split(" (")[0]}:</b> {o.customerNotes}</p>}
            <div>
              <p className="label text-xs">{m.measurements}</p>
              {ms ? (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-3">
                  {MEASURE_KEYS.filter((k) => ms[k] !== null && ms[k] !== undefined && ms[k] !== "").map((k) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-bold" dir="ltr">{String(ms[k])}</dd></div>)}
                </dl>
              ) : <p className="text-xs text-muted">{m.noMeasurements}</p>}
            </div>
            <p className="text-xs text-muted">
              {o.customerPhone && <a dir="ltr" href={`tel:${o.customerPhone}`} className="font-bold text-gold-700">{o.customerPhone}</a>}
              {o.deliveryMethod === "delivery" && o.shippingAddress && <> · {[o.shippingAddress.city, o.shippingAddress.district, o.shippingAddress.street].filter(Boolean).join("، ")}</>}
              {" · "}{escrowLabel(o.escrowStatus, locale)}
            </p>
          </div>
          <div className="space-y-4">
            <ol className="space-y-1 text-xs">
              {o.stageHistory.map((h, i) => <li key={i} className="flex justify-between gap-3"><span className="font-bold text-navy-900">{stageLabel(h.stage, locale)}{h.note ? ` — ${h.note}` : ""}</span><span className="shrink-0 text-muted">{formatDate(h.at, locale, true)}</span></li>)}
            </ol>
            {!closed && next.length > 0 && (
              <form className="space-y-2" onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                  await api(`tailor/orders/${o.orderNumber}`, { method: "PATCH", body: { stage: fd.get("stage"), note: fd.get("note") || undefined } });
                  setError(null); onSaved();
                } catch (err) { setError((err as Error).message); }
              }}>
                <label className="block"><span className="label text-xs">{m.moveTo}</span>
                  <select name="stage" className="input" defaultValue={next[0]}>{next.map((s) => <option key={s} value={s}>{stageLabel(s, locale)}</option>)}</select>
                </label>
                <input name="note" maxLength={500} className="input" placeholder={m.note} />
                {error && <p className="text-xs text-danger">{error}</p>}
                <button className="btn-navy w-full">{m.moveTo}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
