"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
import { getDict, type Locale } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { IconCheck } from "../Icons";

type Order = { orderNumber: string; paymentStatus: string; orderStatus: string; total: number; paymentUrl?: string | null; items: { title: string; quantity: number; lineTotal: number }[] };

export default function OrderResult({ locale, orderNumber, cancelled }: { locale: Locale; orderNumber: string; cancelled?: boolean }) {
  const t = getDict(locale);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!orderNumber) return;
    const path = `orders/me/${encodeURIComponent(orderNumber)}`;
    (cancelled ? api<{ data: Order }>(path) : api<{ data: Order }>(`${path}/verify-payment`, { method: "POST" }))
      .then((r) => setOrder(r.data)).catch(() => setError(true));
  }, [orderNumber, cancelled]);

  const paid = order?.paymentStatus === "paid" || order?.orderStatus === "confirmed";
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className={`mx-auto grid size-16 place-items-center rounded-full ${cancelled ? "bg-danger/10 text-danger" : "bg-gold-500 text-navy-950"}`}>{cancelled ? "!" : <IconCheck className="size-8" />}</div>
      <h1 className="mt-6 text-3xl font-extrabold text-navy-900">{cancelled ? t.paymentCancelled : paid ? t.orderSuccess : t.orderPending}</h1>
      {orderNumber && <p className="mt-2 text-muted">{t.orderNumber}: <b dir="ltr" className="text-navy-900">{orderNumber}</b></p>}
      {error && <p className="mt-4 text-sm text-danger">{t.error}</p>}
      {order && (
        <div className="card mt-8 p-6 text-start">
          <ul className="space-y-2 text-sm">{order.items.map((i, n) => <li key={n} className="flex justify-between gap-4"><span>{i.quantity} × {i.title}</span><b>{formatPrice(i.lineTotal, locale)}</b></li>)}</ul>
          <p className="mt-4 flex justify-between border-t border-line pt-4 font-extrabold"><span>{t.total}</span><span className="text-gold-700">{formatPrice(order.total, locale)}</span></p>
        </div>
      )}
      <div className="mt-8 flex justify-center gap-3">
        {cancelled && order?.paymentUrl && <a href={order.paymentUrl} className="btn-gold">{t.tryAgain}</a>}
        <Link href={`/${locale}/account?tab=orders`} className="btn-navy">{t.orders}</Link>
      </div>
    </div>
  );
}
