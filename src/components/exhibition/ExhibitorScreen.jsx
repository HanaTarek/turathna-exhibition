"use client";
import { ProductsSection } from "@/components/craft/ProductsSection";
import { StartupMark, StartupQr } from "@/components/craft/StartupsSection";
import { VideoPlayer } from "@/components/craft/VideoPlayer";
import { SITE } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { ExhibitionShell } from "./ExhibitionShell";

export function ExhibitorScreen({ startup: s }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const year = new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG", { useGrouping: false }).format(SITE.edition);
  const facts = s.compare
    ? [[r.compareMakes, s.compare.makes], [r.compareStyle, s.compare.style], [r.compareBest, s.compare.bestFor]].filter(([, v]) => pick(v, lang))
    : [];
  return (
    <ExhibitionShell title={pick(s.name, lang)} tag={pick(s.craftLabel, lang)} backHref="/startups" backLabel={t.ex.back}>
      <div className="ex-col">
        <section className={s.clip ? "rg-card ex-profile ex-profile--clip" : "rg-card ex-profile"}>
          <div className="ex-info">
            <div className="ex-info__head">
              <StartupMark startup={s} lang={lang} />
              <div className="ex-info__id">
                <h2 className="ex-info__name">{pick(s.name, lang)}</h2>
                {s.handle && <bdi dir="ltr" className="rg-handle">@{s.handle}</bdi>}
              </div>
            </div>
            <p className="ex-info__about">{pick(s.about, lang)}</p>
            <ul className="rg-chips">
              {pick(s.makes, lang).map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            {facts.length > 0 && (
              <dl className="ex-facts">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{pick(v, lang)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {s.qr && (
              <div className="ex-follow">
                <StartupQr startup={s} lang={lang} />
                <p>{r.follow}</p>
              </div>
            )}
          </div>
          {s.clip && (
            <div className="ex-clip">
              <VideoPlayer src={s.clip.src} fallbackSrc={s.clip.fallback} poster={s.clip.poster} art={s.clip.art} label={pick(s.clip.title, lang)} />
            </div>
          )}
        </section>
        {s.products.length > 0 && (
          <ProductsSection products={s.products} startups={[s]} title={`${t.ex.products} ${year}`} />
        )}
      </div>
    </ExhibitionShell>
  );
}
