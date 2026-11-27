import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bySlug, POP } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import { SITE_URL, paths } from "@/lib/site";
import { mediaUrl } from "@/lib/media";
import { formatDate } from "@/lib/format";
import type { Article } from "@/lib/types";
import Breadcrumbs from "@/components/Breadcrumbs";
import Blocks from "@/components/Blocks";
import CmsImage from "@/components/CmsImage";
import JsonLd from "@/components/JsonLd";

const get = (slug: string, locale: string) => bySlug<Article>("/articles", slug, locale as "ar", { coverImage: true, category: { fields: ["name", "slug"] }, seo: POP.seo });

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const a = await get(slug, locale);
  return a ? buildMetadata({ locale, path: `/blog/${slug}`, seo: a.seo, title: a.title, description: a.excerpt, image: a.coverImage, type: "article" }) : {};
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const locale = await localeFrom(params);
  const { slug } = await params;
  const t = getDict(locale);
  const a = await get(slug, locale);
  if (!a) notFound();
  return (
    <article className="container-x max-w-3xl py-10">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.excerpt, image: mediaUrl(a.coverImage) || undefined, datePublished: a.publishedAt, dateModified: a.updatedAt, inLanguage: locale, author: { "@type": "Person", name: a.authorName || "Naseej Al Jute" }, publisher: { "@id": `${SITE_URL}/#organization` }, mainEntityOfPage: `${SITE_URL}${paths.article(locale, a.slug)}` }} />
      <Breadcrumbs items={[{ name: t.home, url: `/${locale}` }, { name: t.blog, url: `/${locale}/blog` }, { name: a.title, url: paths.article(locale, a.slug) }]} />
      <h1 className="mt-6 text-3xl font-extrabold leading-snug text-navy-900 sm:text-4xl">{a.title}</h1>
      <p className="mt-3 text-sm text-muted">{formatDate(a.publishedAt, locale)}{a.authorName && ` · ${a.authorName}`}{a.readingTimeMinutes ? ` · ${a.readingTimeMinutes} min` : ""}</p>
      {a.coverImage && <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl"><CmsImage media={a.coverImage} alt={a.title} priority sizes="(max-width:768px) 100vw, 768px" className="object-cover" /></div>}
      <div className="mt-8"><Blocks blocks={a.content} /></div>
    </article>
  );
}
