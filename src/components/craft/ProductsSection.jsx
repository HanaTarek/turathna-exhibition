"use client";
import Link from "next/link";
import { useState } from "react";
import { useDeviceKind } from "@/hooks/useDeviceKind";
import { useLanguage } from "@/context/LanguageContext";
import { useProgressiveList } from "@/hooks/useProgressiveList";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { ProductPhoto } from "./ProductPhoto";
import { SectionHead } from "./SectionHead";

/**
 * Pieces from all the startups. "All" is the default so nobody has to tap to see anything;
 * with two or more workshops that have pieces, one filter pill per workshop narrows it.
 * Each piece links to /products/[id]; from here Next shows it as a pop-up and fetches only that piece.
 */
export function ProductsSection({ products, startups, title, sub }) {
  const { t, lang } = useLanguage();
  const device = useDeviceKind();
  const r = t.craft;
  const [filter, setFilter] = useState("all");
  const startupOf = (id) => startups.find((s) => s.id === id);
  const filters = startups.filter((s) =>
    products.some((p) => p.startup === s.id),
  );
  const list =
    filter === "all" ? products : products.filter((p) => p.startup === filter);
  const { count, hasMore, markerRef, reset } = useProgressiveList(list.length);

  return (
    <section className="rg-sec" aria-labelledby="rg-products-h">
      <SectionHead
        id="rg-products-h"
        eyebrow={r.eyebrowProducts}
        title={title}
        sub={sub}
      />

      {filters.length > 1 && (
        <div
          className="rg-tabs rg-tabs--center"
          role="group"
          aria-label={r.filterAria}
        >
          {[
            { id: "all", name: r.filterAll },
            ...filters.map((s) => ({ id: s.id, name: pick(s.name, lang) })),
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={cx("rg-pill", filter === f.id && "is-on")}
              aria-pressed={filter === f.id}
              onClick={() => {
                buzz(10);
                setFilter(f.id);
                reset();
              }}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}

      <ul className="rg-grid">
        {list.slice(0, count).map((p) => (
          <li key={p.id}>
            <Link
              href={`/products/${encodeURIComponent(p.id)}`}
              className="rg-item"
              prefetch={false} // nothing about a product is fetched until it is tapped
              scroll={false}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()} // kiosk: no "open in new tab" menu on a long press
              onClick={() => buzz(15)}
            >
              <span className="rg-item__media">
                <ProductPhoto
                  product={p}
                  sizes="(max-width: 640px) 45vw, 30vw"
                />
                {(p.hasModel || p.hasTryOn) && (
                  <span className="rg-badges">
                    {p.hasModel && (
                      <span className="rg-badge">{r.badge3d}</span>
                    )}
                    {p.hasTryOn && (!p.floorTry || device === "phone") && (
                      <span className="rg-badge rg-badge--try">
                        {r.badgeTry}
                      </span>
                    )}
                  </span>
                )}
              </span>
              <span className="rg-item__body">
                <span className="rg-item__text">
                  {p.startup && (
                    <span className="rg-item__by">
                      {pick(startupOf(p.startup)?.name, lang)}
                    </span>
                  )}
                  <span className="rg-item__name">{pick(p.name, lang)}</span>
                </span>
                <span className="rg-item__go" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {hasMore && <div ref={markerRef} aria-hidden="true" />}
    </section>
  );
}
