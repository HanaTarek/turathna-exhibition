"use client";
import { useLanguage } from "@/context/LanguageContext";
import { pick } from "@/lib/pick";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";

/** What visitors find: a ribbon of craft names (two rows, opposite directions) and, when there are photos, a swipeable strip. */
export function Crafts({ crafts }) {
  const { lang } = useLanguage();
  const tags = crafts.tags ? pick(crafts.tags, lang) : [];
  if (!tags.length && !crafts.gallery.length) return null;
  // two rows read as a ribbon; with only a few names one row is enough
  const rows = tags.length > 5 ? [tags.filter((_, i) => i % 2 === 0), tags.filter((_, i) => i % 2 === 1)] : [tags];
  return (
    <section className="ab-sec">
      <SectionHead head={crafts} />
      {tags.length > 0 && (
        <div className="ab-ribbon">
          {rows.map((row, r) => (
            <Marquee key={r} items={row} reverse={r === 1} offset={r} />
          ))}
        </div>
      )}
      {crafts.gallery.length > 0 && (
        <ul className="ab-gallery" aria-label={pick(crafts.title, lang)}>
          {crafts.gallery.map((g, i) => (
            <Reveal as="li" key={g.image} delay={i * 70} className="ab-photo">
              <img
                src={g.image}
                alt={g.caption ? pick(g.caption, lang) : ""}
                loading="lazy"
                decoding="async"
                draggable={false}
                style={g.focus ? { objectPosition: `${g.focus.x * 100}% ${g.focus.y * 100}%` } : undefined}
              />
              {g.caption && <figcaption>{pick(g.caption, lang)}</figcaption>}
            </Reveal>
          ))}
        </ul>
      )}
    </section>
  );
}

/** One endless row: the list is drawn twice and slid by half its width, so the loop has no seam. */
function Marquee({ items, reverse, offset }) {
  return (
    <div className={`ab-marquee${reverse ? " is-reverse" : ""}`}>
      <ul className="ab-marquee__track">
        {[0, 1].map((copy) =>
          items.map((name, i) => (
            <li key={`${copy}-${name}`} className={`ab-chip${(i + offset) % 2 ? " ab-chip--alt" : ""}`} aria-hidden={copy === 1 || undefined}>
              {name}
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
