"use client";
import { useEffect, useRef, useState } from "react";

/** Temporary: AR with no pop-up and no extra styling. Delete the ar-test folder when done. */
export function TestViewer({ src }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  const [log, setLog] = useState([]);

  useEffect(() => {
    const add = (line) => setLog((l) => [...l, line]);
    import("@google/model-viewer")
      .then(() => setReady(true))
      .catch((e) => add(`library: ${e.message}`));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!ready || !el) return;
    const add = (line) => setLog((l) => [...l, line]);
    const onLoad = () => add(`model loaded, AR available: ${el.canActivateAR}`);
    const onError = (e) => add(`error: ${e.detail?.type ?? "unknown"}`);
    const onAr = (e) => add(`ar-status: ${e.detail.status}`);
    const onTrack = (e) => add(`tracking: ${e.detail.status}`);
    const events = [
      ["load", onLoad],
      ["error", onError],
      ["ar-status", onAr],
      ["ar-tracking", onTrack],
    ];
    events.forEach(([name, fn]) => el.addEventListener(name, fn));
    return () =>
      events.forEach(([name, fn]) => el.removeEventListener(name, fn));
  }, [ready]);

  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        overflow: "auto",
        background: "#fff",
        color: "#000",
      }}
    >
      {ready && (
        <model-viewer
          ref={ref}
          src={src}
          ar
          ar-modes="webxr"
          camera-controls
          style={{ width: "100%", height: "70dvh" }}
        />
      )}
      <pre dir="ltr" style={{ padding: 12, whiteSpace: "pre-wrap" }}>
        {log.join("\n")}
      </pre>
    </main>
  );
}
