/** Small, framework-free helpers for moving around inside a <video>. */
export const SKIP_SECONDS = 10;

/** Jumps to `seconds`, kept inside the clip. */
export function seekTo(video, seconds) {
  if (!video || !Number.isFinite(video.duration)) return;
  video.currentTime = Math.min(Math.max(seconds, 0), video.duration);
}

export const seekBy = (video, delta) => video && seekTo(video, video.currentTime + delta);

/** 75 → "1:15", 3725 → "1:02:05" */
export function formatTime(seconds) {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const two = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
