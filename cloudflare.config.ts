import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "turathna-exhibition",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-26",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: [
        "/*",
        "!/_next/static/*",
        "!/*/_next/static/*",
        "!/images/*",
        "!/models/*",
        "!/mediapipe/*",
        "!/rug-band-tile.svg",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv({ id: "43ae609cce8543b98bda68ca034350a2" }),
      CRAFTS_SOURCE: bindings.text("sanity"),
      SANITY_PROJECT_ID: bindings.text("72xq56mx"),
      SANITY_DATASET: bindings.text("production"),
    },
  }),
});
