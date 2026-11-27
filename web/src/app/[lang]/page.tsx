import type { Metadata } from "next";
import { cms, POP } from "@/lib/cms";
import { buildMetadata } from "@/lib/seo";
import { localeFrom } from "@/lib/page";
import type { Section, Seo } from "@/lib/types";
import Sections, { SECTIONS_POPULATE } from "@/components/Sections";

type Home = { title: string; sections?: Section[]; seo?: Seo };
const getHome = (locale: string) => cms<Home>("/homepage", { locale, populate: { sections: SECTIONS_POPULATE, seo: POP.seo } });

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const locale = await localeFrom(params);
  const home = await getHome(locale);
  return buildMetadata({ locale, path: "", seo: home?.seo, title: home?.title });
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const locale = await localeFrom(params);
  const home = await getHome(locale);
  return <Sections sections={home?.sections} locale={locale} />;
}
