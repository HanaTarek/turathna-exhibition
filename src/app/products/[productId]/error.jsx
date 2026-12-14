"use client";
import { ProductScreen } from "@/components/craft/ProductScreen";

export default function ProductError({ retry }) {
  return <ProductScreen notice="error" onRetry={() => retry()} />;
}
