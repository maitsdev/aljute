import Breadcrumbs from "./Breadcrumbs";

/** Navy title band used on listing pages (Richy-style category header). */
export default function PageHeader({ title, subtitle, crumbs, children }: { title: string; subtitle?: string | null; crumbs: { name: string; url: string }[]; children?: React.ReactNode }) {
  return (
    <section className="bg-pattern text-ivory">
      <div className="container-x py-12 sm:py-16">
        <div className="[&_a]:text-ivory/70 [&_a:hover]:text-gold-400 [&_span[aria-current]]:text-gold-400"><Breadcrumbs items={crumbs} /></div>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <span className="mt-4 block h-0.5 w-16 bg-gold-500" />
        {subtitle && <p className="mt-4 max-w-2xl text-ivory/75">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}

export function FilterChips({ options, current, base, param }: { options: { value: string; label: string }[]; current: string; base: string; param: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === current;
        const href = o.value ? `${base}?${param}=${encodeURIComponent(o.value)}` : base;
        return <a key={o.value || "all"} href={href} aria-current={active ? "true" : undefined} className={`rounded-full border px-4 py-1.5 text-sm font-bold transition ${active ? "border-gold-500 bg-gold-500 text-navy-950" : "border-line bg-white text-navy-900 hover:border-gold-500"}`}>{o.label}</a>;
      })}
    </div>
  );
}

export function Pagination({ page, pageCount, href }: { page: number; pageCount: number; href: (p: number) => string }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="pagination" className="mt-12 flex justify-center gap-2">
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
        <a key={p} href={href(p)} aria-current={p === page ? "page" : undefined} className={`grid size-10 place-items-center rounded-full text-sm font-bold ${p === page ? "bg-navy-900 text-gold-400" : "bg-white text-navy-900 hover:bg-sand"}`}>{p}</a>
      ))}
    </nav>
  );
}
