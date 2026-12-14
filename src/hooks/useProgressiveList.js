"use client";
import { useEffect, useState } from "react";

/**
 * Draws a long grid a batch at a time as the visitor scrolls towards its end, with no buttons and no visible change.
 * Returns how many items to render and a ref for an empty marker placed after the grid (render it while `hasMore`).
 * The count lives in state, so it survives opening and closing a product (the page stays mounted).
 */
export function useProgressiveList(total, batch = 24) {
  const [count, setCount] = useState(batch);
  const [marker, setMarker] = useState(null);
  const hasMore = count < total;

  useEffect(() => {
    if (!marker) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setCount((c) => c + batch);
      },
      // the craft page scrolls inside .rg, not the window: the margin only works against that box
      { root: marker.closest(".rg"), rootMargin: "0px 0px 800px 0px" },
    );
    io.observe(marker);
    return () => io.disconnect();
  }, [marker, batch, count]); // `count`: observe again, so a marker that is still in range loads the next batch

  return { count, hasMore, markerRef: setMarker, reset: () => setCount(batch) };
}
