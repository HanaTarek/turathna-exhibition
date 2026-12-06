# Turathna × Sanity — setup guide

## 0. The picture (read this once)

```
 Editors ──► Sanity Studio  (https://<name>.sanity.studio, hosted by Sanity — NOT part of the website)
                 │ saves content + uploads .mp4 / images / .glb
                 ▼
            Sanity (content + files)
                 │                         │
   webhook 1 ────┤                         └── webhook 2 ──► GitHub Action "Convert new videos to HLS"
   (revalidate)  │                                             mp4 → ffmpeg → 240/360/720p HLS pieces
                 ▼                                             → Cloudflare R2 → writes `hlsUrl` back into the video
        Next.js website (Vercel)  ◄─────────────────────────────────────────────┘
        reads content with GROQ, plays HLS with hls.js
```

* **The Studio is a separate little project in `studio/`.** It has its own `package.json` and `node_modules`, and is
  deployed with `sanity deploy` — never by Vercel, never by `next build`.
* **Until a video finishes converting (a few minutes), the website plays the plain mp4.** After that it switches to HLS
  automatically (`coalesce(video.hlsUrl, video.file…)` in `src/lib/crafts/sources/sanity.js`).
* **Content model** (what editors see):

| Document | Contains |
|---|---|
| **Craft** | status (published / coming soon), position, card name/image/clip, page heading, **craft videos**, about / kinds / materials / tools / stages, optional page headings |
| **Startup / Workshop** | belongs to **one craft** (reference), logo, about, Instagram + QR, "makes" tags, comparison row, optional **workshop video** |
| **Product** | belongs to **one workshop**, photo, description, material/size/technique, optional **3D model (.glb)** |

A workshop's video automatically appears in its craft's video slideshow, and the workshop's card plays it. A product
appears under its craft through its workshop.

---

## 1. Why your earlier Studio failed to deploy (most likely causes)

I could not see your error, so these are the usual culprits — all avoided by the layout below:

1. **Node too old.** Sanity 6 needs **Node ≥ 22.12**. Check with `node -v`. (Install Node 22 LTS from nodejs.org if lower.)
2. **Studio inside the Next.js app** (`/studio` route or a folder under `src/`). Next's build, ESLint and your strict
   Content-Security-Policy (`default-src 'self'`, `frame-ancestors 'none'`) all fight with the Studio, and the two projects
   share one `package.json` / React version.
3. **Studio hostname already taken.** `*.sanity.studio` names are global; `turathna` may be used. Pick another.
4. **Not logged in / wrong project ID** (`npx sanity login`).
5. Running `sanity deploy` from the wrong folder (it must be run **inside `studio/`**).

---

## 2. Create the Sanity project

1. Go to **https://www.sanity.io/manage** → sign in → **Create new project**. Name: `Turathna`. Dataset: **production**
   (public/default is fine — your content is not secret).
2. On the project page copy the **Project ID** (looks like `k3x9a2bd`).
3. Open **`studio/project.ts`** and replace `REPLACE_WITH_YOUR_PROJECT_ID`. Optionally change `studioHost`
   (your Studio URL will be `https://<studioHost>.sanity.studio`). **This is the only file you edit in `studio/`.**

## 3. Where the Studio goes

Put the `studio/` folder from this download **at the root of your repo, next to `src/`**:

```
turathna/
├── src/            ← the website
├── public/
├── scripts/
├── studio/         ← the Sanity Studio (own package.json, own node_modules)
├── .github/workflows/convert-videos.yml
├── next.config.mjs
└── package.json
```

(`eslint.config.mjs` already ignores `studio/**`, and `studio/.gitignore` keeps its `node_modules` out of git.)

## 4. Run it locally

```bash
node -v                # must be v22.12 or higher
cd studio
npm install
npm run dev            # opens http://localhost:3333
```

Log in with the same account (Google/GitHub/email). You should see **Craft**, **Startup / Workshop**, **Product**.

## 5. Deploy it (get the public Studio URL)

```bash
cd studio
npx sanity login       # once
npm run deploy         # = sanity deploy
```

* If it asks for a **hostname**, type one (e.g. `turathna`). "Already taken" → try another and update `studioHost` in `project.ts`.
* If it adds an `appId` to `sanity.cli.ts`, keep and commit that line.
* Result: `https://<your-name>.sanity.studio`. Share it with whoever adds content (invite them in
  sanity.io/manage → **Members**).

Quick checks if it still fails: `npm run build` inside `studio/` shows the real error; delete `studio/node_modules` and
`npm install` again; make sure you are in `studio/`, not the root.

---

## 6. Connect the website

Create/edit **`.env.local`** (see `.env.example`) and add the same variables in **Vercel → Settings → Environment Variables**:

```
CRAFTS_SOURCE=sanity
SANITY_PROJECT_ID=<your project id>
SANITY_DATASET=production
REVALIDATE_SECRET=<long random string>
R2_PUBLIC_URL=<your R2 public URL, section 8>
```

> ⚠️ **Do not switch to `CRAFTS_SOURCE=sanity` before the Studio has content** — the site then shows Sanity's (empty)
> data instead of `src/data/crafts/rugs.js`. Keep `static` until you have entered at least the Rugs craft
> (or ask me for a one-time import script).
>
> ⚠️ Your uploaded zip contained `.env.local` with a real `REVALIDATE_SECRET`. Generate a new one and never zip/commit `.env*` files.

## 7. Adding content (the editor's workflow)

Always create in this order, because each level points at the previous one:

1. **Craft** → status *Coming soon* (card only) or *Published* (page opens), a **position** number, **card name**, **web address**
   (click *Generate*), titles, card image. Add **craft videos** (descriptive ones), and the About / materials / tools / stages.
2. **Startup / Workshop** → pick its **Craft**, add logo, about, Instagram link + QR, "makes" tags, comparison row, and (optionally)
   the **workshop video**. It then shows under that craft.
3. **Product** → pick its **Workshop**, add photo, text, specs, and (when you have it) the **3D model `.glb`**
   (not Draco-compressed, ideally < 5 MB). The 3D button appears by itself.

Press **Publish** (not just save). Drafts never reach the website.

**Videos:** upload the normal `.mp4` into the video field and publish. Its line shows *"converting…"* and flips to
*"streaming ready ✓"* a few minutes later (needs section 8). Replacing the mp4 later re-converts automatically.

---

## 8. Automatic HLS (adaptive quality, starts after the first 2-second piece)

Your repo already has the converter (`scripts/process-videos.mjs` + `.github/workflows/convert-videos.yml`). It needs:

### 8.1 Cloudflare R2 bucket
1. Cloudflare dashboard → **R2** → create bucket (e.g. `turathna-videos`).
2. Bucket → **Settings → Public access**: enable the `r2.dev` URL (or connect a custom domain). Copy it → `R2_PUBLIC_URL`
   (no trailing slash).
3. Bucket → **Settings → CORS policy**:
   ```json
   [{ "AllowedOrigins": ["https://YOUR-SITE.vercel.app", "https://your-domain.com", "http://localhost:3000"],
      "AllowedMethods": ["GET", "HEAD"], "AllowedHeaders": ["*"], "MaxAgeSeconds": 86400 }]
   ```
   (Without this, hls.js cannot read the playlist.)
4. R2 → **Manage API tokens** → create a token with **Object Read & Write** on that bucket → you get an Access Key ID and Secret.

### 8.2 Sanity write token
sanity.io/manage → your project → **API → Tokens → Add API token** → permissions **Editor** → copy once.

### 8.3 GitHub secrets (repo → Settings → Secrets and variables → Actions)
`SANITY_PROJECT_ID`, `SANITY_DATASET` (`production`), `SANITY_WRITE_TOKEN`, `R2_ACCOUNT_ID`, `R2_BUCKET`,
`R2_PUBLIC_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
The workflow file must be on the repo's **default branch** for webhooks to trigger it. Test once with
**Actions → Convert new videos to HLS → Run workflow**.

### 8.4 Two Sanity webhooks (sanity.io/manage → API → Webhooks → Create)

**Webhook 1 – refresh the website after any edit**
* URL: `https://YOUR-SITE/api/revalidate` · Method **POST**
* Trigger on: Create, Update, Delete · Filter: `_type in ["craft","startup","product"]`
* HTTP header: `x-revalidate-secret` = your `REVALIDATE_SECRET` · Projection: leave empty

**Webhook 2 – start the video converter (only when a video is new/replaced)**
* URL: `https://api.github.com/repos/<OWNER>/<REPO>/dispatches` · Method **POST**
* Trigger on: Create, Update
* Filter:
  ```
  _type in ["craft","startup"] && (
    (defined(video.file) && video.file.asset._ref != coalesce(video.hlsSource, "")) ||
    count(videos[defined(video.file) && video.file.asset._ref != coalesce(video.hlsSource, "")]) > 0
  )
  ```
  (This also stops the converter from re-triggering itself when it writes `hlsUrl` back.)
* Projection: `{"event_type": "convert-videos"}`
* HTTP headers: `Authorization: Bearer <GitHub token>` · `Accept: application/vnd.github+json`
  (GitHub → Settings → Developer settings → Fine-grained tokens → limited to this repo, permission **Contents: Read and write**,
  which is what the dispatch endpoint requires.)

### 8.5 Settings in the code (already done)
`next.config.mjs` now adds your `R2_PUBLIC_URL` to the CSP (`connect-src` / `media-src`), so the streams are not blocked.
**Set `R2_PUBLIC_URL` before `next build`/deploy.**

---

## 9. Checklist when something does not show

| Symptom | Check |
|---|---|
| Craft missing from `/hraf` | Is it **Published** (document), and has it a **Position**, **card name**, **web address**? |
| Craft card shows but page 404 | Status is *Coming soon*, or the slug has capitals/spaces |
| Workshop/product missing | Is it **published**, and does its Craft/Workshop reference point to the right parent? |
| Video never starts | Open DevTools → Console. CSP error ⇒ `R2_PUBLIC_URL` missing at build time. CORS error ⇒ step 8.1 (3) |
| Video stays mp4 | Actions tab: did "Convert new videos to HLS" run? Webhook 2 → *Attempts* log |
| Change not visible | Webhook 1 attempts; otherwise wait ≤ 5 min (cache) |
| Local dev shows old content | Restart `npm run dev` after editing `.env.local` |
