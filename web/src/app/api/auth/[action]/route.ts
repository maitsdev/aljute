import { NextResponse, type NextRequest } from "next/server";
import { CMS_URL, setTokens, clearTokens, cmsAuthed, getTokens } from "@/lib/session";

const REGISTER_FIELDS = ["username", "email", "password", "fullName", "phone", "accountType", "businessName", "preferredLocale"];

const strapi = (path: string, body: unknown, token?: string) =>
  fetch(`${CMS_URL}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
    cache: "no-store",
  });

export async function POST(req: NextRequest, ctx: RouteContext<"/api/auth/[action]">) {
  const { action } = await ctx.params;
  const body = await req.json().catch(() => ({}));

  if (action === "login" || action === "register") {
    const payload = action === "login"
      ? { identifier: String(body.identifier || ""), password: String(body.password || "") }
      : Object.fromEntries(REGISTER_FIELDS.filter((k) => body[k] !== undefined && body[k] !== "").map((k) => [k, body[k]]));
    const res = await strapi(action === "login" ? "/auth/local" : "/auth/local/register", payload);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return NextResponse.json({ error: json.error || { message: "Login failed" } }, { status: res.status });
    if (!json.jwt) return NextResponse.json({ user: json.user, confirmEmail: true });
    await setTokens(json.jwt, json.refreshToken);
    return NextResponse.json({ user: json.user });
  }

  if (action === "logout") {
    const { access } = await getTokens();
    if (access) await strapi("/auth/logout", {}, access).catch(() => null);
    await clearTokens();
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: { message: "Not found" } }, { status: 404 });
}

/** GET /api/auth/session → { user } (null when logged out). */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/auth/[action]">) {
  const { action } = await ctx.params;
  if (action !== "session") return NextResponse.json({ error: { message: "Not found" } }, { status: 404 });
  const { access, refresh } = await getTokens();
  if (!access && !refresh) return NextResponse.json({ user: null });
  const res = await cmsAuthed("account/me");
  if (!res.ok) return NextResponse.json({ user: null });
  const json = await res.json();
  return NextResponse.json({ user: json.data });
}
