// PLACE AT: src/components/craft/ProductsSection.jsx  (EDITED FILE – replace the existing one)
"use client";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { buzz } from "@/lib/haptics";
import { pick } from "@/lib/pick";
import { ProductDialog } from "./ProductDialog";
import { ProductPhoto } from "./ProductPhoto";
import { SectionHead } from "./SectionHead";

/**
 * Pieces from all the startups. "All" is the default so nobody has to tap to see anything;
 * with two or more workshops that have pieces, one filter pill per workshop narrows it. Tapping a piece opens its dialog.
 */
export function ProductsSection({ products, startups, title, sub }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const startupOf = (id) => startups.find((s) => s.id === id);
  const filters = startups.filter((s) => products.some((p) => p.startup === s.id));
  const list = filter === "all" ? products : products.filter((p) => p.startup === filter);

  return (
    <section className="rg-sec" aria-labelledby="rg-products-h">
      <SectionHead id="rg-products-h" eyebrow={r.eyebrowProducts} title={title} sub={sub} />

      {filters.length > 1 && (
      <div className="rg-tabs rg-tabs--center" role="group" aria-label={r.filterAria}>
        {[{ id: "all", name: r.filterAll }, ...filters.map((s) => ({ id: s.id, name: pick(s.name, lang) }))].map((f) => (
          <button
            key={f.id}
            type="button"
            className={cx("rg-pill", filter === f.id && "is-on")}
            aria-pressed={filter === f.id}
            onClick={() => {
              buzz(10);
              setFilter(f.id);
            }}
          >
            {f.name}
          </button>
        ))}
      </div>
      )}

      <ul className="rg-grid">
        {list.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="rg-item"
              onClick={() => {
                buzz(15);
                setSelected(p);
              }}
            >
              <span className="rg-item__media">
                <ProductPhoto product={p} sizes="(max-width: 640px) 45vw, 30vw" />
                {p.model && <span className="rg-badge">{r.badge3d}</span>}
              </span>
              <span className="rg-item__body">
                <span className="rg-item__text">
                  {p.startup && <span className="rg-item__by">{pick(startupOf(p.startup)?.name, lang)}</span>}
                  <span className="rg-item__name">{pick(p.name, lang)}</span>
                </span>
                <span className="rg-item__go" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
{/* i will add the dialog hereeeeee */}
      {false && <ProductDialog key={selected.id} product={selected} startup={startupOf(selected.startup)} onClose={() => setSelected(null)} />}
    </section>
  );
}
