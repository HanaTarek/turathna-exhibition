"use client";
import { useInView } from "@/hooks/useInView";
import { cx } from "@/lib/cx";

/** Fades and lifts its content in the first time it scrolls into view. `delay` (ms) staggers neighbours. */
export function Reveal({ as: Tag = "div", delay = 0, className, style, children, ...rest }) {
  const [ref, seen] = useInView();
  return (
    <Tag ref={ref} className={cx("ab-reveal", seen && "is-in", className)} style={{ "--d": `${delay}ms`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}
