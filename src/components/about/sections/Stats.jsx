"use client";
import { useLanguage } from "@/context/LanguageContext";
import { useInView } from "@/hooks/useInView";
import { cx } from "@/lib/cx";
import { pick } from "@/lib/pick";
import { CountUp } from "../ui/CountUp";

/** The big numbers, on a deep teal band. Each one counts up the first time it is seen. */
export function Stats({ stats }) {
  if (!stats.length) return null;
  return (
    <section className="ab-sec ab-band">
      <ul className="ab-stats" data-count={stats.length}>
        {stats.map((s, i) => (
          <Stat key={`${s.label.en}-${i}`} stat={s} index={i} />
        ))}
      </ul>
    </section>
  );
}

function Stat({ stat, index }) {
  const { lang } = useLanguage();
  const [ref, seen] = useInView({ threshold: 0.4 });
  return (
    <li ref={ref} className={cx("ab-stat ab-reveal", seen && "is-in")} style={{ "--d": `${index * 100}ms` }}>
      <strong className="ab-stat__n">
        <CountUp value={stat.value} prefix={stat.prefix} suffix={stat.suffix} active={seen} />
      </strong>
      <span className="ab-stat__l">{pick(stat.label, lang)}</span>
    </li>
  );
}
