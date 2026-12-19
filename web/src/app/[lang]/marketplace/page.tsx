import type { Metadata } from "next";
import Link from "next/link";
import qs from "qs";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import { SITE_URL, paths } from "@/lib/site";
import { mk, type ShopCard } from "@/lib/marketplace";
import JsonLd from "@/components/JsonLd";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShopGrid from "@/components/marketplace/ShopGrid";
import { Pagination } from "@/components/PageHeader";

const CMS_URL = (process.env.CMS_URL || "http://localhost:1337").replace(/\/$/, "");

type ShopsResponse = { data: ShopCard[]; meta: { pagination: { total: number; pageCount: number } } };
type Stats = { shops: number; verifiedShops: number; completedOrders: number; cities: number };

async function fetchJson<T>(path: string, query: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(`${CMS_URL}/api${path}?${qs.stringify(query)}`, { next: { revalidate: 120, tags: ["cms"] } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps<"/[lang]/marketplace">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const m = mk(locale);
  return buildMetadata({ locale, path: "/marketplace", title: `${m.marketplace} — ${m.heroTitle}`, description: m.heroText.slice(0, 160) });
}

const SORTS = ["rating", "price_asc", "price_desc", "fastest", "reviews"] as const;

export default async function MarketplacePage({ params, searchParams }: PageProps<"/[lang]/marketplace">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const m = mk(locale);
  const sp = await searchParams;
  const f = {
    q: str(sp.q).slice(0, 80), city: str(sp.city).slice(0, 80), specialty: str(sp.specialty).slice(0, 80),
    sort: (SORTS as readonly string[]).includes(str(sp.sort)) ? str(sp.sort) : "rating",
    verified: str(sp.verified) === "true", maxPrice: str(sp.maxPrice).replace(/\D/g, "").slice(0, 6),
  };
  const page = Math.max(1, parseInt(str(sp.page)) || 1);
  const [shops, stats] = await Promise.all([
    fetchJson<ShopsResponse>("/marketplace/shops", { locale, page, pageSize: 12, ...f, verified: f.verified ? "true" : undefined, maxPrice: f.maxPrice || undefined }),
    fetchJson<{ data: Stats }>("/marketplace/stats", {}),
  ]);
  const list = shops?.data || [];
  const href = (p: number) => `/${locale}/marketplace?${qs.stringify({ ...f, verified: f.verified || undefined, maxPrice: f.maxPrice || undefined, page: p })}#shops`;
  const sortLabel: Record<string, string> = { rating: m.sortRating, price_asc: m.sortPriceAsc, price_desc: m.sortPriceDesc, fastest: m.sortFastest, reviews: m.sortReviews };

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: m.shops, itemListElement: list.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}${paths.tailor(locale, s.slug)}`, name: s.name })) }} />

      {/* Hero */}
      <section className="bg-pattern text-ivory">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:py-24">
          <div>
            <Breadcrumbs items={[{ name: t.home, url: `/${locale}` }, { name: m.marketplace, url: `/${locale}/marketplace` }]} />
            <p className="eyebrow mt-6 text-gold-400">{m.heroEyebrow}</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{m.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-ivory/80">{m.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#shops" className="btn-gold">{m.browseShops}</a>
              <a href="#how" className="btn-outline-gold">{m.howItWorks}</a>
            </div>
          </div>
          {stats?.data && (
            <dl className="grid grid-cols-2 gap-4">
              {[[stats.data.shops, m.shops], [stats.data.verifiedShops, m.verified], [stats.data.cities, m.cities], [stats.data.completedOrders, m.completed]].map(([n, label]) => (
                <div key={String(label)} className="rounded-2xl border border-gold-500/30 bg-navy-950/40 p-6 text-center">
                  <dd className="text-4xl font-extrabold text-gold-400">{n}</dd><dt className="mt-1 text-sm text-ivory/70">{label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="container-x scroll-mt-28 py-16">
        <h2 className="text-center text-3xl font-extrabold text-navy-900">{m.howItWorks}</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {m.steps.map(([title, text], i) => (
            <li key={title} className="card p-6">
              <span className="text-4xl font-extrabold text-gold-500/60">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 text-lg font-extrabold text-navy-900">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Shops */}
      <section id="shops" className="scroll-mt-28 bg-sand py-16">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-extrabold text-navy-900">{m.shops} <span className="text-base font-bold text-muted">({shops?.meta.pagination.total ?? 0})</span></h2>
          </div>
          <form method="get" action={`/${locale}/marketplace#shops`} className="card mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <label className="lg:col-span-2"><span className="label text-xs">{m.search}</span><input name="q" defaultValue={f.q} className="input" /></label>
            <label><span className="label text-xs">{m.city}</span><input name="city" defaultValue={f.city} className="input" /></label>
            <label><span className="label text-xs">{m.specialty}</span><input name="specialty" defaultValue={f.specialty} className="input" /></label>
            <label><span className="label text-xs">{m.maxPrice}</span><input name="maxPrice" type="number" min="0" dir="ltr" defaultValue={f.maxPrice} className="input" /></label>
            <label><span className="label text-xs">{m.sort}</span><select name="sort" defaultValue={f.sort} className="input">{SORTS.map((s) => <option key={s} value={s}>{sortLabel[s]}</option>)}</select></label>
            <label className="flex items-center gap-2 text-sm lg:col-span-5"><input type="checkbox" name="verified" value="true" defaultChecked={f.verified} className="accent-navy-900" />{m.verifiedOnly}</label>
            <button className="btn-navy">{m.apply}</button>
          </form>
          <p className="mt-4 text-xs text-muted">{m.compareHint}</p>
          <div className="mt-4"><ShopGrid locale={locale} shops={list} /></div>
          <Pagination page={page} pageCount={shops?.meta.pagination.pageCount || 1} href={href} />
        </div>
      </section>

      {/* Guarantees */}
      <section className="container-x py-16">
        <h2 className="text-center text-3xl font-extrabold text-navy-900">{m.guaranteeTitle}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {m.guarantees.map(([title, text]) => (
            <div key={title} className="card border-t-4 border-t-gold-500 p-7">
              <h3 className="text-lg font-extrabold text-navy-900">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* For shops */}
      <section className="bg-pattern text-ivory">
        <div className="container-x flex flex-wrap items-center justify-between gap-8 py-14">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold">{m.forShopsTitle}</h2>
            <p className="mt-3 leading-8 text-ivory/80">{m.forShopsText}</p>
          </div>
          <Link href={`/${locale}/register?type=tailor`} className="btn-gold">{m.listShop}</Link>
        </div>
      </section>
    </>
  );
}
