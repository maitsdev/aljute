"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useCart, toApiItems } from "../CartProvider";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import ThobeArt from "../ThobeArt";
import { mk } from "@/lib/marketplace";

export type Quote = { items: { title: string; unitPrice: number; lineTotal: number }[]; subtotal: number; shippingFee: number; vatAmount: number; total: number; currency: string; requiresMeasurements: boolean;
  tailorShop?: { documentId: string; name: string; slug: string; leadTimeDays: number } | null };

export function useQuote(deliveryMethod: "delivery" | "pickup", locale: Locale) {
  const { lines, ready, shop } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify(toApiItems(lines)) + deliveryMethod + (shop?.documentId || "");
  useEffect(() => {
    if (!ready) return;
    if (!lines.length) { setQuote(null); return; } // eslint-disable-line react-hooks/set-state-in-effect
    let cancelled = false;
    api<{ data: Quote }>("orders/quote", { body: { items: toApiItems(lines), deliveryMethod, locale, tailorShop: shop?.documentId } })
      .then((r) => { if (!cancelled) { setQuote(r.data); setError(null); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [key, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return { quote, error };
}

export function Totals({ quote, locale }: { quote: Quote | null; locale: Locale }) {
  const t = getDict(locale);
  if (!quote) return <div className="h-32 animate-pulse rounded-xl bg-sand" />;
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-muted">{t.subtotal}</dt><dd className="font-bold">{formatPrice(quote.subtotal, locale)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">{t.shipping}</dt><dd className="font-bold">{quote.shippingFee ? formatPrice(quote.shippingFee, locale) : t.free}</dd></div>
      <div className="flex justify-between text-xs"><dt className="text-muted">{t.vat}</dt><dd>{formatPrice(quote.vatAmount, locale)}</dd></div>
      <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="font-extrabold text-navy-900">{t.total}</dt><dd className="text-2xl font-extrabold text-gold-700">{formatPrice(quote.total, locale)}</dd></div>
    </dl>
  );
}

/** Which marketplace shop makes this order, with a way to change it. */
export function ShopBox({ locale }: { locale: Locale }) {
  const m = mk(locale);
  const { shop, setShop, lines } = useCart();
  if (!lines.some((l) => l.type === "custom_thobe")) return null;
  return (
    <div className="rounded-xl border border-gold-200 bg-gold-100/50 p-4 text-sm">
      {shop ? (
        <>
          <p className="text-xs text-muted">{m.madeBy}</p>
          <p className="font-extrabold text-navy-900"><Link href={`/${locale}/tailors-in-madinah/${shop.slug}`}>{shop.name}</Link></p>
          <p className="text-xs text-muted">{m.leadTime}: {shop.leadTimeDays} {m.days}</p>
          <div className="mt-2 flex gap-4 text-xs font-bold">
            <Link href={`/${locale}/marketplace`} className="text-gold-700">{m.changeShop}</Link>
            <button type="button" className="text-muted" onClick={() => setShop(null)}>{m.clear}</button>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted">{m.noShopChosen}</p>
          <Link href={`/${locale}/marketplace`} className="mt-1 inline-block text-xs font-bold text-gold-700">{m.chooseShop} →</Link>
        </>
      )}
    </div>
  );
}

export default function Cart({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const { lines, ready, setQty, remove } = useCart();
  const { quote, error } = useQuote("delivery", locale);
  if (!ready) return <div className="h-64 animate-pulse rounded-2xl bg-sand" />;
  if (!lines.length) return (
    <div className="py-20 text-center">
      <p className="text-lg text-muted">{t.emptyCart}</p>
      <Link href={`/${locale}/design-your-thobe`} className="btn-gold mt-6">{t.designThobe}</Link>
    </div>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {lines.map((l, i) => (
          <li key={l.key} className="flex gap-4 p-4 sm:p-5">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-sand">
              {l.display.image ? <Image src={l.display.image} alt="" fill sizes="96px" className="object-cover" /> : <ThobeArt color={l.display.colorHex} {...(l.display.designer || {})} className="mx-auto h-full" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-navy-900">{l.display.href ? <Link href={l.display.href}>{l.display.title}</Link> : l.display.title}</p>
              {l.display.details?.length ? <ul className="mt-1 space-y-0.5 text-xs text-muted">{l.display.details.map((d) => <li key={d} className="truncate">{d}</li>)}</ul> : null}
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <select aria-label={t.quantity} className="input w-20 py-1.5" value={l.quantity} onChange={(e) => setQty(l.key, Number(e.target.value))}>{Array.from({ length: 20 }, (_, n) => n + 1).map((n) => <option key={n}>{n}</option>)}</select>
                <button className="text-xs font-bold text-danger" onClick={() => remove(l.key)}>{t.remove}</button>
              </div>
            </div>
            <p className="shrink-0 font-extrabold text-navy-900">{formatPrice(quote?.items[i]?.lineTotal ?? l.display.unitPrice * l.quantity, locale)}</p>
          </li>
        ))}
      </ul>
      <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-32">
        <ShopBox locale={locale} />
        {error ? <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p> : <Totals quote={quote} locale={locale} />}
        <Link href={`/${locale}/checkout`} className={`btn-gold w-full ${error ? "pointer-events-none opacity-50" : ""}`}>{t.checkout}</Link>
        <Link href={`/${locale}/thobes`} className="block text-center text-sm font-bold text-navy-900">{t.continueShopping}</Link>
      </aside>
    </div>
  );
}
