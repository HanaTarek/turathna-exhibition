"use client";
import { useLanguage } from "@/context/LanguageContext";
import { useInView } from "@/hooks/useInView";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { CountUp } from "../ui/CountUp";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** Who took part: one bar cut into slices, and a few percentage circles. */
export function Participation({ participation }) {
  const { shares, rings } = participation;
  if (!shares.length && !rings.length) return null;
  return (
    <section className="ab-sec">
      <SectionHead head={participation} />
      <div className="ab-panel">
        {shares.length > 0 && <ShareBar shares={shares} />}
        {rings.length > 0 && (
          <ul className="ab-rings" data-count={rings.length}>
            {rings.map((r, i) => (
              <Ring key={`${r.label.en}-${i}`} ring={r} index={i} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function ShareBar({ shares }) {
  const { lang } = useLanguage();
  const [ref, seen] = useInView({ threshold: 0.35 });
  return (
    <div ref={ref} className={cx("ab-shares", seen && "is-in")}>
      {/* the bar is a picture; the legend below carries the same numbers as text */}
      <div className="ab-bar" aria-hidden="true">
        {shares.map((s, i) => (
          <span key={i} className={`ab-bar__seg ab-bar__seg--${i % 4}`} style={{ "--w": s.percent, "--d": `${i * 140}ms` }} />
        ))}
      </div>
      <ul className="ab-legend">
        {shares.map((s, i) => (
          <li key={i}>
            <i className={`ab-dot ab-dot--${i % 4}`} aria-hidden="true" />
            <strong>
              <CountUp value={s.percent} suffix="%" active={seen} />
            </strong>
            <span>
              {pick(s.label, lang)}
              {s.detail && <small> · {pick(s.detail, lang)}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Ring({ ring, index }) {
  const { lang } = useLanguage();
  const [ref, seen] = useInView({ threshold: 0.5 });
  return (
    <Reveal as="li" delay={index * 100} className="ab-ring">
      <div ref={ref} className={cx("ab-ring__dial", seen && "is-in")}>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="ab-ring__track" cx="50" cy="50" r="42" pathLength="100" />
          <circle className="ab-ring__arc" cx="50" cy="50" r="42" pathLength="100" style={{ "--p": ring.percent }} />
        </svg>
        <strong>
          <CountUp value={ring.percent} suffix="%" active={seen} />
        </strong>
      </div>
      <span className="ab-ring__label">{pick(ring.label, lang)}</span>
    </Reveal>
  );
}
