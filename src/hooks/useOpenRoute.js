"use client";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { buzz } from "@/lib/haptics";

/**
 * Shared "go to this destination" behaviour for every button/card:
 *   null → shows the "Coming soon" toast · "/path" → client navigation · "https://…" → full navigation
 */
export function useOpenRoute(showSoon) {
  const router = useRouter();
  return useCallback(
    (url) => {
      buzz(15);
      if (!url) showSoon();
      else if (url.startsWith("/")) router.push(url);
      else window.location.assign(url);
    },
    [router, showSoon],
  );
}
