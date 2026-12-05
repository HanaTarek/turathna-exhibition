// PLACE AT: src/components/craft/StartupsSection.jsx  (NEW FILE)
"use client";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { VideoPlayer } from "./VideoPlayer";

/** Round badge: the startup's logo if there is one, otherwise its first letter. */
export function StartupMark({ startup, lang }) {
  return (
    <span className="rg-mark" aria-hidden="true">
      {startup.logo ? (
        <img
          src={startup.logo}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
        />
      ) : (
        pick(startup.mark, lang)
      )}
    </span>
  );
}

/** The Instagram QR code on a white tile (white = scans reliably whatever the page colour). */
export function StartupQr({ startup, lang }) {
  if (!startup.qr) return null;
  return (
    <img
      className="rg-qr"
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
export function StartupsSection({ startups, videos, title, sub, compareTitle }) {
  const { t, lang } = useLanguage();
  const r = t.craft;
  const comparable = startups.filter((s) => s.compare);
  return (
    <section className="rg-sec" aria-labelledby="rg-startups-h">
      <header className="rg-sec__head">
        <h2 id="rg-startups-h" className="rg-h2">
          {title}
        </h2>
        {sub && <p className="rg-sub">{sub}</p>}
      </header>

      <ul className="rg-startups">
        {startups.map((s) => {
          const clip = videos.find((v) => v.id === s.videoId);
          const name = pick(s.name, lang);
          return (
            <li key={s.id} className="rg-card rg-st">
              {clip && (
                <VideoPlayer src={clip.src} poster={clip.poster} art={clip.art} label={pick(clip.title, lang)}>
                  <div className="rg-cap rg-cap--slim">
                    <span className="rg-cap__kind">{r.kindStartup}</span>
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
                  <StartupQr startup={s} lang={lang} />
                  <p>{r.follow}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {comparable.length > 1 && (
        <div className="rg-card rg-compare">
          <table>
            <caption className="rg-h3">{compareTitle}</caption>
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
      )}
    </section>
  );
}
