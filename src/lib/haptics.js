/** Short vibration on touch devices that support it. Never throws. */
export function buzz(pattern) {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* unsupported — ignore */
  }
}
