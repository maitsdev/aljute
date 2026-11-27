import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "crypto";

/**
 * Strapi → Settings → Webhooks: POST https://aljute.sa/api/revalidate
 * header "x-revalidate-secret: <REVALIDATE_SECRET>", events entry.publish / unpublish / update / delete.
 */
export async function POST(req: NextRequest) {
  const expected = process.env.REVALIDATE_SECRET || "";
  const given = req.headers.get("x-revalidate-secret") || req.nextUrl.searchParams.get("secret") || "";
  const ok = expected.length > 0 && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!ok) return NextResponse.json({ revalidated: false }, { status: 401 });
  revalidateTag("cms", "max");
  return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
