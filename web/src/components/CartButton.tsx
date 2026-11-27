"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { IconBag } from "./Icons";

export default function CartButton({ locale, label }: { locale: string; label: string }) {
  const { count } = useCart();
  return (
    <Link href={`/${locale}/cart`} className="relative rounded-full p-2 text-ivory hover:text-gold-400" aria-label={`${label} (${count})`}>
      <IconBag />
      {count > 0 && <span className="absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-gold-500 text-[11px] font-bold text-navy-950">{count}</span>}
    </Link>
  );
}
