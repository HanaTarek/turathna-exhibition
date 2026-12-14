import { ProductDialog } from "@/components/craft/ProductDialog";

/**
 * Intercepts /products/[productId] when it is opened FROM a craft page: the page stays underneath and only this
 * product is fetched. A full load of the same address skips this and renders app/products/[productId] instead.
 */
export default function ProductModalLayout({ children }) {
  return <ProductDialog>{children}</ProductDialog>;
}
