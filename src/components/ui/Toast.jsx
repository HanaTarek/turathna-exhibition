"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TIMING } from "@/config/scene";
import { cx } from "@/lib/cx";
/** Local hook: `show()` displays the toast for a couple of seconds. */
export function useToast(duration = TIMING.toastMs) {
  const [visible, setVisible] = useState(false);
  const timer = useRef(undefined);
  const show = useCallback(() => {
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), duration);
  }, [duration]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { visible, show };
}
/** Pill-shaped message. Positioned by its parent (it floats above the dock). */
export function Toast({ visible, children }) {
  return (
    <div className={cx("toast", visible && "show")} role="status" aria-live="polite">
      {children}
    </div>
  );
}
