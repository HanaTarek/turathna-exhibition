/* only the craft pages download this stylesheet (the crafts hub's hraf.css comes from the parent layout) */
import "@/styles/rugs.css";
/* the craft page's own loading placeholder (loading.jsx next to page.jsx) */
import "@/styles/craft-loading.css";
/* the product pop-up's own additions */
import "@/styles/product.css";
import "@/styles/dialog-modern.css";
import "@/styles/modern.css";

/** `modal` is the @modal slot: empty, or the product pop-up while the address is /products/[productId]. */
export default function CraftLayout({ children, modal }) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
