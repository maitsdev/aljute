import { NextResponse, type NextRequest } from "next/server";
import { cmsAuthed } from "@/lib/session";

/**
 * Same-origin proxy for authenticated Strapi endpoints. The browser never sees the JWT
 * (httpOnly cookie). Only the endpoints the storefront needs are reachable.
 */
const ALLOW = [
  /^account\/me$/,
  /^measurement-profiles(\/[\w-]+)?$/,
  /^orders\/(quote|checkout|me)$/,
  /^orders\/me\/[\w-]+(\/(verify-payment|confirm|amendment|review))?$/,
  /^appointments(\/me)?$/,
  /^inquiries$/,
  /^supplier\/(brand|sales|fabrics(\/[\w-]+(\/availability)?)?)$/,
  /^tailor\/(shop|appointments(\/[\w-]+)?|orders(\/[\w-]+)?|reviews\/[\w-]+\/reply)$/,
  /^upload$/,
];

async function handle(req: NextRequest, ctx: RouteContext<"/api/cms/[...path]">) {
  const { path } = await ctx.params;
  const joined = path.join("/");
  if (!ALLOW.some((re) => re.test(joined))) return NextResponse.json({ error: { message: "Not found" } }, { status: 404 });

  const contentType = req.headers.get("content-type") || undefined;
  const hasBody = !["GET", "HEAD"].includes(req.method);
  const res = await cmsAuthed(`${joined}${req.nextUrl.search}`, {
    method: req.method,
    headers: contentType ? { "Content-Type": contentType } : undefined,
    body: hasBody ? await req.arrayBuffer() : undefined,
  });
  const body = res.status === 204 ? null : await res.arrayBuffer();
  return new NextResponse(body, { status: res.status, headers: { "Content-Type": res.headers.get("content-type") || "application/json", "Cache-Control": "no-store" } });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
