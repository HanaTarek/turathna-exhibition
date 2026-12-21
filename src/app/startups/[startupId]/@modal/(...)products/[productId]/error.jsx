"use client";
import { ProductNotice } from "@/components/craft/ProductNotice";

export default function ProductModalError({ retry }) {
  return <ProductNotice kind="error" onRetry={() => retry()} />;
}
