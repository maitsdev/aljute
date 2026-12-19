"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CustomizerConfig, DesignerStep } from "@/lib/types";
import { getDict, type Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { useCart, type CartShop } from "./CartProvider";
import { mk } from "@/lib/marketplace";
import ThobeArt from "./ThobeArt";
import { IconCheck } from "./Icons";

export type DesignerFabric = { documentId: string; slug: string; name: string; colorHex: string | null; season: string; brand: string | null; pricePerMeter: number; metersPerThobe: number | null; image: string | null };

const FOCUS: Record<string, "collar" | "placket" | "pocket" | "sleeve" | "sederi" | undefined> = { collar: "collar", placket: "placket", pocket: "pocket", sleeve: "sleeve", sederi: "sederi" };

export default function Designer({ locale, config, fabrics, initialFabric, initialStyle, shop: shopProp = null }: { locale: Locale; config: CustomizerConfig; fabrics: DesignerFabric[]; initialFabric: string | null; initialStyle: string | null; shop?: CartShop | null }) {
  const t = getDict(locale);
  const m = mk(locale);
  const router = useRouter();
  const { add, shop: cartShop, setShop, lines } = useCart();
  // A shop in the URL wins; otherwise keep the shop already chosen for the cart.
  const shop = shopProp || cartShop;
  const switching = Boolean(shopProp && cartShop && cartShop.documentId !== shopProp.documentId && lines.length);
  const steps = config.steps;
  const [stepIndex, setStepIndex] = useState(0); // 0 = overview
  const [fabricId, setFabricId] = useState(initialFabric);
  const [styleId, setStyleId] = useState(initialStyle);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(steps.filter((s) => s.selectionType === "single").map((s) => [s.key, s.options.find((o) => o.isDefault)?.code || (s.required ? s.options[0]?.code : "") || ""])),
  );

  // Make sure the fabric from the URL is selectable even if it is not in the first 100.
  const allFabrics = useMemo(() => {
    const f = config.fabric;
    if (!f || fabrics.some((x) => x.documentId === f.documentId)) return fabrics;
    return [{ documentId: f.documentId, slug: f.slug, name: f.name, colorHex: f.colorHex || null, season: f.season, brand: f.brand?.name || null, pricePerMeter: f.pricePerMeter, metersPerThobe: config.pricing.metersPerThobe, image: mediaUrl(f.swatch || f.images?.[0], "thumbnail") }, ...fabrics];
  }, [fabrics, config]);

  const fabric = allFabrics.find((f) => f.documentId === fabricId) || null;
  const style = config.styles.find((s) => s.documentId === styleId) || null;

  const price = useMemo(() => {
    const tailoring = shop ? shop.tailoringPrice : style ? style.tailoringFee : config.pricing.tailoringFee;
    const fabricCost = fabric ? Math.round(fabric.pricePerMeter * (fabric.metersPerThobe || config.pricing.metersPerThobe) * 100) / 100 : 0;
    const extras = steps.reduce((sum, s) => sum + (s.options.find((o) => o.code === choices[s.key])?.priceDelta || 0), 0);
    return { tailoring, fabricCost, extras, unit: tailoring + fabricCost + extras };
  }, [style, fabric, steps, choices, config.pricing, shop]);

  const totalSteps = steps.length + 1;
  const current: DesignerStep | null = stepIndex > 0 ? steps[stepIndex - 1] : null;

  const pickFabric = (f: DesignerFabric) => {
    setFabricId(f.documentId);
    const q = new URLSearchParams({ fabric: f.slug, ...(style && { style: style.slug }), ...(shopProp && { shop: shopProp.slug }) });
    router.replace(`/${locale}/design-your-thobe?${q}`, { scroll: false });
  };

  const addToCart = () => {
    if (!fabric || !style) { setStepIndex(0); return; }
    const options: Record<string, string> = {};
    const details: string[] = [];
    for (const s of steps) {
      const v = choices[s.key];
      if (!v) continue;
      options[s.key] = v;
      details.push(s.selectionType === "text" ? `${s.title}: ${v}` : `${s.title}: ${s.options.find((o) => o.code === v)?.label}`);
    }
    if (shopProp) setShop(shopProp);
    add({
      type: "custom_thobe", product: style.documentId, fabric: fabric.documentId, options, quantity: qty,
      display: { title: `${style.name} — ${fabric.name}`, colorHex: fabric.colorHex, image: fabric.image, unitPrice: price.unit, details, href: `/${locale}/design-your-thobe?fabric=${fabric.slug}&style=${style.slug}`, designer: { ...choices } },
    });
    setAdded(true);
  };

  const tabs = [t.overview, ...steps.map((s) => s.title)];

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Preview */}
      <aside className="lg:sticky lg:top-32 lg:self-start">
        <div className="relative overflow-hidden rounded-2xl bg-pattern p-6">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" />
          <ThobeArt color={fabric?.colorHex} collar={choices.collar} placket={choices.placket} pocket={choices.pocket} sleeve={choices.sleeve} sederi={choices.sederi} className="mx-auto h-[24rem] drop-shadow-2xl sm:h-[30rem]" title={t.yourDesign} />
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
            {fabric && <span className="rounded-full bg-ivory/10 px-3 py-1 text-ivory">{fabric.name}</span>}
            {style && <span className="rounded-full bg-gold-500 px-3 py-1 font-bold text-navy-950">{style.name}</span>}
          </div>
        </div>
        <div className="card mt-4 space-y-2 p-5 text-sm">
          {shop && (
            <div className="-mx-5 -mt-5 mb-3 rounded-t-2xl border-b border-gold-200 bg-gold-100/60 px-5 py-3">
              <p className="text-xs text-muted">{m.madeBy}</p>
              <p className="font-extrabold text-navy-900"><bdi>{shop.name}</bdi> <span className="text-xs font-normal text-muted">· {shop.leadTimeDays} {m.days}</span></p>
              {switching && <p className="mt-1 text-xs text-gold-700">{m.shopSwitched}</p>}
            </div>
          )}
          <Row k={t.tailoringFee} v={formatPrice(price.tailoring, locale)} />
          <Row k={t.fabricCost} v={fabric ? formatPrice(price.fabricCost, locale) : "—"} />
          {price.extras > 0 && <Row k={t.options} v={`+ ${formatPrice(price.extras, locale)}`} />}
          <div className="flex items-baseline justify-between border-t border-line pt-3">
            <span className="font-bold text-navy-900">{t.total}</span>
            <span className="text-2xl font-extrabold text-gold-700">{formatPrice(price.unit * qty, locale)}</span>
          </div>
          <p className="text-xs text-muted">{t.vatIncl}</p>
        </div>
      </aside>

      {/* Steps */}
      <section aria-label={t.designThobe}>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ol className="flex min-w-max gap-1 rounded-full bg-sand p-1" role="tablist">
            {tabs.map((label, i) => (
              <li key={label} role="presentation">
                <button role="tab" aria-selected={stepIndex === i} onClick={() => setStepIndex(i)}
                  className={`rounded-full px-4 py-2 text-sm font-bold transition ${stepIndex === i ? "bg-navy-900 text-gold-400 shadow" : "text-navy-800 hover:bg-white"}`}>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-4 text-xs text-muted">{t.step} {stepIndex + 1} {t.of} {totalSteps}</p>

        <div className="mt-4 min-h-[26rem]" role="tabpanel">
          {!current && (
            <div className="space-y-8">
              <div>
                <h2 className="mb-3 font-extrabold text-navy-900">{t.chooseStyle}</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {config.styles.map((s) => (
                    <Choice key={s.documentId} selected={s.documentId === styleId} onClick={() => setStyleId(s.documentId)} label={s.name} sub={formatPrice(shop ? shop.tailoringPrice : s.tailoringFee, locale)}>
                      {s.image ? <Image src={mediaUrl(s.image, "small")!} alt="" fill sizes="160px" className="object-cover" /> : <ThobeArt color={fabric?.colorHex} className="mx-auto h-full" />}
                    </Choice>
                  ))}
                </div>
              </div>
              <div>
                <h2 className="mb-3 font-extrabold text-navy-900">{t.chooseFabric}</h2>
                {allFabrics.length ? (
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                    {allFabrics.map((f) => (
                      <button key={f.documentId} type="button" onClick={() => pickFabric(f)} aria-pressed={f.documentId === fabricId}
                        className={`group overflow-hidden rounded-xl border-2 bg-white text-start transition ${f.documentId === fabricId ? "border-gold-500 ring-2 ring-gold-200" : "border-transparent hover:border-line"}`}>
                        <span className="relative block aspect-square" style={{ backgroundColor: f.colorHex || "#F3ECDF" }}>
                          {f.image && <Image src={f.image} alt="" fill sizes="120px" className="object-cover" />}
                          {f.documentId === fabricId && <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-gold-500 text-navy-950"><IconCheck className="size-4" /></span>}
                        </span>
                        <span className="block p-2 text-xs"><b className="line-clamp-1 text-navy-900">{f.name}</b><span className="text-muted">{formatPrice(f.pricePerMeter, locale)}/{locale === "ar" ? "م" : "m"}</span></span>
                      </button>
                    ))}
                  </div>
                ) : <p className="text-muted">{t.noResults}</p>}
                <Link href={`/${locale}/fabrics`} className="mt-3 inline-block text-sm font-bold text-gold-700">{t.fabrics} ←</Link>
              </div>
            </div>
          )}

          {current?.selectionType === "single" && (
            <div>
              {current.description && <p className="mb-4 text-muted">{current.description}</p>}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {current.options.map((o) => (
                  <Choice key={o.code} selected={choices[current.key] === o.code} onClick={() => setChoices((c) => ({ ...c, [current.key]: o.code }))}
                    label={o.label} sub={o.priceDelta ? `+ ${formatPrice(o.priceDelta, locale)}` : undefined}>
                    {o.image ? <Image src={mediaUrl(o.image, "small")!} alt="" fill sizes="200px" className="object-cover" />
                      : <ThobeArt color={fabric?.colorHex} {...{ ...choices, [current.key]: o.code }} focus={FOCUS[current.key]} className="mx-auto h-full w-full" />}
                  </Choice>
                ))}
              </div>
            </div>
          )}

          {current?.selectionType === "text" && (
            <div>
              {current.description && <label htmlFor="notes" className="mb-3 block text-muted">{current.description}</label>}
              <textarea id="notes" rows={6} maxLength={500} className="input" placeholder={t.notesPlaceholder} value={choices[current.key] || ""} onChange={(e) => setChoices((c) => ({ ...c, [current.key]: e.target.value }))} />
              <p className="mt-1 text-end text-xs text-muted">{(choices[current.key] || "").length}/500</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <button type="button" className="btn-outline" disabled={stepIndex === 0} onClick={() => setStepIndex((i) => i - 1)}>{t.previous}</button>
          {stepIndex < totalSteps - 1 ? (
            <button type="button" className="btn-navy" onClick={() => setStepIndex((i) => i + 1)} disabled={stepIndex === 0 && (!fabric || !style)}>{t.next}</button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">{t.quantity}
                <select className="input w-20 py-2" value={qty} onChange={(e) => setQty(Number(e.target.value))}>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}</select>
              </label>
              <button type="button" className="btn-gold" onClick={addToCart} disabled={!fabric || !style}>{t.addToCart}</button>
            </div>
          )}
        </div>
        {added && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/5 p-4 text-sm">
            <span className="font-bold text-success">{t.added}</span>
            <Link href={`/${locale}/cart`} className="btn-navy py-2">{t.checkout}</Link>
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><span className="text-muted">{k}</span><span className="font-bold text-navy-900">{v}</span></div>;
}

function Choice({ selected, onClick, label, sub, children }: { selected: boolean; onClick: () => void; label: string; sub?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`group overflow-hidden rounded-xl border-2 bg-white text-start transition ${selected ? "border-gold-500 shadow-lg ring-2 ring-gold-200" : "border-line hover:border-gold-400"}`}>
      <span className="relative block aspect-square bg-sand p-3">{children}
        {selected && <span className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-gold-500 text-navy-950"><IconCheck className="size-4" /></span>}
      </span>
      <span className="block p-3"><b className="block text-sm text-navy-900">{label}</b>{sub && <span className="text-xs font-bold text-gold-700">{sub}</span>}</span>
    </button>
  );
}
