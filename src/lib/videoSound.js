/** One sound setting for every video on the site: set it once and the next clip keeps it. */
let sound = { volume: 1, muted: false };
const listeners = new Set();

export const getSound = () => sound;

export function setSound(change) {
  sound = { ...sound, ...change };
  listeners.forEach((listener) => listener());
}

export function subscribeSound(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function applySound(video) {
  if (!video) return;
  video.muted = sound.muted;
  video.volume = sound.volume;
}

export function toggleMute() {
  const silent = sound.muted || sound.volume === 0;
  setSound({ muted: !silent, volume: sound.volume || 0.5 });
}

/** iPhone and iPad ignore `video.volume` (only the side buttons change it), so no slider is offered there. */
export function canSetVolume() {
  const probe = document.createElement("video");
  probe.volume = 0.5;
  return probe.volume === 0.5;
}
