"use client";
import { useEffect, useState } from "react";
import { SCENE_ANIMATION_MS, TIMING } from "@/config/scene";
import { useReducedMotion } from "./useReducedMotion";

/**
 * `true` once the hall has finished setting itself up: the scene starts `sceneStartDelayMs` after the splash lifts and
 * its last cushion lands `SCENE_ANIMATION_MS` later. Goes back to `false` as soon as the kiosk leaves the home screen,
 * so the next visitor gets the whole sequence again.
 */
export function useHallSettled(phase) {
  const reduced = useReducedMotion();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (phase !== "home") {
      setSettled(false);
      return undefined;
    }
    // reduced motion: the hall appears already in place, so there is nothing to wait for
    const id = setTimeout(() => setSettled(true), TIMING.sceneStartDelayMs + (reduced ? 0 : SCENE_ANIMATION_MS));
    return () => clearTimeout(id);
  }, [phase, reduced]);
  return settled;
}
