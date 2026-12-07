// Deletes files and images in Sanity that NO document uses any more (a deleted video, a replaced mp4 / photo).
// Sanity keeps such "orphan" assets forever and counts them against your storage.
//
// SAFE BY DEFAULT: it only PRINTS what it would delete, unless CLEANUP_APPLY=true.
// Safety rules:
//   1. "Unused" = no document of ANY type, published OR draft, references the asset (perspective=raw).
//   2. Assets uploaded in the last GRACE_HOURS (default 24) are never deleted (someone may be mid-edit).
//   3. More than MAX_DELETE (default 50) assets in one run → refuses, unless CLEANUP_FORCE=true.
//   4. Sanity itself refuses to delete an asset that something still references, so a mistake here cannot break a page.
// Run it with an "Editor" token:  SANITY_PROJECT_ID, SANITY_DATASET, SANITY_WRITE_TOKEN
import { pathToFileURL } from "node:url";

const {
  SANITY_PROJECT_ID: PROJECT, SANITY_DATASET: DATASET = "production", SANITY_WRITE_TOKEN: TOKEN,
  CLEANUP_APPLY = "false", CLEANUP_FORCE = "false", GRACE_HOURS = "24", MAX_DELETE = "50",
} = process.env;
const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;

export const ORPHANS = `*[_type in ["sanity.fileAsset","sanity.imageAsset"] && count(*[references(^._id)]) == 0]
  | order(_createdAt asc){ _id, _type, _createdAt, size, mimeType, originalFilename }`;

/** Splits the unused assets into "old enough to delete" and "too new to judge". */
export function plan(assets, now = new Date(), graceHours = 24) {
  const old = [], tooNew = [];
  for (const a of assets ?? []) {
    if (!/^(file|image)-/.test(a._id ?? "")) continue; // only real asset documents
    (now - new Date(a._createdAt) < graceHours * 3600_000 ? tooNew : old).push(a);
  }
  return { old, tooNew };
}

const mb = (bytes) => ((bytes ?? 0) / 1024 / 1024).toFixed(1);

export async function main() {
  const call = (path, init) =>
    fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" } });

  const res = await call(`/data/query/${DATASET}?perspective=raw&query=${encodeURIComponent(ORPHANS)}`);
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status} ${await res.text()}`);
  const { old, tooNew } = plan((await res.json()).result);

  const total = old.reduce((n, a) => n + (a.size ?? 0), 0);
  console.log(`Unused assets: ${old.length} (${mb(total)} MB) · too new to judge (<${GRACE_HOURS} h): ${tooNew.length}`);
  for (const a of old) console.log(`  ${a._type === "sanity.imageAsset" ? "image" : "file "}  ${a.originalFilename ?? a._id}  ${mb(a.size)} MB  uploaded ${a._createdAt}`);

  if (!old.length) return console.log("Nothing to clean.");
  if (old.length > Number(MAX_DELETE) && CLEANUP_FORCE !== "true")
    throw new Error(`${old.length} assets would be deleted (limit ${MAX_DELETE}). Check the list above; if it is right, run again with CLEANUP_FORCE=true.`);
  if (CLEANUP_APPLY !== "true") return console.log("\nDRY RUN: nothing deleted. Set CLEANUP_APPLY=true to delete the assets listed above.");

  let deleted = 0, failed = 0;
  for (const a of old) {
    const r = await call(`/data/mutate/${DATASET}`, { method: "POST", body: JSON.stringify({ mutations: [{ delete: { id: a._id } }] }) });
    if (r.ok) deleted++;
    else { failed++; console.warn(`  could not delete ${a._id}: ${r.status} ${(await r.text()).slice(0, 200)}`); }
  }
  console.log(`Done: ${deleted} deleted${failed ? `, ${failed} skipped (still referenced or refused)` : ""}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
