import type { Metadata } from "next";
import { cmsList } from "@/lib/cms";
import { getDict } from "@/lib/i18n";
import { buildMetadata } from "@/lib/seo";
import { localeFrom, str } from "@/lib/page";
import type { Article } from "@/lib/types";
import PageHeader, { Pagination } from "@/components/PageHeader";
import { ArticleCard, Grid } from "@/components/Cards";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  const locale = await localeFrom(params);
  return buildMetadata({ locale, path: "/blog", title: locale === "ar" ? "مدونة نسيج الجوت — دليل الثياب والأقمشة" : "Naseej Al Jute Journal — Thobe & Fabric Guides", description: locale === "ar" ? "نصائح اختيار القماش والمقاسات وأنواع الثياب الخليجية." : "Guides to choosing fabrics, measurements and Gulf thobe styles." });
}

export default async function BlogPage({ params, searchParams }: PageProps<"/[lang]/blog">) {
  const locale = await localeFrom(params);
  const t = getDict(locale);
  const page = Math.max(1, parseInt(str((await searchParams).page)) || 1);
  const { data, pageCount } = await cmsList<Article>("/articles", { locale, sort: ["publishedAt:desc"], populate: { coverImage: true, category: { fields: ["name", "slug"] } }, pagination: { page, pageSize: 12 } });
  return (
    <>
      <PageHeader title={t.blog} crumbs={[{ name: t.home, url: `/${locale}` }, { name: t.blog, url: `/${locale}/blog` }]} />
      <div className="container-x py-12">
        {data.length ? <Grid cols={3}>{data.map((a) => <ArticleCard key={a.documentId} a={a} locale={locale} />)}</Grid> : <p className="py-20 text-center text-muted">{t.noResults}</p>}
        <Pagination page={page} pageCount={pageCount} href={(p) => `/${locale}/blog?page=${p}`} />
      </div>
    </>
  );
}
