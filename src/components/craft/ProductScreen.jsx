"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { LangToggle } from "@/components/ui/LangToggle";
import { AR, ASSETS } from "@/config/scene";
import { useLanguage } from "@/context/LanguageContext";
import { useIdleReset } from "@/hooks/useIdleReset";
import { useWakeLock } from "@/hooks/useWakeLock";
import { pick } from "@/lib/pick";
import { CloseIcon } from "./ProductDialog";
import { ProductDetails } from "./ProductDetails";
import { ProductNotice } from "./ProductNotice";
import { ScrollHint } from "@/components/ui/ScrollHint";

/** Same patience as the craft page. */
const IDLE_MS = 90_000;

/**
 * /products/[productId] opened directly (typed, shared, refreshed): the same preview panel on a page of its own,
 * with no craft page behind it. `product` = null shows `notice` ("missing" or "error") instead.
 */
export function ProductScreen({ product = null, notice = "missing", onRetry }) {
  const { t, lang, setLang } = useLanguage();
  const r = t.craft;
  const router = useRouter();
  const backHref = product ? `/hraf/${product.craft.slug}` : "/hraf";
  const backLabel = product ? pick(product.craft.label, lang) : r.backToCrafts;

  useWakeLock();
  useIdleReset(
    useCallback(() => {
      setLang("ar");
      router.push("/");
    }, [router, setLang]),
    IDLE_MS,
  );

  return (
    <main className="rg">
      <div className="rg-wrap">
        <div className="rg-page rg-page--product">
          <header className="rg-head">
            <Link href="/" className="rg-logo-link" prefetch={false}>
              <Image
                className="rg-logo"
                src={ASSETS.logo}
                width={1000}
                height={Math.round(1000 / AR)}
                alt="تراثنا · Turathna"
                sizes="(orientation: portrait) 40vw, 20vw"
                loading="eager"
                draggable={false}
              />
            </Link>
            <nav className="rg-bar" aria-label={t.mainNavAria}>
              <Link href={backHref} className="lang-toggle" prefetch={false}>
                {backLabel}
              </Link>
              <LangToggle />
            </nav>
          </header>

          <article className="rg-solo" aria-labelledby="rg-dialog-title">
            <div className="rg-dialog__panel">
              <Link href={backHref} className="rg-close" aria-label={t.close} prefetch={false}>
                <CloseIcon />
              </Link>
              {product ? (
                <ProductDetails key={product.id} product={product} standalone />
              ) : (
                <ProductNotice kind={notice} onRetry={onRetry} standalone />
              )}
            </div>
          </article>
        </div>
        <ScrollHint />
      </div>
    </main>
  );
}
