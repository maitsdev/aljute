"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, toApiItems } from "../CartProvider";
import { useSession } from "../useSession";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { useQuote, Totals, ShopBox } from "./Cart";
import type { StoreSettings } from "@/lib/types";

type Profile = { documentId: string; label: string; isDefault: boolean };

export default function Checkout({ locale, settings }: { locale: Locale; settings: StoreSettings | null }) {
  const t = getDict(locale);
  const router = useRouter();
  const { lines, ready, clear, shop } = useCart();
  const { user, loading } = useSession();
  const [delivery, setDelivery] = useState<"delivery" | "pickup">(settings?.deliveryEnabled === false ? "pickup" : "delivery");
  const { quote, error: quoteError } = useQuote(delivery, locale);
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [method, setMethod] = useState<"profile" | "in_store">("profile");
  const [profile, setProfile] = useState("");
  const [payment, setPayment] = useState<"moyasar" | "cash_on_delivery">("moyasar");
  const [addr, setAddr] = useState({ fullName: "", phone: "", city: locale === "ar" ? "المدينة المنورة" : "Madinah", district: "", street: "", buildingNumber: "", postalCode: "" });
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the account once it loads
    setAddr((a) => ({ ...a, fullName: a.fullName || user.fullName || "", phone: a.phone || user.phone || "" }));
    api<{ data: Profile[] }>("measurement-profiles").then((r) => {
      setProfiles(r.data);
      const def = r.data.find((p) => p.isDefault) || r.data[0];
      if (def) setProfile(def.documentId); else setMethod("in_store");
    }).catch(() => setProfiles([]));
  }, [user]);

  if (!ready || loading) return <div className="h-64 animate-pulse rounded-2xl bg-sand" />;
  if (!lines.length) return <p className="py-20 text-center text-muted">{t.emptyCart}</p>;
  if (!user) return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-lg font-bold text-navy-900">{t.loginToCheckout}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href={`/${locale}/login?next=/${locale}/checkout`} className="btn-navy">{t.login}</Link>
        <Link href={`/${locale}/register?next=/${locale}/checkout`} className="btn-outline">{t.register}</Link>
      </div>
    </div>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const res = await api<{ data: { order: { orderNumber: string }; paymentUrl: string | null } }>("orders/checkout", {
        body: {
          items: toApiItems(lines), deliveryMethod: delivery, locale, tailorShop: shop?.documentId, paymentMethod: payment, customerNotes: notes || undefined,
          ...(quote?.requiresMeasurements && { measurementMethod: method, ...(method === "profile" && { measurementProfile: profile }) }),
          ...(delivery === "delivery" && { shippingAddress: addr }),
        },
      });
      clear();
      if (res.data.paymentUrl) window.location.href = res.data.paymentUrl;
      else router.push(`/${locale}/checkout/success?order=${res.data.order.orderNumber}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const set = (k: keyof typeof addr) => (e: React.ChangeEvent<HTMLInputElement>) => setAddr((a) => ({ ...a, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <Fieldset title={t.shipping}>
          <div className="grid gap-3 sm:grid-cols-2">
            {settings?.deliveryEnabled !== false && <Radio name="d" checked={delivery === "delivery"} onChange={() => setDelivery("delivery")} label={t.delivery} />}
            {settings?.pickupEnabled !== false && <Radio name="d" checked={delivery === "pickup"} onChange={() => setDelivery("pickup")} label={t.pickup} />}
          </div>
          {delivery === "delivery" && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label={t.fullName}><input required className="input" value={addr.fullName} onChange={set("fullName")} autoComplete="name" /></Field>
              <Field label={t.phone}><input required className="input" dir="ltr" value={addr.phone} onChange={set("phone")} autoComplete="tel" placeholder="+9665xxxxxxxx" /></Field>
              <Field label={t.city}><input required className="input" value={addr.city} onChange={set("city")} autoComplete="address-level2" /></Field>
              <Field label={t.district}><input className="input" value={addr.district} onChange={set("district")} /></Field>
              <Field label={t.street}><input className="input" value={addr.street} onChange={set("street")} autoComplete="address-line1" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.building}><input className="input" value={addr.buildingNumber} onChange={set("buildingNumber")} /></Field>
                <Field label={t.postalCode}><input className="input" dir="ltr" value={addr.postalCode} onChange={set("postalCode")} autoComplete="postal-code" /></Field>
              </div>
            </div>
          )}
        </Fieldset>

        {quote?.requiresMeasurements && (
          <Fieldset title={t.measurementMethod} hint={t.requiredMeasurements}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Radio name="m" checked={method === "profile"} onChange={() => setMethod("profile")} label={t.useProfile} disabled={!profiles?.length} />
              <Radio name="m" checked={method === "in_store"} onChange={() => setMethod("in_store")} label={t.inStore} />
            </div>
            {method === "profile" && (profiles?.length ? (
              <select className="input mt-4" value={profile} onChange={(e) => setProfile(e.target.value)} required>
                {profiles.map((p) => <option key={p.documentId} value={p.documentId}>{p.label}</option>)}
              </select>
            ) : <p className="mt-3 text-sm text-muted">{t.noProfiles} — <Link className="font-bold text-gold-700" href={`/${locale}/account?tab=measurements`}>{t.newProfile}</Link></p>)}
          </Fieldset>
        )}

        <Fieldset title={t.payment}>
          <div className="grid gap-3">
            {settings?.onlinePaymentEnabled !== false && <Radio name="p" checked={payment === "moyasar"} onChange={() => setPayment("moyasar")} label={t.payOnline} />}
            {settings?.allowCashOnDelivery && <Radio name="p" checked={payment === "cash_on_delivery"} onChange={() => setPayment("cash_on_delivery")} label={t.cod} />}
          </div>
          <label className="label mt-5" htmlFor="notes">{t.notes}</label>
          <textarea id="notes" className="input" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Fieldset>
      </div>
      <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-32">
        <ShopBox locale={locale} />
        {quoteError ? <p className="text-sm text-danger">{quoteError}</p> : <Totals quote={quote} locale={locale} />}
        {error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{error}</p>}
        <button className="btn-gold w-full" disabled={busy || !quote}>{busy ? "…" : t.placeOrder}</button>
        <div className="flex flex-wrap justify-center gap-1.5 text-[10px] font-bold text-muted">{["mada", "VISA", "Mastercard", "Apple Pay"].map((p) => <span key={p} className="rounded border border-line px-1.5 py-0.5">{p}</span>)}</div>
      </aside>
    </form>
  );
}

function Fieldset({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return <fieldset className="card p-6"><legend className="sr-only">{title}</legend><h2 className="text-lg font-extrabold text-navy-900">{title}</h2>{hint && <p className="mt-1 text-sm text-muted">{hint}</p>}<div className="mt-4">{children}</div></fieldset>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}
function Radio({ name, checked, onChange, label, disabled }: { name: string; checked: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 text-sm font-bold transition ${checked ? "border-gold-500 bg-gold-100" : "border-line bg-white"} ${disabled ? "opacity-50" : ""}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="accent-navy-900" />{label}
    </label>
  );
}
