import Link from "next/link";
import JsonLd from "./JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export default function Breadcrumbs({ items }: { items: { name: string; url: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="text-sm text-muted">
      <JsonLd data={breadcrumbJsonLd(items)} />
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={it.url} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden className="text-gold-600">/</span>}
            {i === items.length - 1 ? <span aria-current="page" className="text-navy-900">{it.name}</span> : <Link href={it.url} className="hover:text-gold-700">{it.name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
