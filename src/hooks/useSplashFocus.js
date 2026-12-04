"use client";
import { useEffect } from "react";
import { useKiosk } from "@/context/KioskContext";
/** Keyboard users returning to the splash get focus on it (so the next key press works). */
export function useSplashFocus(ref) {
  const { phase, viaKeyRef } = useKiosk();
  useEffect(() => {
    if (phase === "splash" && viaKeyRef.current) ref.current?.focus({ preventScroll: true });
  }, [phase, viaKeyRef, ref]);
}
