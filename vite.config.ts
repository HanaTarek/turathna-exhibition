import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { staticAssetsAdapter } from "@vinext/cloudflare/cache/static-assets-adapter";
import { imagesOptimizer } from "@vinext/cloudflare/images/images-optimizer";

// Pages are built from this data, so the BUILD must know the source (runtime bindings are too late).
// Public values, same as cloudflare.config.ts; a build variable with the same name overrides them.
process.env.CRAFTS_SOURCE ??= "sanity";
process.env.SANITY_PROJECT_ID ??= "72xq56mx";
process.env.SANITY_DATASET ??= "production";

export default defineConfig({
  plugins: [
    vinext({
      prerender: true, // every page is built at deploy time
      cache: { cdn: staticAssetsAdapter() }, // and served from those files (no KV)
      images: { optimizer: imagesOptimizer() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
