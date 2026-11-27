"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

export type Slide = { title: string; subtitle?: string | null; eyebrow?: string | null; image: string; mobileImage?: string | null; alt?: string; cta?: { label: string; url: string } | null; textPosition?: string };

export default function HeroSlider({ slides, autoplay = true, intervalMs = 6000 }: { slides: Slide[]; autoplay?: boolean; intervalMs?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!autoplay || slides.length < 2) return;
    const id = setInterval(() => setI((n) => (n + 1) % slides.length), intervalMs);
    return () => clearInterval(id);
  }, [autoplay, intervalMs, slides.length]);
  return (
    <section className="relative h-[70vh] min-h-[420px] overflow-hidden bg-navy-950" aria-roledescription="carousel">
      {slides.map((s, n) => (
        <div key={n} className={`absolute inset-0 transition-opacity duration-1000 ${n === i ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={n !== i}>
          <Image src={s.image} alt={s.alt || s.title} fill priority={n === 0} sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/30 to-transparent" />
          <div className={`container-x relative flex h-full flex-col justify-end pb-16 text-ivory ${s.textPosition === "center" ? "items-center text-center" : s.textPosition === "end" ? "items-end text-end" : ""}`}>
            {s.eyebrow && <p className="eyebrow text-gold-400">{s.eyebrow}</p>}
            {n === 0 ? <h1 className="mt-2 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">{s.title}</h1> : <p className="mt-2 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">{s.title}</p>}
            {s.subtitle && <p className="mt-4 max-w-xl text-lg text-ivory/80">{s.subtitle}</p>}
            {s.cta && <Link href={s.cta.url} className="btn-gold mt-8">{s.cta.label}</Link>}
          </div>
        </div>
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-6 start-1/2 flex -translate-x-1/2 gap-2 rtl:translate-x-1/2">
          {slides.map((_, n) => <button key={n} onClick={() => setI(n)} aria-label={`${n + 1}`} className={`h-1.5 rounded-full transition-all ${n === i ? "w-8 bg-gold-500" : "w-3 bg-ivory/50"}`} />)}
        </div>
      )}
    </section>
  );
}
