import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n";
import type { Global, MenuItem } from "@/lib/types";
import Logo from "./Logo";
import CmsImage from "./CmsImage";
import CartButton from "./CartButton";
import MobileNav from "./MobileNav";
import LanguageSwitch from "./LanguageSwitch";
import { IconSearch, IconUser, IconChevron } from "./Icons";

function fallbackMenu(l: Locale): MenuItem[] {
  const t = getDict(l);
  return [
    { label: t.home, url: `/${l}` }, { label: t.thobes, url: `/${l}/thobes` }, { label: t.fabrics, url: `/${l}/fabrics` },
    { label: t.designThobe, url: `/${l}/design-your-thobe` }, { label: t.services, url: `/${l}/services` }, { label: t.tailors, url: `/${l}/tailors-in-madinah` },
  ];
}

export default function Header({ locale, global }: { locale: Locale; global: Global | null }) {
  const t = getDict(locale);
  const menu = global?.headerMenu?.length ? global.headerMenu : fallbackMenu(locale);
  return (
    <header className="sticky top-0 z-40">
      <div className="bg-navy-950 text-center text-xs text-gold-200">
        <p className="container-x py-2">{global?.announcementBar || t.since}</p>
      </div>
      <div className="bg-navy-900 shadow-lg shadow-navy-950/20">
        <div className="container-x flex h-20 items-center justify-between gap-4">
          <div className="flex items-center gap-1 lg:hidden">
            <MobileNav items={menu} labels={{ menu: t.menu, close: t.close }} extra={[{ label: t.designThobe, href: `/${locale}/design-your-thobe` }, { label: t.account, href: `/${locale}/account` }]} />
          </div>
          {global?.logoLight ? (
            <Link href={`/${locale}`} className="relative block h-14 w-40"><CmsImage media={global.logoLight} alt={global.siteName} className="object-contain" sizes="160px" priority /></Link>
          ) : <Logo locale={locale} />}

          <nav aria-label="main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {menu.map((item) => (
                <li key={item.url} className="group relative">
                  <Link href={item.url} className="flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-bold text-ivory transition hover:text-gold-400">
                    {item.label}{item.children?.length ? <IconChevron className="size-3.5 opacity-70" /> : null}
                  </Link>
                  {item.children?.length ? (
                    <div className="invisible absolute start-1/2 top-full z-50 w-[34rem] -translate-x-1/2 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 rtl:translate-x-1/2">
                      <div className="grid grid-cols-[1fr_12rem] overflow-hidden rounded-xl border-t-2 border-gold-500 bg-white shadow-2xl">
                        <div className="p-6">
                          <Link href={item.url} className="mb-3 block text-xs font-bold text-gold-700">{t.all} {item.label}</Link>
                          <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
                            {item.children.map((c) => <li key={c.url}><Link href={c.url} className="block rounded py-1.5 text-sm text-navy-900 hover:text-gold-700">{c.label}</Link></li>)}
                          </ul>
                        </div>
                        <div className="bg-pattern relative flex flex-col justify-end p-5 text-ivory">
                          {item.image && <CmsImage media={item.image} className="object-cover opacity-60" sizes="200px" />}
                          <p className="relative text-lg font-extrabold">{item.label}</p>
                          <Link href={item.url} className="relative mt-3 text-sm font-bold text-gold-400">{t.shopNow} ←</Link>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-0.5">
            <Link href={`/${locale}/search`} className="rounded-full p-2 text-ivory hover:text-gold-400" aria-label={t.search}><IconSearch /></Link>
            <LanguageSwitch locale={locale} label={t.language} />
            <Link href={`/${locale}/account`} className="hidden rounded-full p-2 text-ivory hover:text-gold-400 sm:block" aria-label={t.account}><IconUser /></Link>
            <CartButton locale={locale} label={t.cart} />
          </div>
        </div>
      </div>
    </header>
  );
}
