// PLACE AT: src/components/craft/CraftGuide.jsx  (EDITED FILE – replace the existing one)
"use client";
import { useMemo, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { guideTabs } from "./guideTabs";
import { SectionHead } from "./SectionHead";
import { WovenArt } from "./WovenArt";

/**
 * The informative section as up to three tabs: one short panel at a time reads better on a kiosk than a wall of text.
 * A tab with nothing in it is not offered; with nothing at all the section is not drawn.
 * Real tab semantics (arrow keys move between tabs, direction-aware); the stages are a numbered list
 * because they really are a sequence.
 */
export function CraftGuide({ guide, title, sub, kindsTitle }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const tabs = guideTabs(guide);
  const [chosen, setChosen] = useState(null);
  const tab = tabs.includes(chosen) ? chosen : tabs[0];
  const tabRefs = useRef({});
  const num = useMemo(
    () => new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG"),
    [lang],
  );
  const label = {
    about: r.tabAbout,
    materials: r.tabMaterials,
    stages: r.tabStages,
  };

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

  const lead = guide.about ? pick(guide.about.lead, lang) : "";
  const local = guide.about ? pick(guide.about.local, lang) : "";
  const groups = [
    [r.materials, guide.materials],
    [r.tools, guide.tools],
  ].filter(([, items]) => items.length);

  return (
    <section className="rg-sec" aria-labelledby="rg-guide-h">
      <SectionHead
        id="rg-guide-h"
        eyebrow={r.eyebrowGuide}
        title={title}
        sub={sub}
      />

      {tabs.length > 1 && (
        <div
          className="rg-tabs rg-tabs--center rg-tabs--square"
          role="tablist"
          aria-label={title}
          onKeyDown={onKeyDown}
        >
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
            {(lead || local) && (
              <div className="rg-intro">
                {lead && <p className="rg-lead">{lead}</p>}
                {local && <p className="rg-note">{local}</p>}
              </div>
            )}
            {guide.about.kinds.length > 0 && kindsTitle && (
              <h3 className="rg-kinds__title">{kindsTitle}</h3>
            )}
            {guide.about.kinds.length > 0 && (
              <ul className="rg-kinds" aria-label={kindsTitle}>
                {guide.about.kinds.map((k) => (
                  <li key={k.id} className="rg-kind">
                    {k.image ? (
                      <img
                        className="rg-kind__art rg-kind__art--photo"
                        src={k.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    ) : (
                      <WovenArt seed={k.art} className="rg-kind__art" />
                    )}
                    <strong>{pick(k.name, lang)}</strong>
                    <p>{pick(k.text, lang)}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "materials" && (
          <div className="rg-two">
            {groups.map(([heading, items]) => (
              <div key={heading} className="rg-group-card">
                <h3 className="rg-group">{heading}</h3>
                <ul className="rg-list">
                  {items.map((it, i) => (
                    <li key={i}>
                      <strong>{pick(it.name, lang)}</strong>
                      {pick(it.text, lang) && (
                        <span className="rg-list__t">
                          {pick(it.text, lang)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {tab === "stages" && (
          <ol
            className={cx(
              "rg-steps",
              guide.stages.length > 5 && "rg-steps--rows",
            )}
            style={{ "--n": guide.stages.length }}
          >
            {guide.stages.map((s, i) => (
              <li key={i} className="rg-step">
                <span className="rg-step__n" aria-hidden="true">
                  {num.format(i + 1)}
                </span>
                <div className="rg-step__body">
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
