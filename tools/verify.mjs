// Outil de vérification automatique (outil de DÉVELOPPEMENT uniquement).
// Usage : npm run verify -- --tache 1
//
// 1. node --check sur chaque .js / .mjs du projet
// 2. démarre (ou réutilise) le serveur local
// 3. ouvre le jeu dans Edge (ou Chromium) piloté par Playwright :
//    échec en cas d'erreur console, d'exception ou de fichier introuvable
// 4. exécute les scénarios de toutes les tâches jusqu'à la tâche demandée
// 5. mesure les FPS (mode headless : peut différer de la vraie machine)
// 6. capture normal.png et debug.png dans traces/tache-NN/
import { spawnSync } from "node:child_process";
import { readdirSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startServer, PORT } from "./serve.mjs";
import { scenarios, activerDebug, desactiverDebug } from "./scenarios.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// ?test : le jeu saute l'écran de menu (le scénario de la tâche 10 le teste sans)
const URL_JEU = `http://localhost:${PORT}/?test`;
const idx = process.argv.indexOf("--tache");
const TACHE = idx > 0 ? Number(process.argv[idx + 1]) : Math.max(...scenarios.map((s) => s.tache));
const headed = process.argv.includes("--headed");

let echecs = 0;
const log = (ok, msg) => {
  if (!ok) echecs++;
  process.stdout.write(`${ok ? "  OK  " : "  ÉCHEC"} ${msg}\n`);
};

// ---------- 1. node --check ----------
function listerJs(dir) {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "traces"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listerJs(p));
    else if (/\.(m?js)$/.test(e.name)) out.push(p);
  }
  return out;
}
process.stdout.write("1) node --check\n");
for (const f of listerJs(ROOT)) {
  const r = spawnSync(process.execPath, ["--check", f], { encoding: "utf8" });
  log(r.status === 0, `${path.relative(ROOT, f)}${r.status === 0 ? "" : "\n" + r.stderr}`);
}

// ---------- 2. serveur ----------
process.stdout.write("2) serveur local\n");
let serveurLocal = null;
try {
  const r = await fetch(URL_JEU);
  log(r.ok, `serveur déjà actif réutilisé (${URL_JEU})`);
} catch {
  serveurLocal = await startServer();
  log(true, `serveur démarré pour la vérification (${URL_JEU})`);
}

// ---------- 3. navigateur ----------
process.stdout.write("3) chargement du jeu\n");
let browser;
let navigateur = "Edge";
try {
  browser = await chromium.launch({ channel: "msedge", headless: !headed });
} catch {
  navigateur = "Chromium";
  browser = await chromium.launch({ headless: !headed });
}
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const erreurs = [];
page.on("console", (m) => m.type() === "error" && erreurs.push(`console: ${m.text()}`));
page.on("pageerror", (e) => erreurs.push(`exception: ${e.message}`));
page.on("response", (r) => r.status() >= 400 && erreurs.push(`HTTP ${r.status()} : ${r.url()}`));
page.on("requestfailed", (r) => erreurs.push(`requête échouée : ${r.url()}`));

await page.goto(URL_JEU);
await page.waitForFunction(() => window.__game && window.__game.frameCount > 5, null, { timeout: 10000 });
log(true, `jeu chargé dans ${navigateur} (headless : ${!headed})`);

// ---------- 4. scénarios ----------
process.stdout.write(`4) scénarios des tâches 1 à ${TACHE}\n`);
const outils = {
  attendre: (ms) => page.waitForTimeout(ms),
  verifier: (cond, msg) => {
    if (!cond) throw new Error(msg);
  },
};
const dossier = path.join(ROOT, "traces", `tache-${String(TACHE).padStart(2, "0")}`);
for (const s of scenarios.filter((s) => s.tache <= TACHE)) {
  try {
    await page.goto(URL_JEU);
    await page.waitForFunction(() => window.__game && window.__game.frameCount > 5, null, { timeout: 10000 });
    const res = await s.run(page, outils);
    // Un scénario peut renvoyer une mesure (FPS du pire cas, par exemple)
    log(true, `tâche ${s.tache} — ${s.nom}${typeof res === "number" ? ` → ${res.toFixed(1)}` : ""}`);
  } catch (e) {
    log(false, `tâche ${s.tache} — ${s.nom} : ${e.message}`);
    // Section 8 du prompt : on garde la trace du raté AVANT toute correction
    const rates = path.join(dossier, "ratés");
    mkdirSync(rates, { recursive: true });
    const nomFichier = `tache${s.tache}-${new Date().toISOString().replace(/[:.]/g, "-")}.png`;
    await page.screenshot({ path: path.join(rates, nomFichier) });
    process.stdout.write(`        capture du raté : ${path.relative(ROOT, path.join(rates, nomFichier))}\n`);
  }
}

// ---------- 5. FPS ----------
process.stdout.write("5) FPS\n");
const fps = await page.evaluate(async () => {
  const f0 = window.__game.frameCount;
  const t0 = performance.now();
  await new Promise((r) => setTimeout(r, 3000));
  return ((window.__game.frameCount - f0) * 1000) / (performance.now() - t0);
});
log(fps >= 30, `${fps.toFixed(1)} FPS mesurés sur 3 s (navigateur ${headed ? "visible" : "headless"} : la mesure peut différer de ta machine)`);

// ---------- 6. captures ----------
process.stdout.write("6) captures\n");
mkdirSync(dossier, { recursive: true });
// Mise en scène propre à la tâche courante (nouvelle partie + hook capture)
const scenarioCourant = scenarios.find((s) => s.tache === TACHE);
if (scenarioCourant && scenarioCourant.capture) {
  await page.goto(URL_JEU);
  await page.waitForFunction(() => window.__game && window.__game.frameCount > 5, null, { timeout: 10000 });
  await scenarioCourant.capture(page);
}
await desactiverDebug(page);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(dossier, "normal.png") });
await activerDebug(page);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(dossier, "debug.png") });
log(true, `${path.relative(ROOT, dossier)}/normal.png et debug.png`);

// Erreurs collectées pendant toute la session
log(erreurs.length === 0, erreurs.length === 0 ? "aucune erreur console / exception / 404" : erreurs.join("\n        "));

await browser.close();
if (serveurLocal) serveurLocal.close();
process.stdout.write(echecs === 0 ? "\nRÉSULTAT : tout est passé\n" : `\nRÉSULTAT : ${echecs} échec(s)\n`);
process.exit(echecs === 0 ? 0 : 1);
