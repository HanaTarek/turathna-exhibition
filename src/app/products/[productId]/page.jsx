import { notFound } from "next/navigation";
import { CraftScreen } from "@/components/craft/CraftScreen";
import { ProductDetails } from "@/components/craft/ProductDetails";
import { ProductDialog } from "@/components/craft/ProductDialog";
import { ProductScreen } from "@/components/craft/ProductScreen";
import { getCraft, getCraftSlugs, getProduct } from "@/lib/crafts";
import { describe } from "@/lib/seo";

export const revalidate = false; // static: rebuilt on each deploy

/** Every product on show is built ahead of time. */
export async function generateStaticParams() {
  const crafts = await Promise.all((await getCraftSlugs()).map(getCraft));
  return crafts.filter(Boolean).flatMap((c) => c.products.map((p) => ({ productId: p.id })));
}

export async function generateMetadata({ params }) {
  const { productId } = await params;
  const product = await getProduct(productId);
  if (!product) return {};
  const maker = product.startup?.name.ar;
  return {
    title: `${product.name.ar} | ${product.name.en}`,
    description: describe(product.desc.ar, `${product.name.ar} من ${product.craft.label.ar}${maker ? `، صناعة ${maker}` : ""}، في معرض تراثنا.`),
  };
}

/**
 * /products/[productId] — opened directly, shared or refreshed. It looks the same as when it is opened from the craft
 * page: the piece's craft page behind, the pop-up on top. (Only if that craft cannot be loaded does the piece get a page of its own.)
 */
export default async function ProductPage({ params }) {
  const { productId } = await params;
  const product = await getProduct(productId); // same request as generateMetadata: React cache() runs it once
  if (!product) notFound();
  const craft = await getCraft(product.craft.slug);
  if (!craft) return <ProductScreen product={product} />;
  return (
    <>
      <CraftScreen key={craft.slug} craft={craft} />
      <ProductDialog closeTo={`/hraf/${craft.slug}`}>
        <ProductDetails key={product.id} product={product} />
      </ProductDialog>
    </>
  );
}
