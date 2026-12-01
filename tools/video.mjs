// Outil de DÉVELOPPEMENT : enregistre une vidéo de démonstration (< 60 s) du jeu.
// Usage : npm run video  ->  video/la-derniere-caravane.webm
//
// Une partie est jouée automatiquement (souris et touches simulées, comme un
// joueur) en suivant le plan de tournage de CHECKLIST_RENDU.md. L'image du
// canvas est filmée par le navigateur lui-même (MediaRecorder sur
// canvas.captureStream), puis récupérée comme un téléchargement.
// Des légendes sont dessinées dans le canvas pour expliquer chaque comportement.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startServer, PORT } from "./serve.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SORTIE = path.join(ROOT, "video", "la-derniere-caravane.webm");
mkdirSync(path.dirname(SORTIE), { recursive: true });

let serveur = null;
try {
  await fetch(`http://localhost:${PORT}/`);
} catch {
  serveur = await startServer();
}

const navigateur = await chromium.launch({ channel: "msedge", headless: true });
const page = await navigateur.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, acceptDownloads: true });
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);

// Légende dessinée dans le canvas après chaque image du jeu (elle est donc filmée)
await page.evaluate(() => {
  const drawOriginal = window.draw;
  window.__legende = "";
  window.draw = function () {
    drawOriginal();
    if (!window.__legende) return;
    push();
    textSize(22);
    textStyle(BOLD);
    const l = textWidth(window.__legende) + 48;
    stroke(59, 36, 20);
    strokeWeight(3);
    fill(43, 29, 18, 230);
    rect(width / 2 - l / 2, 78, l, 46, 12);
    noStroke();
    fill(255, 220, 140);
    textAlign(CENTER, CENTER);
    text(window.__legende, width / 2, 101);
    pop();
  };
});

const legende = (t) => page.evaluate((t) => (window.__legende = t), t);
const attendre = (ms) => page.waitForTimeout(ms);
const largeur = 1280;
const hauteur = 720;
let souris = { x: largeur / 2, y: hauteur / 2 };
async function aller(x, y, ms) {
  const n = Math.max(1, Math.round(ms / 40));
  const x0 = souris.x;
  const y0 = souris.y;
  for (let i = 1; i <= n; i++) {
    await page.mouse.move(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n);
    await attendre(40);
  }
  souris = { x, y };
}

// Démarrage de l'enregistrement du canvas (30 images/s)
await page.evaluate(() => {
  const flux = document.querySelector("canvas").captureStream(30);
  const type = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
  window.__morceaux = [];
  window.__enregistreur = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 6000000 });
  window.__enregistreur.ondataavailable = (e) => e.data.size && window.__morceaux.push(e.data);
  window.__enregistreur.start(500);
});

// ----- 0–5 s : écran d'accueil -----
await legende("La Dernière Caravane — steering behaviors avec p5.js");
await attendre(2500);
await page.keyboard.press("Enter");

// ----- 5–15 s : troupeau N, suivi de leader non naïf, vu en debug -----
const depart = await page.evaluate(() => ({ ...game.depart }));
souris = { x: depart.x, y: depart.y };
await page.mouse.move(depart.x, depart.y);
await legende("Troupeau (N) : suivi de leader — arrive + separate + flee de l'avant");
await page.keyboard.press("d");
await aller(largeur * 0.34, hauteur * 0.62, 2600);
await page.keyboard.press("d");
await aller(largeur * 0.42, hauteur * 0.45, 1400);

// ----- 15–23 s : file L puis V -----
await legende("File (L) : chacun fait arrive sur celui de devant");
await page.keyboard.press("l");
await aller(largeur * 0.3, hauteur * 0.3, 2200);
await legende("Formation en V : arrive sur des places décalées — les faibles au centre");
await page.keyboard.press("v");
await aller(largeur * 0.5, hauteur * 0.55, 2200);

// ----- 23–30 s : la volée d'oiseaux (flock) trahit l'oasis cachée -----
await legende("La volée (flock + seek) tourne au-dessus de l'oasis cachée");
await page.keyboard.press("n");
const oasis = await page.evaluate(() => {
  const o = game.stage.oasisCachee();
  return o ? { x: o.pos.x, y: o.pos.y } : { x: width * 0.6, y: height * 0.8 };
});
await aller(oasis.x - 20, oasis.y - 10, 2800);
await attendre(300);

// ----- sortie vers l'étape 2 -----
await legende("Puis vers la sortie, sur l'ancienne piste (follow)");
await aller(largeur - 10, hauteur * 0.45, 2500);
await attendre(300);

// ----- 30–40 s : étape 2, gorge en file, chacals et torche -----
const d2 = await page.evaluate(() => ({ ...game.depart }));
souris = { x: d2.x, y: d2.y };
await page.mouse.move(d2.x, d2.y);
await legende("Étape 2 : la file passe la gorge (avoid du cours)");
await page.keyboard.press("l");
await aller(largeur * 0.4, hauteur / 2, 1000);
await aller(largeur * 0.72, hauteur / 2, 2600);
await legende("Chacals : pursue du plus isolé — la torche les fait fuir (flee)");
// Un chacal approche : la torche est allumée brièvement (jauge limitée)
await page.evaluate(() => {
  const j = game.chacals[0];
  if (j) j.pos.set(game.guide.pos.x + 90, game.guide.pos.y + 70);
});
await page.mouse.down();
await aller(largeur * 0.78, hauteur * 0.52, 1300);
await page.mouse.up();
await aller(largeur - 10, hauteur * 0.5, 1300);
await attendre(300);

// ----- 40–52 s : étape 3, nuit et tempête, en V -----
const d3 = await page.evaluate(() => ({ ...game.depart }));
souris = { x: d3.x, y: d3.y };
await page.mouse.move(d3.x, d3.y);
await legende("Étape 3, la nuit : la tempête égare moins en V");
await page.keyboard.press("v");
await page.evaluate(() => {
  const t = game.stage.tempete;
  if (t) t.pos.set(width * 0.42, height * 0.4); // la tempête entre dans le champ de la caméra
});
await aller(largeur * 0.45, hauteur * 0.5, 3200);
await page.mouse.down();
await aller(largeur * 0.62, hauteur * 0.5, 1200);
await page.mouse.up();

// ----- 52–60 s : arrivée, mot OASIS en textToPoints -----
await legende("Arrivée : arrive sur les points de textToPoints(« OASIS »)");
const finale = await page.evaluate(() => ({ x: game.stage.oasisFinale.pos.x, y: game.stage.oasisFinale.pos.y }));
await aller(finale.x - 10, finale.y, 2300);
await attendre(1500);
await legende(""); // le jeu affiche lui-même « Arrivée à l'oasis ! » et le score
await attendre(3500);

// Arrêt de l'enregistrement et téléchargement du fichier
const telechargement = page.waitForEvent("download");
await page.evaluate(async () => {
  await new Promise((r) => {
    window.__enregistreur.onstop = r;
    window.__enregistreur.stop();
  });
  const blob = new Blob(window.__morceaux, { type: "video/webm" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "la-derniere-caravane.webm";
  document.body.appendChild(a);
  a.click();
});
const fichier = await telechargement;
await fichier.saveAs(SORTIE);
const etat = await page.evaluate(() => ({ etat: game.etat, camels: game.camels.length }));
process.stdout.write(`Vidéo enregistrée : ${path.relative(ROOT, SORTIE)} (fin de partie : ${etat.etat}, ${etat.camels} dromadaires)\n`);
await navigateur.close();
if (serveur) serveur.close();
