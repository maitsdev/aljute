import type { Media } from "./types";

const PUBLIC_CMS = (process.env.NEXT_PUBLIC_CMS_URL || "http://localhost:1337").replace(/\/$/, "");

export const mediaUrl = (m?: Media | string | null, format?: "thumbnail" | "small" | "medium" | "large") => {
  if (!m) return null;
  const url = typeof m === "string" ? m : (format && m.formats?.[format]?.url) || m.url;
  if (!url) return null;
  return url.startsWith("http") ? url : `${PUBLIC_CMS}${url}`;
};
