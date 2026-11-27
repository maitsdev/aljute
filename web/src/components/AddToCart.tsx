"use client";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";

type Common = { locale: string; labels: { addToCart: string; added: string; quantity: string; size?: string; meters?: string; cart: string; checkout: string } };

function Qty({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <label className="flex items-center gap-3 text-sm font-medium text-navy-900">{label}
      <span className="inline-flex items-center rounded-full border border-line bg-white">
        <button type="button" className="px-3 py-2 text-lg" onClick={() => onChange(Math.max(1, value - 1))} aria-label="-">−</button>
        <span className="w-8 text-center font-bold" aria-live="polite">{value}</span>
        <button type="button" className="px-3 py-2 text-lg" onClick={() => onChange(Math.min(20, value + 1))} aria-label="+">+</button>
      </span>
    </label>
  );
}

function Added({ locale, labels }: Common) {
  return (
    <p className="mt-3 flex items-center gap-3 text-sm text-success">
      {labels.added} <Link href={`/${locale}/cart`} className="font-bold text-navy-900 underline">{labels.cart}</Link>
    </p>
  );
}

export function AddProduct({ product, title, price, image, sizes, locale, labels }: Common & { product: string; title: string; price: number; image?: string | null; sizes?: { size: string; stock: number; priceDelta: number }[] }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState(sizes?.[0]?.size || "");
  const [done, setDone] = useState(false);
  const delta = sizes?.find((s) => s.size === size)?.priceDelta || 0;
  return (
    <div className="space-y-4">
      {sizes?.length ? (
        <fieldset>
          <legend className="label">{labels.size}</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button key={s.size} type="button" disabled={s.stock <= 0} onClick={() => setSize(s.size)} aria-pressed={size === s.size}
                className={`min-w-12 rounded-lg border px-3 py-2 text-sm font-bold ${size === s.size ? "border-navy-900 bg-navy-900 text-gold-400" : "border-line bg-white"} disabled:opacity-40`}>{s.size}</button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <Qty value={qty} onChange={setQty} label={labels.quantity} />
      <button type="button" className="btn-navy w-full sm:w-auto" onClick={() => { add({ type: "product", product, size: size || undefined, quantity: qty, display: { title, image, unitPrice: price + delta, details: size ? [`${labels.size}: ${size}`] : [] } }); setDone(true); }}>{labels.addToCart}</button>
      {done && <Added locale={locale} labels={labels} />}
    </div>
  );
}

export function BuyFabric({ fabric, title, pricePerMeter, colorHex, image, locale, labels }: Common & { fabric: string; title: string; pricePerMeter: number; colorHex?: string | null; image?: string | null }) {
  const { add } = useCart();
  const [meters, setMeters] = useState(3);
  const [done, setDone] = useState(false);
  return (
    <div className="space-y-4 rounded-xl border border-line bg-white p-5">
      <label className="label" htmlFor="meters">{labels.meters}</label>
      <input id="meters" type="number" min={0.5} max={100} step={0.5} value={meters} onChange={(e) => setMeters(Math.max(0.5, Math.min(100, Number(e.target.value) || 0.5)))} className="input max-w-32" />
      <button type="button" className="btn-outline w-full" onClick={() => { add({ type: "fabric", fabric, meters, quantity: 1, display: { title, image, colorHex, unitPrice: Math.round(pricePerMeter * meters * 100) / 100, details: [`${meters} m`] } }); setDone(true); }}>{labels.addToCart}</button>
      {done && <Added locale={locale} labels={labels} />}
    </div>
  );
}
