// PLACE AT: src/components/craft/CraftGuide.jsx  (NEW FILE)
"use client";
import { useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { guideTabs } from "./guideTabs";
import { WovenArt } from "./WovenArt";

/**
 * The informative section as up to three tabs: one short panel at a time reads better on a kiosk than a wall of text.
 * A tab with nothing in it is not offered; with nothing at all the section is not drawn.
 * Real tab semantics (arrow keys move between tabs, direction-aware); the stages are a numbered list
 * because they really are a sequence.
 */
export function CraftGuide({ guide, title, kindsTitle }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const tabs = guideTabs(guide);
  const [chosen, setChosen] = useState(null);
  const tab = tabs.includes(chosen) ? chosen : tabs[0];
  const tabRefs = useRef({});
  const num = useMemo(() => new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG"), [lang]);
  const label = { about: r.tabAbout, materials: r.tabMaterials, stages: r.tabStages };

  if (!tabs.length) return null;

  const setTab = (id) => setChosen(id);
  const onKeyDown = (e) => {
    const i = tabs.indexOf(tab);
    const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight"; // the next tab is on the left in RTL
    const back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
    let next = null;
    if (e.key === forward) next = tabs[(i + 1) % tabs.length];
    else if (e.key === back) next = tabs[(i + tabs.length - 1) % tabs.length];
    else if (e.key === "Home") next = tabs[0];
    else if (e.key === "End") next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const groups = [
    [r.materials, guide.materials],
    [r.tools, guide.tools],
  ].filter(([, items]) => items.length);

  return (
    <section className="rg-sec" aria-labelledby="rg-guide-h">
      <h2 id="rg-guide-h" className="rg-h2">
        {title}
      </h2>

      {tabs.length > 1 && (
        <div className="rg-tabs" role="tablist" aria-label={title} onKeyDown={onKeyDown}>
          {tabs.map((id) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`rg-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`rg-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              className={cx("rg-pill", tab === id && "is-on")}
              onClick={() => setTab(id)}
            >
              {label[id]}
            </button>
          ))}
        </div>
      )}

      <div
        className="rg-card rg-panel"
        role={tabs.length > 1 ? "tabpanel" : undefined}
        id={`rg-panel-${tab}`}
        aria-labelledby={tabs.length > 1 ? `rg-tab-${tab}` : undefined}
        tabIndex={0}
      >
        {tab === "about" && (
          <>
            {pick(guide.about.lead, lang) && <p className="rg-lead">{pick(guide.about.lead, lang)}</p>}
            {pick(guide.about.local, lang) && <p className="rg-note">{pick(guide.about.local, lang)}</p>}
            {guide.about.kinds.length > 0 && (
              <>
                <h3 className="rg-h3">{kindsTitle}</h3>
                <ul className="rg-kinds">
                  {guide.about.kinds.map((k) => (
                    <li key={k.id} className="rg-kind">
                      <WovenArt seed={k.art} className="rg-kind__art" />
                      <div>
                        <strong>{pick(k.name, lang)}</strong>
                        <p>{pick(k.text, lang)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        {tab === "materials" && (
          <div className="rg-two">
            {groups.map(([heading, items]) => (
              <div key={heading}>
                <h3 className="rg-h3">{heading}</h3>
                <ul className="rg-list">
                  {items.map((it, i) => (
                    <li key={i}>
                      <strong>{pick(it.name, lang)}</strong>
                      <span>{pick(it.text, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {tab === "stages" && (
          <ol className="rg-steps">
            {guide.stages.map((s, i) => (
              <li key={i} className="rg-step">
                <span className="rg-step__n" aria-hidden="true">
                  {num.format(i + 1)}
                </span>
                <div>
                  <strong>{pick(s.name, lang)}</strong>
                  <p>{pick(s.text, lang)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
