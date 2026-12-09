// PLACE AT: src/components/craft/SectionHead.jsx  (NEW FILE)
import { cx } from "@/lib/cx";

/**
 * The heading block every section opens with: a small gold label, the big title, one line of intro.
 * align="center": all three stacked in the middle.  align="split": title at one end, intro at the other (stacks on phones).
 * The label and the intro are optional; with neither, it is just the title.
 */
export function SectionHead({ id, eyebrow, title, sub, align = "center" }) {
  return (
    <header className={cx("rg-sec__head", `rg-sec__head--${align}`)}>
      <div className="rg-sec__titles">
        {eyebrow && <p className="rg-eyebrow">{eyebrow}</p>}
        <h2 id={id} className="rg-h2">
          {title}
        </h2>
      </div>
      {sub && <p className="rg-sub">{sub}</p>}
    </header>
  );
}
