// Local server for CV builder. Node built-ins and the shared helpers only.
// Data lives in the user data folder (PersonalSuite/resume in AppData), never in the repo:
//   cv.json                   { v, saved, cvs: [...], active }  (the schema is in js/model.mjs)
//   backups/cv-<day>.json   one copy per day, made before the first change of that day
// It answers only on this PC and only to its own page (shared guard).
//
// Served by the Personal suite only: http://localhost:8780/resume/
import { chosenProfile } from "../../shared/node/active-profile.mjs";
import { dirname } from "node:path";
import { PROFILE_RE } from "../../shared/node/profile-store.mjs";
import { shield } from "../../shared/node/guard.mjs";
import { appData, appStore, hasFeature, instancePort } from "../../shared/node/instance.mjs";
import { startMirror, storageRoutes } from "../../shared/node/userdir.mjs";
import { existsSync } from "node:fs";
import { stat, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { send, sendProblem, readJson, serveFile, guard, isSharedAsset } from "../../shared/node/http.mjs";
import { profileRoutes } from "../../shared/node/profile-routes.mjs";
import { s as sc } from "../../shared/node/schema.mjs";
import { serveAppFile } from "../../shared/node/asset-links.mjs";
import { writeAtomic, readJsonFile } from "../../shared/node/files.mjs";
import { backupDaily } from "../../shared/node/backup.mjs";
import { logUnexpected } from "../../shared/node/log.mjs";
import { herstelCV } from "./js/model.mjs";
import { unpackFotos } from "./js/fotos.mjs";
import { demoCV } from "./js/demo.mjs";
import { demoStudio, startStudio } from "./lib/demo-studio.mjs";

const ROOT = resolve(fileURLToPath(new URL(".", import.meta.url)));
const SHARED = resolve(ROOT, "..", "..", "shared");
const LEGACY_DATA = join(ROOT, "data");
const DATA = appData("resume", { legacy: LEGACY_DATA });   // your data lives in your AppData (PersonalSuite); the old folder is only copied from, once
const STORE = appStore("resume", DATA); startMirror(STORE);
// a business suite keeps its studio profile here: the example and the empty start are a studio, not a person
const STUDIO = hasFeature("studioProfile");
// Profiles: "main" is cv.json; every other profile is its own folder profiles/<name>/cv.json.
const fileOf = (profile) => (profile === "main" ? join(DATA, "cv.json") : join(DATA, "profiles", profile, "cv.json"));
/** No ?profile=: "main" (your own data) when it exists, else the shipped example profile, so a fresh clone needs no real data. */
const defaultProfile = () => chosenProfile(dirname(DATA)) ?? (existsSync(fileOf("main")) ? "main" : "jane-doe");
function profileOf(url) {
  const p = url.searchParams.get("profile") || defaultProfile();
  if (!PROFILE_RE.test(p)) throw httpError(400, "Bad profile name (a to z, 0 to 9 and dashes)");
  return p;
}
async function listProfiles() {
  const dirs = await readdir(join(DATA, "profiles"), { withFileTypes: true }).catch(() => []);
  return ["main", ...dirs.filter((d) => d.isDirectory() && PROFILE_RE.test(d.name)).map((d) => d.name).sort()];
}
const PORT = instancePort();   // the suite's port (one port per suite)
const HEADER = "x-cv-app";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const httpError = (status, message) => Object.assign(new Error(message), { status });

async function readData(profile = "main") {
  const f = await readJsonFile(fileOf(profile), null);
  if (!f && STUDIO && profile === "main") { const cv = startStudio(); return { cvs: [cv], active: cv.id, saved: null }; }
  return { cvs: Array.isArray(f?.cvs) ? f.cvs : [], active: typeof f?.active === "string" ? f.active : null, saved: f?.saved || null };
}

// Every CV goes through the same repair as in the page (js/model.mjs), the photo check included.
const cleanCV = (cv) => (isObj(cv) ? herstelCV(cv) : null);

// Writes go one at a time. `base` is the `saved` stamp the page read: if the file changed since (another tab),
// the write is refused with 409 and the page reloads, so nothing is overwritten.
let queue = Promise.resolve();
const serial = (fn) => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };
const writeData = (body, profile = "main") => serial(async () => {
  const FILE = fileOf(profile);
  const before = await readData(profile);
  if (body.base !== undefined && before.saved && body.base !== before.saved) throw httpError(409, "Changed in another tab; reloading.");
  // refused, never cut off: a silently shortened list would lose CVs
  if (Array.isArray(body.cvs) && body.cvs.length > 200) throw httpError(413, "Too many CVs (over 200); remove some first.");
  const cvs = Array.isArray(body.cvs) ? unpackFotos(body.cvs, body.fotos).map(cleanCV).filter(Boolean) : before.cvs;
  const active = typeof body.active === "string" ? body.active.slice(0, 64) : before.active;
  backupDaily(FILE);
  const saved = new Date().toISOString();
  await writeAtomic(FILE, JSON.stringify({ v: 1, saved, active, cvs }, null, 2) + "\n");
  return { ok: true, saved, count: cvs.length };
});

// The example profile "jane-doe" (a made-up person) is written once, so there is always something to look at and to photograph.
(async () => {
  try {
    const f = fileOf("jane-doe");
    if (!(await stat(f).catch(() => null))) { const cv = STUDIO ? demoStudio() : demoCV(); await writeData({ cvs: [cv], active: cv.id }, "jane-doe"); }
  } catch (e) { console.error("demo profile:", e?.message); }
})();

// C12: the profile and state routes are a route table (shared/node/profile-routes.mjs)
export const { table: apiRoutes, api } = profileRoutes({
  send, listProfiles, defaultProfile, profileOf, writeData, readData: async (p) => ({ ...(await readData(p)), pack: true }), stateLimit: 32 * 1024 * 1024, emptyProfile: () => ({ cvs: [] }),
  stateShape: sc.object({ cvs: sc.optional(sc.any()), active: sc.optional(sc.any()), fotos: sc.optional(sc.any()), base: sc.optional(sc.any()) }), nothingToSave: (b) => !Array.isArray(b.cvs),
});

export const handler = async (req, res) => {
  if (shield(req, res)) return;   // privacy headers, robots.txt, no scrapers, human-pace limit for anyone but this PC
  try {
    const blocked = guard(req, { port: PORT, header: HEADER });
    if (blocked) return sendProblem(req, res, 403, blocked);
    const url = new URL(req.url, "http://x");
    if (url.pathname.startsWith("/api/storage") && await storageRoutes(req, res, url.pathname, STORE, { send: (r, st, b) => send(r, st, b), readJson })) return;
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (url.pathname.startsWith("/shared/")) {
      const rel = decodeURIComponent(url.pathname.slice("/shared/".length));
      if (!isSharedAsset(rel)) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
      return await serveFile(res, SHARED, rel);
    }
    let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    if (!rel || rel.endsWith("/")) rel += "index.html";
    if (!/^(index\.html|css\/[\w.-]+\.css|js\/[\w.-]+\.mjs|fonts\/[\w.-]+\.woff2|assets\/[\w.-]+\.(svg|png))$/.test(rel)) return send(res, 403, "Forbidden", "text/plain; charset=utf-8");
    return await serveAppFile(req, res, ROOT, rel, SHARED);
  } catch (err) {
    if (err.code === "ENOENT") return send(res, 404, "Not found", "text/plain; charset=utf-8");
    if (!err.status) logUnexpected(req, "resume", err);
    sendProblem(req, res, err.status || 500, err.status ? err.message : "Server error");   // no local paths in an answer
  }
};

// run on its own, or mounted by the personal suite server (one port for every personal app)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log("Resume Builder runs inside the Personal suite: start personal/tray/Start Personal.cmd, then open http://localhost:8780/resume/");
  process.exit(1);
}
