import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ar", "en"];
const CMS_URL = (process.env.CMS_URL || "http://localhost:1337").replace(/\/$/, "");

// Redirect rules from the CMS (Redirect collection), cached in memory for 5 minutes.
let rules: Map<string, { destination: string; permanent: boolean }> | null = null;
let loadedAt = 0;
async function getRules() {
  if (rules && Date.now() - loadedAt < 300_000) return rules;
  try {
    const res = await fetch(`${CMS_URL}/api/seo/redirects`, { signal: AbortSignal.timeout(2000) });
    const json = await res.json();
    rules = new Map((json.data || []).map((r: { source: string; destination: string; permanent: boolean }) => [r.source.replace(/\/$/, "") || "/", r]));
    loadedAt = Date.now();
  } catch {
    rules = rules || new Map();
  }
  return rules;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const rule = (await getRules()).get(pathname.replace(/\/$/, "") || "/");
  if (rule) return NextResponse.redirect(new URL(rule.destination, request.url), rule.permanent ? 308 : 307);

  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();

  // No locale prefix: Arabic is the default; English browsers on the bare domain get /en.
  const prefersEn = pathname === "/" && /^en\b/i.test(request.headers.get("accept-language") || "");
  const url = request.nextUrl.clone();
  url.pathname = `/${prefersEn ? "en" : "ar"}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.png|robots.txt|sitemap.xml|.*\\.[\\w]+$).*)"],
};
