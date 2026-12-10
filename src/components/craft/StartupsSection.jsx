// PLACE AT: src/components/craft/StartupsSection.jsx  (EDITED FILE – replace the existing one)
"use client";
import { useMemo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { useImgReady } from "@/lib/useImgReady";
import { SectionHead } from "./SectionHead";
import { VideoPlayer } from "./VideoPlayer";

/** Round badge: the startup's logo if there is one, otherwise its first letter. */
export function StartupMark({ startup, lang }) {
  const { ready, imgProps } = useImgReady(startup.logo);
  return (
    <span className="rg-mark" aria-hidden="true">
      {startup.logo ? (
        <>
          <span className={cx("rg-skel", ready && "is-done")} />
          <img
            className={cx("rg-fade", ready && "is-ready")}
            src={startup.logo}
            alt=""
            width={200}
            height={200}
            draggable={false}
            loading="lazy"
            decoding="async"
            {...imgProps}
          />
        </>
      ) : (
        pick(startup.mark, lang)
      )}
    </span>
  );
}

/** The Instagram QR code on a white tile (white = scans reliably whatever the page colour). */
export function StartupQr({ startup, lang }) {
  const { ready, imgProps } = useImgReady(startup.qr);
  if (!startup.qr) return null;
  return (
    <img
      className={cx("rg-qr", "rg-fade", ready && "is-ready")}
      {...imgProps}
      src={startup.qr}
      alt={`QR · ${startup.handle ? `@${startup.handle} · ` : ""}${pick(startup.name, lang)}`}
      width={164}
      height={164}
      draggable={false}
    />
  );
}

/**
 * The craft's startups side by side, then (with two or more that have comparison data) a table that answers
 * "how are they different?" row by row.
 * Each card: workshop clip · what it makes · QR to follow it. The clip is the same one the slideshow shows.
 */
export function StartupsSection({
  startups,
  videos,
  title,
  sub,
  compareTitle,
}) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const comparable = startups.filter((s) => s.compare);
  const pad = useMemo(
    () =>
      new Intl.NumberFormat(lang === "en" ? "en" : "ar-EG", {
        minimumIntegerDigits: 2,
      }),
    [lang],
  );
  return (
    <section className="rg-sec" aria-labelledby="rg-startups-h">
      <SectionHead
        id="rg-startups-h"
        eyebrow={r.eyebrowStartups}
        title={title}
        sub={sub}
        align="split"
      />

      <ul className="rg-startups">
        {startups.map((s, i) => {
          const clip = videos.find((v) => v.id === s.videoId);
          const name = pick(s.name, lang);
          return (
            <li key={s.id} className="rg-card rg-st">
              {clip && (
                <VideoPlayer
                  src={clip.src}
                  fallbackSrc={clip.fallback}
                  poster={clip.poster}
                  art={clip.art}
                  label={pick(clip.title, lang)}
                >
                  <div className="rg-cap rg-cap--slim">
                    <span className="rg-cap__kind">{r.kindStartup}</span>
                    <span className="rg-cap__n" aria-hidden="true">
                      {pad.format(i + 1)}
                    </span>
                  </div>
                </VideoPlayer>
              )}
              <div className="rg-st__head">
                <StartupMark startup={s} lang={lang} />
                <div>
                  <h3 className="rg-st__name">{name}</h3>
                  {s.handle && (
                    <bdi dir="ltr" className="rg-handle">
                      @{s.handle}
                    </bdi>
                  )}
                </div>
              </div>
              <p className="rg-st__about">{pick(s.about, lang)}</p>
              <ul className="rg-chips">
                {pick(s.makes, lang).map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
              {s.qr && (
                <div className="rg-st__follow">
                  <p>{r.follow}</p>
                  <StartupQr startup={s} lang={lang} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {comparable.length > 1 && (
        <div className="rg-card rg-compare">
          <div className="rg-compare__intro">
            <p className="rg-eyebrow rg-eyebrow--on-dark">{r.eyebrowCompare}</p>
            <h3 id="rg-compare-h" className="rg-compare__title">
              {compareTitle}
            </h3>
          </div>
          <div className="rg-compare__scroll">
            <table aria-labelledby="rg-compare-h">
              <thead>
                <tr>
                  <td />
                  {comparable.map((s) => (
                    <th key={s.id} scope="col">
                      {pick(s.name, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["makes", r.compareMakes],
                  ["style", r.compareStyle],
                  ["bestFor", r.compareBest],
                ].map(([key, rowTitle]) => (
                  <tr key={key}>
                    <th scope="row">{rowTitle}</th>
                    {comparable.map((s) => (
                      <td key={s.id} data-startup={pick(s.name, lang)}>
                        {pick(s.compare[key], lang)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
