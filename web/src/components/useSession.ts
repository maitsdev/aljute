"use client";
import { useEffect, useState, useCallback } from "react";
import { auth } from "@/lib/client-api";

export type SessionUser = {
  id: number; documentId: string; username: string; email: string; fullName?: string | null; phone?: string | null;
  accountType: "customer" | "supplier" | "tailor"; role: string; preferredLocale?: string;
  fabricBrand?: { documentId: string; name: string; slug: string; moderationStatus: string; reviewNote?: string | null; isLive: boolean } | null;
  tailorShop?: { documentId: string; name: string; slug: string; moderationStatus: string; reviewNote?: string | null; isLive: boolean } | null;
};

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try { setUser((await auth<{ user: SessionUser | null }>("session")).user); } catch { setUser(null); }
    setLoading(false);
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- load the session once on mount
  useEffect(() => { reload(); }, [reload]);
  return { user, loading, reload };
}
