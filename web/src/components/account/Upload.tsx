"use client";
import Image from "next/image";
import { useState } from "react";
import { api } from "@/lib/client-api";
import { mediaUrl } from "@/lib/media";

export type UploadedMedia = { id: number; url: string };

/** Uploads to Strapi's media library through the proxy and returns media ids. */
export default function Upload({ value, onChange, multiple = false, label }: { value: UploadedMedia[]; onChange: (v: UploadedMedia[]) => void; multiple?: boolean; label: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true); setError(null);
    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      const res = await api<UploadedMedia[]>("upload", { form });
      onChange(multiple ? [...value, ...res.map(({ id, url }) => ({ id, url }))] : res.slice(0, 1).map(({ id, url }) => ({ id, url })));
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
    e.target.value = "";
  };
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex flex-wrap gap-2">
        {value.map((m) => (
          <div key={m.id} className="relative size-20 overflow-hidden rounded-lg border border-line">
            <Image src={mediaUrl(m.url)!} alt="" fill sizes="80px" className="object-cover" />
            <button type="button" onClick={() => onChange(value.filter((x) => x.id !== m.id))} className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-navy-900 text-xs text-ivory" aria-label="remove">×</button>
          </div>
        ))}
        {(multiple || !value.length) && (
          <label className="grid size-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line text-2xl text-muted hover:border-gold-500">
            {busy ? "…" : "+"}
            <input type="file" accept="image/*" multiple={multiple} onChange={pick} className="sr-only" />
          </label>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
