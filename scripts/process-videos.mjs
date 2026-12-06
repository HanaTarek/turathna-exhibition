// Finds every uploaded video in Sanity that has no HLS version yet, converts it, uploads it to R2,
// and writes the stream address back into the same document (field `hlsUrl`).
// Safe to run any number of times: videos already converted are skipped.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const {
  SANITY_PROJECT_ID: PROJECT, SANITY_DATASET: DATASET = "production", SANITY_WRITE_TOKEN: TOKEN,
  R2_ACCOUNT_ID, R2_BUCKET, R2_PUBLIC_URL,
} = process.env;
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
const DOC_TYPES = ["craft", "startup"]; // documents that can hold a `videoUpload` object

/** Walks a document and returns every videoUpload object that still needs converting, with its patch path. */
export function findVideos(node, path = "", found = []) {
  if (Array.isArray(node)) {
    node.forEach((item, i) => {
      const seg = item && item._key ? `[_key=="${item._key}"]` : `[${i}]`;
      findVideos(item, `${path}${seg}`, found);
    });
  } else if (node && typeof node === "object") {
    const ref = node.file?.asset?._ref;
    if (node._type === "videoUpload" && ref && node.hlsSource !== ref) found.push({ path, ref });
    for (const [k, v] of Object.entries(node)) {
      if (k !== "file") findVideos(v, path ? `${path}.${k}` : k, found);
    }
  }
  return found;
}

const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const sanity = async (url, init) => {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(`${url} → ${res.status} ${await res.text()}`);
  return res;
};

async function main() {
  const groq = `*[_type in ${JSON.stringify(DOC_TYPES)} && !(_id in path("drafts.**"))]`;
  const { result } = await (await sanity(`${API}/data/query/${DATASET}?query=${encodeURIComponent(groq)}`)).json();

  for (const doc of result) {
    for (const { path, ref } of findVideos(doc)) {
      // ref looks like  file-<hash>-mp4   → https://cdn.sanity.io/files/<project>/<dataset>/<hash>.mp4
      const [, hash, ext] = ref.split("-");
      const work = mkdtempSync(join(tmpdir(), "hls-"));
      const input = join(work, `in.${ext}`);
      const out = join(work, "hls");
      console.log(`Converting ${doc._id} ${path} (${hash})`);

      const src = await fetch(`https://cdn.sanity.io/files/${PROJECT}/${DATASET}/${hash}.${ext}`);
      if (!src.ok) throw new Error(`download failed (${src.status})`);
      writeFileSync(input, Buffer.from(await src.arrayBuffer()));

      run("bash", ["scripts/make-hls.sh", input, out]);
      // the folder name is the file's hash: a replaced video = a new folder = no stale cache (matches your sw.js rule)
      run("aws", ["s3", "sync", out, `s3://${R2_BUCKET}/videos/${hash}`,
        "--endpoint-url", `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        "--cache-control", "public, max-age=31536000, immutable", "--only-show-errors"]);

      const url = `${R2_PUBLIC_URL.replace(/\/$/, "")}/videos/${hash}/master.m3u8`;
      await sanity(`${API}/data/mutate/${DATASET}`, {
        method: "POST",
        body: JSON.stringify({ mutations: [{ patch: { id: doc._id, set: {
          [`${path}.hlsUrl`]: url, [`${path}.hlsSource`]: ref } } }] }),
      });
      console.log(`Done → ${url}`);
    }
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) await main();
