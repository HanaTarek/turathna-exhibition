import { notFound } from "next/navigation";
import { getProduct } from "@/lib/crafts";
import { TestViewer } from "./TestViewer";

export default async function ArTestPage({ params }) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product?.model) notFound();
  return <TestViewer src={product.arModel ?? product.model} />;
}
