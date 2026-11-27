"use client";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

/** Browser → Next.js proxy (/api/cms/...) → Strapi, with the session cookie attached server-side. */
export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const res = await fetch(`/api/cms/${path.replace(/^\//, "")}`, {
    method: init.method || (init.body || init.form ? "POST" : "GET"),
    headers: init.form ? undefined : { "Content-Type": "application/json" },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    cache: "no-store",
  });
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json?.error?.message || res.statusText || "Request failed", res.status);
  return json as T;
}

export async function auth<T = unknown>(action: "login" | "register" | "logout" | "session", body?: unknown): Promise<T> {
  const res = await fetch(`/api/auth/${action}`, {
    method: action === "session" ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json?.error?.message || "Request failed", res.status);
  return json as T;
}
