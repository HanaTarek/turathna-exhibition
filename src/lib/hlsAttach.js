/**
 * Connects a <video> to an HLS stream (".m3u8") with automatic quality, like YouTube:
 *  - the video is cut into 2-second pieces in several qualities (360p / 720p / 1080p);
 *  - playback starts as soon as the FIRST piece arrives, the rest keeps loading while it plays;
 *  - if the connection gets slow the player moves to a lower quality, and back up when it recovers.
 *
 * hls.js (the library that does this in Chrome / Edge / Firefox) is loaded with import() on the first tap only,
 * so it costs nothing on the page itself. Browsers with no Media Source support (old iPhones) play HLS natively.
 */
const HLS_MIME = "application/vnd.apple.mpegurl";

export const isHlsSource = (src) => typeof src === "string" && /\.m3u8(?:$|\?)/i.test(src);

const NATIVE = { destroy() {} };

/** Resolves with an object that has destroy(). Rejects if this browser cannot play HLS at all. */
export async function attachHls(video, src, { onFatal } = {}) {
  const hasMse = "MediaSource" in window || "ManagedMediaSource" in window;
  if (!hasMse && video.canPlayType(HLS_MIME)) {
    video.src = src;
    return NATIVE;
  }

  const { default: Hls } = await import("hls.js");
  if (!Hls.isSupported()) {
    if (video.canPlayType(HLS_MIME)) {
      video.src = src;
      return NATIVE;
    }
    throw new Error("HLS is not supported in this browser");
  }

  const bigScreen = window.innerWidth >= 1200; // the exhibition screen is on a fast local network: start higher
  const hls = new Hls({
    capLevelToPlayerSize: true, // never load 1080p for a player that is 400px wide
    abrEwmaDefaultEstimate: bigScreen ? 6_000_000 : 1_000_000, // first guess of the speed (bits/s) until it is measured
    maxBufferLength: 20, // seconds kept ready ahead of the playhead
    maxMaxBufferLength: 30,
    backBufferLength: 10, // seconds kept behind it
    startFragPrefetch: true,
  });

  let retries = 0;
  hls.on(Hls.Events.FRAG_LOADED, () => {
    retries = 0;
  });
  hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
    // handy while testing: inspect the <video> element to see which quality is playing (data-hls-height="720")
    video.dataset.hlsHeight = String(hls.levels[data.level]?.height ?? "");
  });
  hls.on(Hls.Events.ERROR, (_e, data) => {
    if (!data.fatal) return;
    const d = Hls.ErrorDetails;
    // the playlist itself cannot be loaded or read (CORS, 404, wrong address): retrying will not help
    if ([d.MANIFEST_LOAD_ERROR, d.MANIFEST_LOAD_TIMEOUT, d.MANIFEST_PARSING_ERROR, d.LEVEL_LOAD_ERROR].includes(data.details)) {
      hls.destroy();
      onFatal?.();
      return;
    }
    if (data.type === Hls.ErrorTypes.NETWORK_ERROR && retries++ < 3) hls.startLoad();
    else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && retries++ < 3) hls.recoverMediaError();
    else {
      hls.destroy();
      onFatal?.();
    }
  });

  hls.attachMedia(video);
  hls.loadSource(src);
  return hls;
}
