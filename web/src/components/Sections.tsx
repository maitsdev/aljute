import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import type { Section, Product, Fabric, Category, FabricBrand, Service, Testimonial, Faq, TailorShop, Media, LinkT, Block } from "@/lib/types";
import { cms, POP } from "@/lib/cms";
import { mediaUrl } from "@/lib/media";
import { faqJsonLd } from "@/lib/seo";
import { ProductCard, FabricCard, CategoryCard, BrandCard, ServiceCard, TailorCard, Grid, SectionHeading } from "./Cards";
import HeroSlider from "./HeroSlider";
import ThobeArt from "./ThobeArt";
import CmsImage from "./CmsImage";
import Blocks, { SimpleMarkdown } from "./Blocks";
import JsonLd from "./JsonLd";
import { IconStar, IconChevron } from "./Icons";

/** Strapi populate for the page-builder dynamic zone (2 levels where needed). */
export const SECTIONS_POPULATE = {
  on: {
    "sections.hero-slider": { populate: { slides: { populate: { image: true, mobileImage: true, cta: true } } } },
    "sections.category-showcase": { populate: { categories: { populate: { image: true } } } },
    "sections.product-carousel": { populate: { category: { fields: ["documentId", "slug"] }, products: { populate: POP.productCard }, viewAll: true } },
    "sections.fabric-carousel": { populate: { brand: { fields: ["documentId", "slug"] }, fabrics: { populate: POP.fabricCard }, viewAll: true } },
    "sections.brand-strip": { populate: { brands: { populate: { logo: true } } } },
    "sections.services-grid": { populate: { services: { populate: { icon: true } } } },
    "sections.promo-banner": { populate: { image: true, cta: true } },
    "sections.image-text": { populate: { image: true, cta: true } },
    "sections.rich-text": { populate: "*" },
    "sections.testimonials": { populate: { testimonials: { populate: { avatar: true } } } },
    "sections.faq-list": { populate: { faqs: true } },
    "sections.stats": { populate: { items: true } },
    "sections.tailor-shop-list": { populate: { viewAll: true } },
    "sections.customizer-cta": { populate: { image: true, cta: true, steps: true } },
    "sections.partner-cta": { populate: { image: true, supplierCta: true, tailorCta: true } },
    "sections.features": { populate: { items: { populate: { icon: true } } } },
  },
};

const link = (l?: LinkT | null) => (l?.url ? { label: l.label, href: l.url } : null);

function Band({ children, tone = "light", className = "" }: { children: React.ReactNode; tone?: "light" | "sand" | "navy"; className?: string }) {
  const bg = tone === "navy" ? "bg-pattern text-ivory" : tone === "sand" ? "bg-sand" : "";
  return <section className={`${bg} py-16 sm:py-20 ${className}`}><div className="container-x">{children}</div></section>;
}

/** Shown when the CMS hero has no slides yet: navy pattern, wordmark headline and a thobe illustration. */
function DefaultHero({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  return (
    <section className="bg-pattern relative overflow-hidden text-ivory">
      <div className="absolute -end-40 -top-40 size-[34rem] rounded-full bg-gold-500/10 blur-3xl" />
      <div className="container-x relative grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="eyebrow text-gold-400">{t.since}</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.25] sm:text-6xl">
            {locale === "ar" ? <>ثوبك… <span className="text-gold-500">مفصّل على مقاسك</span></> : <>Your thobe, <span className="text-gold-500">tailored to you</span></>}
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-ivory/75">
            {locale === "ar" ? "أقمشة فاخرة من أفضل العلامات، تقنيات حديثة، وحرفية كلاسيكية في قلب المدينة المنورة." : "Premium fabrics from leading brands, modern technology and classical craftsmanship in the heart of Madinah."}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={`/${locale}/design-your-thobe`} className="btn-gold">{t.designThobe}</Link>
            <Link href={`/${locale}/fabrics`} className="btn-outline-gold">{t.fabrics}</Link>
          </div>
        </div>
        <div className="relative mx-auto flex h-[22rem] w-full max-w-md items-end justify-center gap-4 sm:h-[28rem]">
          <ThobeArt color="#F4F1EA" collar="classic-royal" className="h-full drop-shadow-2xl" />
          <ThobeArt color="#1B3765" collar="round" pocket="hidden" sederi="none" className="absolute -bottom-2 end-0 h-3/4 opacity-90 drop-shadow-2xl" />
        </div>
      </div>
    </section>
  );
}

async function productsFor(s: Section, locale: Locale): Promise<Product[]> {
  const limit = (s.limit as number) || 8;
  const manual = (s.products as Product[]) || [];
  if (s.source === "manual" && manual.length) return manual.slice(0, limit);
  const filters: Record<string, unknown> = {};
  if (s.source === "featured") filters.isFeatured = { $eq: true };
  if (s.source === "category" && (s.category as Category | null)?.documentId) filters.categories = { documentId: { $eq: (s.category as Category).documentId } };
  return (await cms<Product[]>("/products", { locale, filters, sort: s.source === "latest" ? ["createdAt:desc"] : ["sortOrder:asc", "createdAt:desc"], populate: POP.productCard, pagination: { limit } })) || [];
}

async function fabricsFor(s: Section, locale: Locale): Promise<Fabric[]> {
  const limit = (s.limit as number) || 8;
  const manual = (s.fabrics as Fabric[]) || [];
  if (s.source === "manual" && manual.length) return manual.slice(0, limit);
  const filters: Record<string, unknown> = { isAvailable: { $eq: true } };
  if (s.source === "featured") filters.isFeatured = { $eq: true };
  if (s.source === "brand" && (s.brand as FabricBrand | null)?.documentId) filters.brand = { documentId: { $eq: (s.brand as FabricBrand).documentId } };
  return (await cms<Fabric[]>("/fabrics", { locale, filters, sort: ["createdAt:desc"], populate: POP.fabricCard, pagination: { limit } })) || [];
}

async function SectionView({ s, locale }: { s: Section; locale: Locale }) {
  const t = getDict(locale);
  const title = s.title as string | undefined;
  const subtitle = s.subtitle as string | undefined;

  switch (s.__component) {
    case "sections.hero-slider": {
      const slides = ((s.slides as { title: string; subtitle?: string; eyebrow?: string; image?: Media; mobileImage?: Media; cta?: LinkT; textPosition?: string }[]) || [])
        .filter((x) => x.image)
        .map((x) => ({ title: x.title, subtitle: x.subtitle, eyebrow: x.eyebrow, image: mediaUrl(x.image)!, mobileImage: mediaUrl(x.mobileImage), alt: x.image?.alternativeText || x.title, cta: x.cta ? { label: x.cta.label, url: x.cta.url } : null, textPosition: x.textPosition }));
      return slides.length ? <HeroSlider slides={slides} autoplay={s.autoplay as boolean} intervalMs={s.intervalMs as number} /> : <DefaultHero locale={locale} />;
    }
    case "sections.category-showcase": {
      const cats = (s.categories as Category[]) || [];
      if (!cats.length) return null;
      return (
        <Band>
          <SectionHeading title={title} subtitle={subtitle} />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-6">{cats.map((c) => <CategoryCard key={c.documentId} c={c} locale={locale} />)}</div>
        </Band>
      );
    }
    case "sections.product-carousel": {
      const items = await productsFor(s, locale);
      if (!items.length) return null;
      return (
        <Band>
          <SectionHeading title={title} subtitle={subtitle} action={link(s.viewAll as LinkT)} />
          <Grid>{items.map((p) => <ProductCard key={p.documentId} p={p} locale={locale} />)}</Grid>
        </Band>
      );
    }
    case "sections.fabric-carousel": {
      const items = await fabricsFor(s, locale);
      if (!items.length) return null;
      return (
        <Band tone="sand">
          <SectionHeading title={title} subtitle={subtitle} action={link(s.viewAll as LinkT)} />
          <Grid>{items.map((f) => <FabricCard key={f.documentId} f={f} locale={locale} />)}</Grid>
        </Band>
      );
    }
    case "sections.brand-strip": {
      let brands = (s.brands as FabricBrand[]) || [];
      if (!brands.length) brands = (await cms<FabricBrand[]>("/fabric-brands", { locale, populate: { logo: true }, sort: ["sortOrder:asc"], pagination: { limit: 12 } })) || [];
      if (!brands.length) return null;
      return (
        <Band>
          <SectionHeading title={title} subtitle={subtitle} action={{ label: t.viewAll, href: `/${locale}/brands` }} />
          <Grid cols={6}>{brands.map((b) => <BrandCard key={b.documentId} b={b} locale={locale} />)}</Grid>
        </Band>
      );
    }
    case "sections.services-grid": {
      let services = (s.services as Service[]) || [];
      if (!services.length) services = (await cms<Service[]>("/services", { locale, sort: ["sortOrder:asc"], populate: { icon: true } })) || [];
      return (
        <Band tone="sand">
          <SectionHeading title={title} subtitle={subtitle} />
          <Grid cols={3}>{services.map((sv, i) => <ServiceCard key={sv.documentId} s={sv} locale={locale} index={i} />)}</Grid>
        </Band>
      );
    }
    case "sections.promo-banner": {
      const v = s.variant as string;
      const tone = v === "gold" ? "bg-gold-500 text-navy-950" : v === "light" ? "bg-sand text-navy-900" : "bg-pattern text-ivory";
      const cta = s.cta as LinkT | undefined;
      return (
        <section className="container-x py-10">
          <div className={`relative grid overflow-hidden rounded-2xl md:grid-cols-2 ${tone}`}>
            <div className="relative z-10 p-10 sm:p-14">
              {typeof s.eyebrow === "string" && s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
              <h2 className="mt-2 text-3xl font-extrabold">{title}</h2>
              {typeof s.text === "string" && <p className="mt-4 opacity-80">{s.text}</p>}
              {cta && <Link href={cta.url} className={`mt-8 ${v === "gold" ? "btn-navy" : "btn-gold"}`}>{cta.label}</Link>}
            </div>
            {s.image ? <div className="relative min-h-60"><CmsImage media={s.image as Media} className="object-cover" /></div> : null}
          </div>
        </section>
      );
    }
    case "sections.image-text": {
      const cta = s.cta as LinkT | undefined;
      return (
        <Band>
          <div className={`grid items-center gap-10 md:grid-cols-2 ${s.imagePosition === "end" ? "md:[&>*:first-child]:order-2" : ""}`}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-pattern">{s.image ? <CmsImage media={s.image as Media} className="object-cover" /> : null}</div>
            <div>
              {title && <h2 className="section-title mb-4">{title}</h2>}
              <Blocks blocks={s.body as Block[]} />
              {cta && <Link href={cta.url} className="btn-navy mt-4">{cta.label}</Link>}
            </div>
          </div>
        </Band>
      );
    }
    case "sections.rich-text":
      return <Band><div className="mx-auto max-w-3xl"><Blocks blocks={s.body as Block[]} /></div></Band>;
    case "sections.testimonials": {
      const list = (s.testimonials as Testimonial[]) || [];
      if (!list.length) return null;
      return (
        <Band tone="navy">
          {title && <h2 className="mb-10 text-center text-3xl font-extrabold">{title}</h2>}
          <div className="grid gap-6 md:grid-cols-3">
            {list.map((q) => (
              <figure key={q.documentId} className="rounded-2xl border border-gold-500/20 bg-navy-800/60 p-7">
                <div className="flex gap-0.5 text-gold-500">{Array.from({ length: q.rating || 5 }).map((_, i) => <IconStar key={i} />)}</div>
                <blockquote className="mt-4 leading-8 text-ivory/85">“{q.quote}”</blockquote>
                <figcaption className="mt-5 font-bold text-gold-400">{q.name}{q.subtitle && <span className="block text-sm font-normal text-ivory/60">{q.subtitle}</span>}</figcaption>
              </figure>
            ))}
          </div>
        </Band>
      );
    }
    case "sections.faq-list": {
      const faqs = (s.faqs as Faq[]) || [];
      if (!faqs.length) return null;
      return (
        <Band>
          <JsonLd data={faqJsonLd(faqs)} />
          <div className="mx-auto max-w-3xl">
            <SectionHeading title={title} />
            <FaqList faqs={faqs} />
          </div>
        </Band>
      );
    }
    case "sections.stats": {
      const items = (s.items as { value: string; label: string }[]) || [];
      return (
        <Band tone="navy">
          {title && <h2 className="mb-10 text-center text-3xl font-extrabold">{title}</h2>}
          <dl className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {items.map((it) => <div key={it.label} className="flex flex-col-reverse"><dt className="mt-2 text-sm text-ivory/70">{it.label}</dt><dd className="text-4xl font-extrabold text-gold-500">{it.value}</dd></div>)}
          </dl>
        </Band>
      );
    }
    case "sections.tailor-shop-list": {
      const shops = (await cms<TailorShop[]>("/tailor-shops", {
        locale, filters: s.featuredOnly ? { isFeatured: { $eq: true } } : {}, sort: ["isFeatured:desc", "isVerified:desc", "name:asc"],
        populate: { coverImage: true, address: true }, pagination: { limit: (s.limit as number) || 6 },
      })) || [];
      if (!shops.length) return null;
      return (
        <Band>
          <SectionHeading title={title} subtitle={subtitle} action={link(s.viewAll as LinkT)} />
          <Grid cols={3}>{shops.map((sh) => <TailorCard key={sh.documentId} s={sh} locale={locale} />)}</Grid>
        </Band>
      );
    }
    case "sections.customizer-cta": {
      const steps = (s.steps as { title: string }[]) || [];
      const cta = s.cta as LinkT | undefined;
      return (
        <section className="bg-pattern overflow-hidden text-ivory">
          <div className="container-x grid items-center gap-10 py-16 md:grid-cols-[1fr_auto] md:py-20">
            <div>
              <p className="eyebrow text-gold-400">{t.yourDesign}</p>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h2>
              {typeof s.text === "string" && <p className="mt-4 max-w-xl text-ivory/75">{s.text}</p>}
              <ol className="mt-8 grid gap-3 sm:grid-cols-4">
                {steps.map((st, i) => (
                  <li key={st.title} className="flex items-center gap-3 rounded-xl border border-gold-500/25 bg-navy-800/50 p-3 text-sm font-bold">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-500 text-navy-950">{i + 1}</span>{st.title}
                  </li>
                ))}
              </ol>
              <Link href={cta?.url || `/${locale}/design-your-thobe`} className="btn-gold mt-10">{cta?.label || t.startDesign}</Link>
            </div>
            <div className="hidden h-80 w-56 md:block">
              {s.image ? <div className="relative h-full"><CmsImage media={s.image as Media} className="object-contain" /></div> : <ThobeArt color="#FBF8F2" collar="french" placket="visible-buttons" sleeve="cufflinks" sederi="classic-sederi" className="h-full drop-shadow-2xl" />}
            </div>
          </div>
        </section>
      );
    }
    case "sections.partner-cta": {
      const a = s.supplierCta as LinkT | undefined;
      const b = s.tailorCta as LinkT | undefined;
      return (
        <section className="container-x py-12">
          <div className="relative overflow-hidden rounded-2xl border border-gold-200 bg-gradient-to-br from-gold-100 via-ivory to-sand p-10 text-center sm:p-14">
            <h2 className="section-title">{title}</h2>
            {typeof s.text === "string" && <p className="mx-auto mt-4 max-w-2xl text-muted">{s.text}</p>}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {a && <Link href={a.url} className="btn-navy">{a.label}</Link>}
              {b && <Link href={b.url} className="btn-outline">{b.label}</Link>}
            </div>
          </div>
        </section>
      );
    }
    case "sections.features": {
      const items = (s.items as { title: string; text?: string; icon?: Media }[]) || [];
      return (
        <Band>
          <SectionHeading title={title} />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it) => <div key={it.title} className="border-s-2 border-gold-500 ps-4"><h3 className="font-bold text-navy-900">{it.title}</h3>{it.text && <p className="mt-1 text-sm text-muted">{it.text}</p>}</div>)}
          </div>
        </Band>
      );
    }
    default:
      return null;
  }
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white">
      {faqs.map((f) => (
        <details key={f.documentId} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-navy-900">{f.question}<IconChevron className="size-5 shrink-0 text-gold-600 transition group-open:rotate-180" /></summary>
          <div className="mt-3 text-muted"><SimpleMarkdown text={f.answer} /></div>
        </details>
      ))}
    </div>
  );
}

export default async function Sections({ sections, locale }: { sections?: Section[] | null; locale: Locale }) {
  if (!sections?.length) return null;
  return <>{sections.map((s) => <SectionView key={`${s.__component}-${s.id}`} s={s} locale={locale} />)}</>;
}
