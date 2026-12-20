// PLACE AT: src/hooks/useDeviceKind.js  (NEW FILE)
"use client";
import { useSyncExternalStore } from "react";

/**
 * "phone" (phone or tablet: Android, iPhone, iPad) · "desktop" (everything else, kiosk screens included) · null while
 * the server renders / before the browser has answered (so server and browser agree on the first paint).
 *
 * Used to pick the carpet experience: phones get the native AR of <model-viewer>, desktops keep the camera try-on.
 * A touch-screen PC is still "desktop": it has no ARCore / AR Quick Look.
 */
const subscribe = () => () => {}; // the kind of device never changes while the page is open
function read() {
  const ua = navigator.userAgent || "";
  const iPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPadOS pretends to be a Mac
  const phone =
    /Android|iPhone|iPad|iPod/i.test(ua) ||
    iPadOS ||
    navigator.userAgentData?.mobile === true;
  return phone ? "phone" : "desktop";
}
export const useDeviceKind = () =>
  useSyncExternalStore(subscribe, read, () => null);
