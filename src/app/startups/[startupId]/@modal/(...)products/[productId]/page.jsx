import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/craft/ProductDetails";
import { getProduct } from "@/lib/crafts";

export default async function ProductModalPage({ params }) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product) notFound();
  return <ProductDetails key={product.id} product={product} />;
}
