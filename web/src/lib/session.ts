import "server-only";
import { cookies } from "next/headers";

export const CMS_URL = (process.env.CMS_URL || "http://localhost:1337").replace(/\/$/, "");
const ACCESS = "nj_at";
const REFRESH = "nj_rt";
const secure = process.env.NODE_ENV === "production";

export async function getTokens() {
  const store = await cookies();
  return { access: store.get(ACCESS)?.value, refresh: store.get(REFRESH)?.value };
}

export async function setTokens(access?: string, refresh?: string) {
  const store = await cookies();
  const base = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };
  if (access) store.set(ACCESS, access, { ...base, maxAge: 60 * 60 * 24 });
  if (refresh) store.set(REFRESH, refresh, { ...base, maxAge: 60 * 60 * 24 * 30 });
}

export async function clearTokens() {
  const store = await cookies();
  store.delete(ACCESS);
  store.delete(REFRESH);
}

/** Exchange the refresh token for a new access token (rotating the refresh token). */
export async function refreshAccess(): Promise<string | null> {
  const { refresh } = await getTokens();
  if (!refresh) return null;
  const res = await fetch(`${CMS_URL}/api/auth/refresh`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: refresh }), cache: "no-store",
  });
  if (!res.ok) { await clearTokens(); return null; }
  const json = await res.json();
  await setTokens(json.jwt, json.refreshToken);
  return json.jwt as string;
}

/** Server-side authenticated call to Strapi with one automatic refresh on 401. */
export async function cmsAuthed(path: string, init: RequestInit = {}): Promise<Response> {
  const call = (token?: string) =>
    fetch(`${CMS_URL}/api/${path}`, { ...init, cache: "no-store", headers: { ...(init.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const { access } = await getTokens();
  let res = await call(access);
  if (res.status === 401) {
    const fresh = await refreshAccess();
    if (fresh) res = await call(fresh);
  }
  return res;
}
