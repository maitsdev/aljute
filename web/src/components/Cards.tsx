import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import type { Product, Fabric, Category, FabricBrand, TailorShop, Service, Article } from "@/lib/types";
import { paths } from "@/lib/site";
import { formatPrice, formatDate } from "@/lib/format";
import CmsImage from "./CmsImage";
import ThobeArt from "./ThobeArt";
import { IconArrow, IconPin, IconStar, IconScissors, IconFabric, IconRuler } from "./Icons";

const seasonLabel = (s: string | null | undefined, locale: Locale) => (s ? (getDict(locale) as Record<string, string>)[s] || s : "");

export function ProductCard({ p, locale }: { p: Product; locale: Locale }) {
  const t = getDict(locale);
  const img = p.images?.[0];
  const tailored = p.productType === "tailored_thobe";
  return (
    <article className="group card relative flex flex-col overflow-hidden">
      <Link href={paths.product(locale, p.slug)} className="relative block aspect-[4/5] overflow-hidden bg-sand">
        {img ? <CmsImage media={img} alt={p.name} className="object-cover transition duration-500 group-hover:scale-105" format="medium" />
          : <ThobeArt color={p.defaultFabric?.colorHex} className="absolute inset-0 m-auto h-[88%] transition duration-500 group-hover:scale-105" title={p.name} />}
        {p.badge && <span className="absolute start-3 top-3 rounded-full bg-navy-900 px-3 py-1 text-xs font-bold text-gold-400">{p.badge}</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-bold text-navy-900"><Link href={paths.product(locale, p.slug)} className="after:absolute after:inset-0">{p.name}</Link></h3>
        {p.shortDescription && <p className="line-clamp-2 text-sm text-muted">{p.shortDescription}</p>}
        <p className="mt-auto flex items-baseline gap-2 pt-1">
          {tailored && <span className="text-xs text-muted">{t.from}</span>}
          <span className="font-extrabold text-gold-700">{formatPrice(p.price, locale)}</span>
          {p.compareAtPrice ? <s className="text-xs text-muted">{formatPrice(p.compareAtPrice, locale)}</s> : null}
        </p>
      </div>
    </article>
  );
}

export function FabricCard({ f, locale }: { f: Fabric; locale: Locale }) {
  const t = getDict(locale);
  const img = f.images?.[0] || f.swatch;
  return (
    <article className="group card relative flex flex-col overflow-hidden">
      <Link href={paths.fabric(locale, f.slug)} className="relative block aspect-square overflow-hidden" style={{ backgroundColor: f.colorHex || "#F3ECDF" }}>
        {img ? <CmsImage media={img} alt={f.name} className="object-cover transition duration-500 group-hover:scale-105" format="medium" />
          : <div className="absolute inset-0 opacity-30 [background-image:repeating-linear-gradient(45deg,transparent_0_6px,rgb(11_27_51/.12)_6px_7px)]" />}
        <span className="absolute bottom-3 start-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-navy-900">{seasonLabel(f.season, locale)}</span>
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        {f.brand && <p className="text-xs font-bold text-gold-700">{f.brand.name}</p>}
        <h3 className="font-bold text-navy-900"><Link href={paths.fabric(locale, f.slug)} className="after:absolute after:inset-0">{f.name}</Link></h3>
        <p className="mt-auto pt-1 text-sm"><span className="font-extrabold text-navy-900">{formatPrice(f.pricePerMeter, locale)}</span> <span className="text-muted">/ {t.perMeter}</span></p>
        {f.isCustomizable && (
          <Link href={paths.designer(locale, f.slug)} className="relative z-10 mt-2 inline-flex items-center gap-1 text-sm font-bold text-gold-700 hover:text-navy-900">
            {t.designThobe} <IconArrow />
          </Link>
        )}
      </div>
    </article>
  );
}

/** Richy-style category tile: tall image/pattern with "Shop now". */
export function CategoryCard({ c, locale }: { c: Category; locale: Locale }) {
  const t = getDict(locale);
  return (
    <Link href={paths.category(locale, c.slug)} className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[var(--radius-card)] bg-pattern p-5 text-ivory">
      {c.image ? <CmsImage media={c.image} alt={c.name} className="object-cover transition duration-700 group-hover:scale-105" />
        : <ThobeArt color={c.season === "winter" ? "#8A8A8A" : "#FBF8F2"} className="absolute inset-x-0 top-6 mx-auto h-[70%] opacity-90 transition duration-700 group-hover:scale-105" />}
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-transparent" />
      <h3 className="relative text-xl font-extrabold">{c.name}</h3>
      <span className="relative mt-2 inline-flex w-fit items-center gap-1 border-b border-gold-500 pb-0.5 text-sm font-bold text-gold-400">{t.shopNow}<IconArrow /></span>
    </Link>
  );
}

export function BrandCard({ b, locale }: { b: FabricBrand; locale: Locale }) {
  return (
    <Link href={paths.brand(locale, b.slug)} className="group card flex flex-col items-center gap-3 p-6 text-center transition hover:-translate-y-0.5">
      <div className="relative grid size-20 place-items-center overflow-hidden rounded-full border border-gold-200 bg-ivory">
        {b.logo ? <CmsImage media={b.logo} alt={b.name} className="object-contain p-2" sizes="80px" /> : <span className="text-2xl font-extrabold text-navy-800">{b.name.slice(0, 2)}</span>}
      </div>
      <h3 className="font-bold text-navy-900">{b.name}</h3>
      {b.tagline && <p className="line-clamp-2 text-xs text-muted">{b.tagline}</p>}
    </Link>
  );
}

export function TailorCard({ s, locale }: { s: TailorShop; locale: Locale }) {
  const t = getDict(locale);
  return (
    <article className="card relative flex flex-col overflow-hidden">
      <div className="relative h-36 bg-pattern">
        {s.coverImage && <CmsImage media={s.coverImage} alt={s.name} className="object-cover" />}
        {s.isVerified && <span className="absolute end-3 top-3 rounded-full bg-gold-500 px-2.5 py-1 text-[11px] font-bold text-navy-950">✓ {t.verified}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-lg font-bold text-navy-900"><Link href={paths.tailor(locale, s.slug)} className="after:absolute after:inset-0">{s.name}</Link></h3>
        {(s.address?.district || s.address?.city) && <p className="flex items-center gap-1 text-sm text-muted"><IconPin className="size-4 text-gold-600" />{[s.address?.district, s.address?.city].filter(Boolean).join("، ")}</p>}
        {s.shortDescription && <p className="line-clamp-2 text-sm text-ink/80">{s.shortDescription}</p>}
        {s.rating ? <p className="mt-auto flex items-center gap-1 text-sm text-gold-600"><IconStar />{Number(s.rating).toFixed(1)} <span className="text-muted">({s.reviewCount})</span></p> : null}
      </div>
    </article>
  );
}

const SERVICE_ICONS = [IconScissors, IconFabric, IconRuler];
export function ServiceCard({ s, locale, index = 0 }: { s: Service; locale: Locale; index?: number }) {
  const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
  return (
    <Link href={paths.service(locale, s.slug)} className="group card flex flex-col gap-4 p-7 transition hover:-translate-y-1">
      <span className="grid size-14 place-items-center rounded-full bg-navy-900 text-gold-400 transition group-hover:bg-gold-500 group-hover:text-navy-950">
        {s.icon ? <span className="relative block size-7"><CmsImage media={s.icon} sizes="28px" className="object-contain" /></span> : <Icon />}
      </span>
      <h3 className="text-lg font-extrabold text-navy-900">{s.title}</h3>
      {s.summary && <p className="text-sm leading-7 text-muted">{s.summary}</p>}
      <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-gold-700">{s.ctaLabel || getDict(locale).readMore}<IconArrow /></span>
    </Link>
  );
}

export function ArticleCard({ a, locale }: { a: Article; locale: Locale }) {
  return (
    <article className="card relative overflow-hidden">
      <div className="relative aspect-[16/9] bg-pattern">{a.coverImage && <CmsImage media={a.coverImage} alt={a.title} className="object-cover" />}</div>
      <div className="space-y-2 p-5">
        <p className="text-xs text-muted">{formatDate(a.publishedAt, locale)}{a.category ? ` · ${a.category.name}` : ""}</p>
        <h3 className="font-bold text-navy-900"><Link href={paths.article(locale, a.slug)} className="after:absolute after:inset-0">{a.title}</Link></h3>
        {a.excerpt && <p className="line-clamp-3 text-sm text-muted">{a.excerpt}</p>}
      </div>
    </article>
  );
}

export function Grid({ children, cols = 4 }: { children: React.ReactNode; cols?: 2 | 3 | 4 | 6 }) {
  const c = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 lg:grid-cols-4", 6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" }[cols];
  return <div className={`grid gap-4 sm:gap-6 ${c}`}>{children}</div>;
}

export function SectionHeading({ title, subtitle, eyebrow, action }: { title?: string | null; subtitle?: string | null; eyebrow?: string | null; action?: { label: string; href: string } | null }) {
  if (!title) return null;
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
        <span className="mt-3 block h-0.5 w-14 bg-gold-500" />
        {subtitle && <p className="mt-3 max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {action && <Link href={action.href} className="inline-flex items-center gap-1 text-sm font-bold text-navy-900 hover:text-gold-700">{action.label}<IconArrow /></Link>}
    </div>
  );
}
