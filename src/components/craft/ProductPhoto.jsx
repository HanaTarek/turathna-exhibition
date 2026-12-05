// PLACE AT: src/components/craft/ProductPhoto.jsx  (NEW FILE)
import Image from "next/image";
import { WovenArt } from "./WovenArt";

/** A product's photo (optimised by next/image) or, until one is added, its woven placeholder. Fills its parent. */
export function ProductPhoto({ product, alt = "", sizes, priority = false }) {
  if (!product.image) return <WovenArt seed={product.art} className="rg-photo" />;
  return (
    <Image
      className="rg-photo"
      src={product.image}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      quality={60}
      draggable={false}
    />
  );
}
