import Link from "next/link";
import type { Locale } from "@/lib/i18n";

/** Wordmark modelled on the brand logo: "نسيج" ivory + "الجوت" gold, tagline between gold rules. */
export default function Logo({ locale, className = "" }: { locale: Locale; className?: string }) {
  return (
    <Link href={`/${locale}`} className={`group inline-flex flex-col items-center leading-none ${className}`} aria-label={locale === "ar" ? "نسيج الجوت — الرئيسية" : "Naseej Al Jute — home"}>
      <span dir="rtl" className="flex items-baseline gap-2 text-2xl font-extrabold sm:text-[1.75rem]">
        <span className="text-ivory">نسيج</span>
        <span className="relative text-gold-500">الجوت<span className="absolute -bottom-1 start-0 h-0.5 w-full rounded bg-gold-500/80" /></span>
      </span>
      <span dir="rtl" className="gold-rule mt-2 w-full text-[10px] font-bold tracking-wide text-ivory/80 sm:text-[11px]">للخياطة الرجالية</span>
    </Link>
  );
}
