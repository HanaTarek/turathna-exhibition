// PLACE AT: src/lib/useImgReady.js  (NEW FILE)
import { useCallback, useState } from "react";

/**
 * Tells you when an <img> has finished loading, so the page can show a shimmer until then and fade the picture in.
 * Spread `imgProps` on the <img> (or on next/image). It also catches pictures that were already cached before React
 * attached, and a picture that fails to load counts as "done" so the shimmer never runs forever.
 * It follows `src`: a new address starts the loading state again.
 */
export function useImgReady(src) {
  const [doneSrc, setDoneSrc] = useState(null);
  const ref = useCallback(
    (el) => {
      if (el && el.complete) setDoneSrc(src);
    },
    [src],
  );
  const done = () => setDoneSrc(src);
  return {
    ready: Boolean(src) && doneSrc === src,
    imgProps: { ref, onLoad: done, onError: done },
  };
}
