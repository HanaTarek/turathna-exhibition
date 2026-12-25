// Deletes workshops (and their products) that missed the last 2 FINISHED rounds of the exhibition.
// DRY RUN unless CLEANUP_APPLY=true. Everything is backed up to ./backup (documents + files) before deleting.
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const FIRST_ROUND = 2026; // same rule as the site: no ticks = 2026
const MISSED = 2;
export const pub = (id) => id.replace(/^(drafts\.|versions\.[^.]+\.)/, "");

/** Which published workshops are too old. `startups` includes drafts and release versions. */
export function findStale(startups, about, today) {
  const thisYear = Number(today.slice(0, 4));
  const announced = Number(about?.roundYear) || Number(about?.startDate?.slice(0, 4)) || null;
  const over = (y) => y < thisYear || (y === announced && !!about?.endDate && about.endDate < today);

  // a tick in ANY copy (also an unpublished edit) keeps the workshop
  const byId = new Map();
  for (const s of startups) {
    const e = byId.get(pub(s._id)) ?? { id: pub(s._id), rounds: [], published: false, name: "" };
    e.rounds.push(...(s.rounds ?? []));
    if (s._id === e.id) e.published = true;
    e.name ||= s.name?.en || s.name?.ar || "";
    byId.set(e.id, e);
  }
  const all = [...byId.values()].map((e) => ({ ...e, rounds: e.rounds.length ? e.rounds : [FIRST_ROUND] }));

  // a "round" is a year at least one workshop took part in, so a year with no exhibition does not count
  const finished = [...new Set(all.flatMap((e) => e.rounds))].filter(over).sort((a, b) => b - a);
  if (finished.length < MISSED) return { finished, stale: [], total: all.length };
  const cutoff = finished[MISSED - 1];
  // never-published drafts are someone's work in progress: leave them
  const stale = all.filter((e) => e.published && Math.max(...e.rounds) < cutoff);
  return { finished, stale, total: all.length };
}

async function main() {
  const {
    SANITY_PROJECT_ID: PROJECT, SANITY_DATASET, SANITY_WRITE_TOKEN: TOKEN,
    CLEANUP_APPLY = "false", CLEANUP_FORCE = "false",
  } = process.env;
  const DATASET = SANITY_DATASET || "production";
  if (!PROJECT || !TOKEN) throw new Error("SANITY_PROJECT_ID and SANITY_WRITE_TOKEN are required");
  const API = `https://${PROJECT}.api.sanity.io/v2024-01-01`;
  const headers = { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" };
  const query = async (groq, params = {}) => {
    const qs = new URLSearchParams({ query: groq, perspective: "raw" });
    for (const [k, v] of Object.entries(params)) qs.set(`$${k}`, JSON.stringify(v));
    const res = await fetch(`${API}/data/query/${DATASET}?${qs}`, { headers });
    if (!res.ok) throw new Error(`Sanity query failed: ${res.status} ${await res.text()}`);
    return (await res.json()).result;
  };

  const startups = await query(`*[_type == "startup"]`);
  const about = await query(`*[_id == "aboutExhibition"][0]{roundYear, startDate, endDate}`);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
  const { finished, stale, total } = findStale(startups, about, today);

  console.log(`Finished rounds: ${finished.join(", ") || "none"} · workshops: ${total} · to delete: ${stale.length}`);
  for (const s of stale) console.log(`  ${s.name || s.id} (last round: ${Math.max(...s.rounds)})`);
  if (!stale.length) return console.log("Nothing to delete.");

  const ids = stale.map((s) => s.id);
  const products = await query(`*[_type == "product" && startup._ref in $ids]`, { ids });
  const workshops = startups.filter((s) => ids.includes(pub(s._id)));
  const docs = [...products, ...workshops]; // products first
  console.log(`Including ${new Set(products.map((p) => pub(p._id))).size} products.`);

  if (stale.length > total / 2 && CLEANUP_FORCE !== "true")
    throw new Error("This would delete more than half of the workshops. Check the list, then run with force.");
  if (CLEANUP_APPLY !== "true") return console.log("DRY RUN: nothing deleted.");

  // backup: the weekly cleanup removes unused files, so save the files too, not only the text
  await mkdir("backup/files", { recursive: true });
  await writeFile("backup/documents.json", JSON.stringify(docs, null, 2));
  const refs = [...new Set([...JSON.stringify(docs).matchAll(/"_ref":"((?:image|file)-[^"]+)"/g)].map((m) => m[1]))];
  const assets = refs.length ? await query(`*[_id in $refs]{_id, url, extension}`, { refs }) : [];
  for (const a of assets) {
    const res = await fetch(a.url);
    if (!res.ok) throw new Error(`Could not back up ${a._id}; nothing was deleted.`);
    await writeFile(`backup/files/${a._id}.${a.extension}`, Buffer.from(await res.arrayBuffer()));
  }

  // one transaction: all or nothing
  const res = await fetch(`${API}/data/mutate/${DATASET}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ mutations: docs.map((d) => ({ delete: { id: d._id } })) }),
  });
  if (!res.ok) throw new Error(`Delete failed: ${res.status} ${await res.text()}`);
  console.log(`Deleted ${ids.length} workshops and their products.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
