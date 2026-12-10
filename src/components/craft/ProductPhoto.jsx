// PLACE AT: src/components/craft/ProductPhoto.jsx  (EDITED FILE – replace the existing one)
"use client";
import Image from "next/image";
import { cx } from "@/lib/cx";
import { useImgReady } from "@/lib/useImgReady";
import { WovenArt } from "./WovenArt";

/**
 * A product's photo (optimised by next/image) or, until one is added, its woven placeholder. Fills its parent.
 * While the photo loads, a soft shimmer fills the box; when it arrives it fades in from a blur.
 */
export function ProductPhoto({ product, alt = "", sizes, priority = false }) {
  const { ready, imgProps } = useImgReady(product.image);
  if (!product.image)
    return <WovenArt seed={product.art} className="rg-photo" />;
  return (
    <>
      <span className={cx("rg-skel", ready && "is-done")} aria-hidden="true" />
      <Image
        className={cx("rg-photo", "rg-fade", ready && "is-ready")}
        src={product.image}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        quality={60}
        draggable={false}
        {...imgProps}
      />
    </>
  );
}
