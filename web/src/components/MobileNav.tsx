"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { MenuItem } from "@/lib/types";
import { IconMenu, IconClose, IconChevron } from "./Icons";

export default function MobileNav({ items, labels, extra }: { items: MenuItem[]; labels: { menu: string; close: string }; extra: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the drawer after navigation
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-full p-2 text-ivory lg:hidden" aria-label={labels.menu} aria-expanded={open}><IconMenu /></button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button className="absolute inset-0 bg-navy-950/60" aria-label={labels.close} onClick={() => setOpen(false)} />
          <nav className="bg-pattern absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col overflow-y-auto p-6 text-ivory shadow-2xl">
            <div className="mb-6 flex justify-end"><button onClick={() => setOpen(false)} aria-label={labels.close} className="p-1"><IconClose /></button></div>
            <ul className="space-y-1">
              {items.map((it) => (
                <li key={it.url} className="border-b border-ivory/10">
                  {it.children?.length ? (
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-bold">{it.label}<IconChevron className="size-4 transition group-open:rotate-180" /></summary>
                      <ul className="pb-3 ps-3">
                        <li><Link href={it.url} className="block py-2 text-gold-400">{it.label}</Link></li>
                        {it.children.map((c) => <li key={c.url}><Link href={c.url} className="block py-2 text-ivory/80 hover:text-gold-400">{c.label}</Link></li>)}
                      </ul>
                    </details>
                  ) : <Link href={it.url} className="block py-3 font-bold hover:text-gold-400">{it.label}</Link>}
                </li>
              ))}
            </ul>
            <div className="mt-auto grid gap-2 pt-8">
              {extra.map((e) => <Link key={e.href} href={e.href} className="btn-outline-gold w-full">{e.label}</Link>)}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
