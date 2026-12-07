// Deletes HLS folders in R2 that no video in Sanity uses any more (video deleted, or its mp4 replaced).
// Folder names are the mp4's hash (videos/<hash>/…), the same rule scripts/process-videos.mjs uses.
//
// SAFE BY DEFAULT: it only PRINTS what it would delete, unless CLEANUP_APPLY=true.
// Safety rules (all must pass before anything is deleted):
//   1. Sanity must answer, and must still contain videos. If it knows of NO video while R2 holds folders, it refuses
//      (wrong project / token / dataset would otherwise look like "everything is unused").
//   2. A folder counts as used if ANY published document OR draft mentions its hash (stream address or mp4 file).
//   3. Folders touched in the last GRACE_HOURS (default 24) are never deleted (a conversion may be mid-way).
//   4. More than MAX_DELETE (default 20) folders in one run → refuses, unless CLEANUP_FORCE=true.
//   5. Only folders directly under videos/ with a plain hash-like name are ever touched.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const {
  SANITY_PROJECT_ID: PROJECT, SANITY_DATASET: DATASET = "production", SANITY_WRITE_TOKEN: TOKEN,
  R2_ACCOUNT_ID, R2_BUCKET,
  CLEANUP_APPLY = "false", CLEANUP_FORCE = "false", GRACE_HOURS = "24", MAX_DELETE = "20",
} = process.env;
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
const ENDPOINT = `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
const DOC_TYPES = ["craft", "startup", "product"];
const HASH = /^[A-Za-z0-9]{8,}$/;

/** Every hash a document set mentions, as a stream address (…/videos/<hash>/master.m3u8) or an mp4 reference (file-<hash>-mp4).
 *  Over-collecting is the safe direction: it can only make us KEEP more. */
export function referencedHashes(docs) {
  const text = JSON.stringify(docs);
  const found = new Set();
  for (const m of text.matchAll(/videos\/([A-Za-z0-9]+)\/master\.m3u8/g)) found.add(m[1]);
  for (const m of text.matchAll(/file-([A-Za-z0-9]+)-[A-Za-z0-9]+/g)) found.add(m[1]);
  return found;
}

/** objects: [{ Key: "videos/<hash>/v0/seg_000.ts", LastModified }]  →  [{ hash, newest: Date, files }] */
export function folders(objects) {
  const map = new Map();
  for (const o of objects ?? []) {
    const m = /^videos\/([^/]+)\/.+/.exec(o.Key ?? "");
    if (!m || !HASH.test(m[1])) continue;
    const t = new Date(o.LastModified);
    const cur = map.get(m[1]) ?? { hash: m[1], newest: new Date(0), files: 0 };
    if (t > cur.newest) cur.newest = t;
    cur.files++;
    map.set(m[1], cur);
  }
  return [...map.values()];
}

/** Decides what to delete. Returns { orphans, kept, tooNew }. */
export function plan(all, used, now = new Date(), graceHours = 24) {
  const orphans = [], kept = [], tooNew = [];
  for (const f of all) {
    if (used.has(f.hash)) kept.push(f);
    else if (now - f.newest < graceHours * 3600_000) tooNew.push(f);
    else orphans.push(f);
  }
  return { orphans, kept, tooNew };
}

const aws = (args) =>
  execFileSync("aws", [...args, "--endpoint-url", ENDPOINT], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });

async function sanityDocs() {
  const groq = `*[_type in ${JSON.stringify(DOC_TYPES)}]`; // perspective=raw → published documents AND drafts
  const url = `${API}/data/query/${DATASET}?perspective=raw&query=${encodeURIComponent(groq)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status} ${await res.text()}`);
  return (await res.json()).result ?? [];
}

export async function main() {
  const apply = CLEANUP_APPLY === "true";
  const docs = await sanityDocs();
  const used = referencedHashes(docs);

  const listing = aws(["s3api", "list-objects-v2", "--bucket", R2_BUCKET, "--prefix", "videos/",
    "--query", "Contents[].{Key:Key,LastModified:LastModified}", "--output", "json"]).trim();
  const all = folders(listing && listing !== "null" ? JSON.parse(listing) : []);

  console.log(`Sanity: ${docs.length} documents mention ${used.size} video hashes. R2: ${all.length} folders under videos/.`);
  if (all.length && used.size === 0) throw new Error("Sanity knows of NO videos but R2 has folders: refusing to delete anything (wrong project, dataset or token?).");

  const { orphans, kept, tooNew } = plan(all, used, new Date(), Number(GRACE_HOURS));
  console.log(`In use: ${kept.length} · too new to judge (<${GRACE_HOURS} h): ${tooNew.length} · unused: ${orphans.length}`);
  for (const f of orphans) console.log(`  unused  videos/${f.hash}/  (${f.files} files, last change ${f.newest.toISOString()})`);

  if (!orphans.length) return console.log("Nothing to clean.");
  if (orphans.length > Number(MAX_DELETE) && CLEANUP_FORCE !== "true")
    throw new Error(`${orphans.length} folders would be deleted (limit ${MAX_DELETE}). Check the list above; if it is right, run again with CLEANUP_FORCE=true.`);
  if (!apply) return console.log("\nDRY RUN: nothing deleted. Set CLEANUP_APPLY=true to delete the folders listed above.");

  for (const f of orphans) {
    aws(["s3", "rm", `s3://${R2_BUCKET}/videos/${f.hash}/`, "--recursive", "--only-show-errors"]);
    console.log(`  deleted videos/${f.hash}/`);
  }
  console.log(`Done: ${orphans.length} folders deleted.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
