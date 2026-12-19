"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client-api";
import type { Locale } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import { mk, stageLabel, escrowLabel, STAGES, type StageEntry } from "@/lib/marketplace";

export type MarketOrder = {
  orderNumber: string; deliveryMethod: string; paymentMethod: string;
  tailorShop?: { documentId: string; name: string; slug: string; phone?: string | null; whatsapp?: string | null } | null;
  productionStage?: string | null; stageHistory?: StageEntry[]; escrowStatus?: string | null;
  amendmentStatus?: string | null; amendmentNotes?: string | null; reviewed?: boolean;
};

/** Timeline + customer actions for a marketplace order. */
export default function OrderTracking({ locale, order, onChange }: { locale: Locale; order: MarketOrder; onChange: (o: MarketOrder) => void }) {
  const m = mk(locale);
  const [mode, setMode] = useState<"none" | "alter" | "review">("none");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);
  if (!order.tailorShop || !order.productionStage) return null;

  const stages = STAGES.filter((s) => s !== "out_for_delivery" || order.deliveryMethod === "delivery");
  const current = stages.indexOf(order.productionStage as (typeof STAGES)[number]);
  const reached = (s: string) => [...(order.stageHistory || [])].reverse().find((h) => h.stage === s);
  const canClose = ["ready", "out_for_delivery", "delivered"].includes(order.productionStage) && !["requested", "in_progress"].includes(order.amendmentStatus || "");
  const call = async (path: string, body?: unknown) => {
    setBusy(true); setError(null);
    try {
      const r = await api<{ data: MarketOrder }>(`orders/me/${order.orderNumber}/${path}`, { method: "POST", body: body ?? {} });
      return r;
    } catch (e) { setError((e as Error).message); return null; } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p>{m.madeBy} <Link href={`/${locale}/tailors-in-madinah/${order.tailorShop.slug}`} className="font-extrabold text-navy-900">{order.tailorShop.name}</Link></p>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-navy-900/5 px-3 py-1 text-xs font-bold text-navy-900">{escrowLabel(order.escrowStatus, locale)}</span>
          {order.tailorShop.whatsapp && <a className="text-xs font-bold text-gold-700" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${order.tailorShop.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(order.orderNumber)}`}>{m.contactShop}</a>}
        </div>
      </div>

      <ol className="relative space-y-0 border-s-2 border-line ps-6" aria-label={m.tracking}>
        {stages.map((s, i) => {
          const done = i <= current;
          const h = reached(s);
          return (
            <li key={s} className="relative pb-4 last:pb-0">
              <span className={`absolute -start-[1.95rem] top-0.5 grid size-4 place-items-center rounded-full border-2 ${done ? "border-gold-500 bg-gold-500" : "border-line bg-white"} ${i === current ? "ring-4 ring-gold-200" : ""}`} />
              <p className={`text-sm ${done ? "font-bold text-navy-900" : "text-muted"}`}>{stageLabel(s, locale)}</p>
              {h && <p className="text-xs text-muted">{formatDate(h.at, locale, true)}{h.note ? ` · ${h.note}` : ""}</p>}
            </li>
          );
        })}
      </ol>

      {["requested", "in_progress"].includes(order.amendmentStatus || "") && (
        <p className="rounded-lg bg-gold-100 p-3 text-sm"><b>{m.alterationOpen}:</b> {order.amendmentNotes}</p>
      )}

      {canClose && mode === "none" && (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-gold" disabled={busy} onClick={async () => { const r = await call("confirm"); if (r) onChange(r.data); }}>{m.confirmReceipt}</button>
          <button className="btn-outline" onClick={() => setMode("alter")}>{m.requestAlteration}</button>
          <p className="w-full text-xs text-muted">{m.confirmHint}</p>
        </div>
      )}

      {mode === "alter" && (
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          const notes = String(new FormData(e.currentTarget).get("notes") || "");
          const r = await call("amendment", { notes });
          if (r) { onChange(r.data); setMode("none"); }
        }}>
          <textarea name="notes" required minLength={5} maxLength={1000} rows={3} className="input" placeholder={m.alterationPlaceholder} />
          <div className="flex gap-3"><button className="btn-navy" disabled={busy}>{m.send}</button><button type="button" className="btn-outline" onClick={() => setMode("none")}>×</button></div>
        </form>
      )}

      {order.productionStage === "completed" && !order.reviewed && !thanks && mode !== "review" && (
        <button className="btn-gold" onClick={() => setMode("review")}>{m.leaveReview}</button>
      )}
      {order.reviewed && <p className="text-sm font-bold text-success">✓ {m.reviewed}</p>}
      {thanks && <p className="text-sm font-bold text-success">{m.thanksReview}</p>}
      {mode === "review" && <ReviewForm locale={locale} busy={busy} onSubmit={async (body) => {
        const r = await call("review", body);
        if (r) { setThanks(true); setMode("none"); onChange({ ...order, reviewed: true }); }
      }} />}

      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

function StarInput({ name, label, value, setValue }: { name: string; label: string; value: number; setValue: (n: number) => void }) {
  return (
    <fieldset>
      <legend className="label text-xs">{label}</legend>
      <div className="flex gap-1" role="radiogroup">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}`} onClick={() => setValue(n)}
            className={`text-2xl leading-none ${n <= value ? "text-gold-500" : "text-line"}`}>★</button>
        ))}
      </div>
      <input type="hidden" name={name} value={value} />
    </fieldset>
  );
}

function ReviewForm({ locale, busy, onSubmit }: { locale: Locale; busy: boolean; onSubmit: (b: { rating: number; fitRating: number | null; comment: string | null }) => void }) {
  const m = mk(locale);
  const [rating, setRating] = useState(5);
  const [fit, setFit] = useState(0);
  return (
    <form className="space-y-3 rounded-xl border border-line p-4" onSubmit={(e) => {
      e.preventDefault();
      const comment = String(new FormData(e.currentTarget).get("comment") || "").trim();
      onSubmit({ rating, fitRating: fit || null, comment: comment || null });
    }}>
      <div className="flex flex-wrap gap-8"><StarInput name="rating" label={m.rating} value={rating} setValue={setRating} /><StarInput name="fitRating" label={m.fitRating} value={fit} setValue={setFit} /></div>
      <label className="block"><span className="label text-xs">{m.comment}</span><textarea name="comment" rows={3} maxLength={1500} className="input" /></label>
      <button className="btn-navy" disabled={busy}>{m.send}</button>
    </form>
  );
}
