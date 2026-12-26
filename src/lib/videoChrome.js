"use client";
import { useEffect } from "react";

const HIDE_AFTER_MS = 3000;

/**
 * Shows the player's controls on mouse move / touch and hides them after a pause, like YouTube.
 * Only sets `data-ui` on the player (no React render); CSS keeps the bar visible whenever the clip is paused.
 */
export function useAutoHide(childRef) {
  useEffect(() => {
    const player = childRef.current?.closest(".rg-player");
    if (!player) return;
    let timer;
    let swallow = false;
    const hide = () => {
      clearTimeout(timer);
      delete player.dataset.ui;
    };
    const show = () => {
      clearTimeout(timer);
      player.dataset.ui = "on";
      timer = setTimeout(hide, HIDE_AFTER_MS);
    };
    // touch screens have no hover: a tap on a playing video with hidden controls only brings them back
    const down = (e) => {
      swallow = e.pointerType === "touch" && !player.dataset.ui && player.classList.contains("is-playing");
      show();
    };
    const click = (e) => {
      if (swallow && e.target.closest(".rg-player__hit")) e.stopPropagation();
      swallow = false;
    };
    const leave = (e) => e.pointerType === "mouse" && hide();
    const events = [["pointermove", show], ["pointerdown", down, true], ["pointerleave", leave], ["click", click], ["keydown", show]];
    events.forEach(([name, fn, capture]) => player.addEventListener(name, fn, capture));
    show();
    return () => {
      hide();
      events.forEach(([name, fn, capture]) => player.removeEventListener(name, fn, capture));
    };
  }, [childRef]);
}

/** Full screen for the whole player (our controls come along). iPhone only allows its own player for the <video>. */
export function toggleFullscreen(player) {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (player.requestFullscreen) player.requestFullscreen().catch(() => {});
  else player.querySelector("video")?.webkitEnterFullscreen?.();
}
