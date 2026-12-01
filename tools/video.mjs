// Outil de DÉVELOPPEMENT : enregistre une vidéo de démonstration (≈ 40 s) du jeu.
// Usage : npm run video
//   -> video/la-derniere-caravane.webm (image + musique + bruitages)
//   -> video/description-youtube.txt (texte à coller dans la description YouTube)
//
// Une partie est jouée automatiquement en suivant le plan de CHECKLIST_RENDU.md.
// - Rythme constant : la cible du guide avance à vitesse fixe, image par image
//   (dans draw()), au lieu de mouvements de souris saccadés.
// - Explications écrites : un titre et une phrase dessinés dans le canvas.
// - Musique : composée par programme (Web Audio), donc libre de tout droit.
// L'image et le son sont filmés par le navigateur (MediaRecorder).
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startServer, PORT } from "./serve.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOSSIER = path.join(ROOT, "video");
const SORTIE = path.join(DOSSIER, "la-derniere-caravane.webm");
mkdirSync(DOSSIER, { recursive: true });

const VITESSE_CIBLE = 3.8; // px par frame : rythme de la démonstration, le même du début à la fin
const LECTURE_MIN = 3500; // ms : chaque explication reste lisible au moins ce temps

let serveur = null;
try {
  await fetch(`http://localhost:${PORT}/`);
} catch {
  serveur = await startServer();
}

const navigateur = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const page = await navigateur.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, acceptDownloads: true });
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
await page.keyboard.press("Shift"); // geste du « joueur » : autorise l'audio
await page.evaluate(() => sons.demarrer());

// ---------- Dans la page : légendes, trajet à vitesse constante, musique ----------
await page.evaluate((vitesse) => {
  // 1) Légende (titre + explication) dessinée après chaque image du jeu
  window.__legende = null;
  // 2) Trajet : la cible du guide avance vers un point à vitesse constante
  window.__trajet = null;
  const drawOriginal = window.draw;
  window.draw = function () {
    const t = window.__trajet;
    if (t && game.etat === "PLAYING") {
      const c = game.cible;
      const dx = t.x - c.x;
      const dy = t.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d <= vitesse) {
        game.setCible(t.x, t.y);
        window.__trajet = null;
      } else {
        game.setCible(c.x + (dx / d) * vitesse, c.y + (dy / d) * vitesse);
      }
    }
    drawOriginal();
    const lg = window.__legende;
    if (!lg) return;
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(24);
    const l1 = textWidth(lg.titre);
    textStyle(NORMAL);
    textSize(17);
    const l = Math.max(l1, textWidth(lg.texte)) + 56;
    stroke(59, 36, 20);
    strokeWeight(3);
    fill(43, 29, 18, 235);
    rect(width / 2 - l / 2, 74, l, 76, 14);
    noStroke();
    fill(255, 210, 110);
    textStyle(BOLD);
    textSize(24);
    text(lg.titre, width / 2, 98);
    fill(255, 244, 225);
    textStyle(NORMAL);
    textSize(17);
    text(lg.texte, width / 2, 127);
    pop();
  };

  // 3) Mélangeur audio : bruitages du jeu + musique -> haut-parleurs ET enregistrement
  const ctx = sons.ctx;
  const melange = ctx.createGain();
  const enregistrement = ctx.createMediaStreamDestination();
  melange.connect(enregistrement);
  melange.connect(ctx.destination);
  sons.sortie = melange;
  window.__audioFlux = enregistrement.stream;

  // 4) Musique libre de droits, composée ici : gamme orientale (hijaz sur la),
  //    bourdon la–mi et rythme de darbouka (maqsoum), 100 battements/min
  const musique = ctx.createGain();
  musique.connect(melange);
  const t0 = ctx.currentTime + 0.1;
  const duree = 62;
  musique.gain.setValueAtTime(0, t0);
  musique.gain.linearRampToValueAtTime(0.55, t0 + 2);
  window.__finMusique = (dans) => {
    const t = ctx.currentTime;
    musique.gain.setValueAtTime(musique.gain.value, t);
    musique.gain.linearRampToValueAtTime(0, t + dans);
  };
  // Bourdon : deux notes graves tenues, filtrées pour rester douces
  const filtre = ctx.createBiquadFilter();
  filtre.type = "lowpass";
  filtre.frequency.value = 500;
  filtre.connect(musique);
  for (const [f, v] of [[110, 0.05], [164.81, 0.035]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.value = f;
    g.gain.value = v;
    o.connect(g);
    g.connect(filtre);
    o.start(t0);
    o.stop(t0 + duree);
  }
  const croche = 0.3; // 100 battements/min
  const note = (f, debut, longueur, vol, type = "triangle") => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, debut);
    // léger vibrato
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 5.5;
    lg.gain.value = f * 0.006;
    lfo.connect(lg);
    lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, debut);
    g.gain.exponentialRampToValueAtTime(vol, debut + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + longueur);
    o.connect(g);
    g.connect(musique);
    o.start(debut);
    lfo.start(debut);
    o.stop(debut + longueur + 0.05);
    lfo.stop(debut + longueur + 0.05);
  };
  // Gamme hijaz sur la : la, si bémol, do dièse, ré, mi, fa, sol, la
  const G = [440, 466.16, 554.37, 587.33, 659.25, 698.46, 783.99, 880];
  // Mélodie de 16 croches (indices dans la gamme, -1 = silence), en boucle
  const phrases = [
    [0, -1, 1, 2, 3, -1, 2, 1, 2, -1, 1, 0, 1, -1, 0, -1],
    [4, -1, 5, 4, 3, -1, 2, 3, 4, -1, 3, 2, 1, -1, 0, -1],
    [7, -1, 6, 5, 4, -1, 5, 4, 3, -1, 2, 3, 2, 1, 0, -1],
  ];
  let t = t0 + 2.4; // la mélodie entre après le bourdon
  let k = 0;
  while (t < t0 + duree - 1) {
    const ph = phrases[k % phrases.length];
    for (let i = 0; i < ph.length; i++) {
      if (ph[i] >= 0) note(G[ph[i]], t + i * croche, croche * 1.6, 0.07);
    }
    t += ph.length * croche;
    k++;
  }
  // Darbouka : « doum » (grave) et « tek » (sec), rythme maqsoum D T . T D . T .
  const bruit = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
  const donnees = bruit.getChannelData(0);
  for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1;
  const doum = (debut) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(120, debut);
    o.frequency.exponentialRampToValueAtTime(55, debut + 0.25);
    g.gain.setValueAtTime(0.35, debut);
    g.gain.exponentialRampToValueAtTime(0.001, debut + 0.3);
    o.connect(g);
    g.connect(musique);
    o.start(debut);
    o.stop(debut + 0.32);
  };
  const tek = (debut) => {
    const s = ctx.createBufferSource();
    s.buffer = bruit;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.25, debut);
    g.gain.exponentialRampToValueAtTime(0.001, debut + 0.08);
    s.connect(bp);
    bp.connect(g);
    g.connect(musique);
    s.start(debut);
  };
  const rythme = "DT.TD.T.";
  for (let b = 0; t0 + b * croche < t0 + duree - 1; b++) {
    const c = rythme[b % rythme.length];
    if (c === "D") doum(t0 + b * croche);
    else if (c === "T") tek(t0 + b * croche);
  }
}, VITESSE_CIBLE);

// ---------- Outils côté Node ----------
const chapitres = [];
let debutEnregistrement = 0;
let derniereLegende = 0;
async function legende(titre, texte) {
  // Laisse le temps de lire l'explication précédente
  const reste = LECTURE_MIN - (Date.now() - derniereLegende);
  if (derniereLegende && reste > 0) await page.waitForTimeout(reste);
  derniereLegende = Date.now();
  await page.evaluate((lg) => (window.__legende = lg), titre ? { titre, texte } : null);
  if (titre) chapitres.push({ t: (Date.now() - debutEnregistrement) / 1000, titre, texte });
}
const attendre = (ms) => page.waitForTimeout(ms);
// Le guide part vers (x, y) à vitesse constante ; on attend la fin du trajet
async function aller(x, y) {
  await page.evaluate(([x, y]) => (window.__trajet = { x, y }), [x, y]);
  await page.waitForFunction(() => window.__trajet === null || game.etat !== "PLAYING", null, { timeout: 30000, polling: 50 });
}
const W = 1280;
const H = 720;

// ---------- Démarrage de l'enregistrement : image (30 i/s) + son ----------
await page.evaluate(() => {
  const image = document.querySelector("canvas").captureStream(30);
  const flux = new MediaStream([...image.getVideoTracks(), ...window.__audioFlux.getAudioTracks()]);
  const type = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm";
  window.__morceaux = [];
  window.__enregistreur = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 6000000 });
  window.__enregistreur.ondataavailable = (e) => e.data.size && window.__morceaux.push(e.data);
  window.__enregistreur.start(500);
});
debutEnregistrement = Date.now();

// Démonstration un peu plus rapide : le guide marche à 4.6 (au lieu de 4), la caravane le suit
await page.evaluate(() => (settings.guideMaxSpeed = 4.6));

// ----- Accueil -----
await legende("La Dernière Caravane", "Un jeu de steering behaviors (Craig Reynolds) en p5.js");
await attendre(2500);
await page.keyboard.press("Enter");

// ----- Étape 1 -----
await legende("Troupeau (N) : suivi de leader non naïf", "arrive derrière le guide + separate + flee de la zone devant lui");
await page.keyboard.press("d");
await aller(W * 0.33, H * 0.64);
await page.keyboard.press("d");
await legende("File (L)", "chaque dromadaire fait arrive sur celui qui le précède");
await page.keyboard.press("l");
await aller(W * 0.3, H * 0.3);
await legende("Formation en V", "arrive sur des places décalées : les faibles sont protégés au centre");
await page.keyboard.press("v");
await aller(W * 0.5, H * 0.52);
await legende("Lire la nature", "la volée d'oiseaux (flock + seek) tourne au-dessus de l'oasis cachée");
await page.keyboard.press("n");
const oasis = await page.evaluate(() => {
  const o = game.stage.oasisCachee();
  return o ? { x: o.pos.x, y: o.pos.y } : { x: width * 0.6, y: height * 0.8 };
});
await aller(oasis.x - 20, oasis.y - 8);
await legende("L'ancienne piste", "les marchands la suivent (follow) ; sur la piste, la caravane boit moins");
await aller(W - 8, H * 0.45);

// ----- Étape 2 -----
await page.waitForFunction(() => game.etape === 2);
await legende("Étape 2 : la gorge", "en file, la caravane passe entre les rochers grâce à avoid");
await page.keyboard.press("l");
await aller(W * 0.4, H / 2);
await aller(W * 0.7, H / 2);
await legende("Les chacals", "pursue du dromadaire le plus isolé ; la torche les fait fuir (flee)");
await page.evaluate(() => {
  const j = game.chacals[0];
  if (j) j.pos.set(game.guide.pos.x + 110, game.guide.pos.y + 80);
  game.torcheDemandee = true; // torche allumée (clic maintenu)
});
await aller(W * 0.8, H * 0.56);
await page.evaluate(() => (game.torcheDemandee = false));
await aller(W - 8, H * 0.5);

// ----- Étape 3 -----
await page.waitForFunction(() => game.etape === 3);
await legende("Étape 3 : nuit et tempête", "en formation V, la tempête égare trois fois moins de dromadaires");
await page.keyboard.press("v");
await page.evaluate(() => {
  const t = game.stage.tempete;
  if (t) t.pos.set(width * 0.42, height * 0.38);
});
await aller(W * 0.48, H * 0.52);
await legende("Arrivée", "arrive de chaque point lumineux sur textToPoints(« OASIS »)");
const finale = await page.evaluate(() => ({ x: game.stage.oasisFinale.pos.x, y: game.stage.oasisFinale.pos.y }));
await aller(finale.x - 10, finale.y);
await attendre(1500);
await legende(null);
await page.evaluate(() => window.__finMusique(3));
await attendre(3300);

// ---------- Arrêt et récupération du fichier ----------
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
const duree = (Date.now() - debutEnregistrement) / 1000;
const fin = await page.evaluate(() => ({ etat: game.etat, camels: game.camels.length, depart: game.nbCamelsDepart }));
await navigateur.close();
if (serveur) serveur.close();

// ---------- Description YouTube, avec les moments clés minutés ----------
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// Description écrite comme par l'étudiant, en français correct (espace insécable
// avant : ; ! ?, guillemets « »), avec les moments clés minutés.
const NB = "\u00a0";
const PHRASES = [
  `L'écran d'accueil.`,
  `Le troupeau suit le guide sans jamais lui passer devant.`,
  `En file, chaque dromadaire marche dans les pas de celui qui le précède.`,
  `La formation en V garde les dromadaires les plus faibles au centre.`,
  `Les oiseaux tournent au-dessus de l'oasis cachée${NB}: il suffit de les suivre.`,
  `L'ancienne piste, suivie par les marchands${NB}; sur la piste, la caravane boit moins.`,
  `La gorge de l'étape 2, que la file traverse sans toucher les rochers.`,
  `Les chacals visent le dromadaire le plus isolé, et la torche les fait fuir.`,
  `La nuit et la tempête de l'étape 3${NB}: en V, on perd beaucoup moins de dromadaires.`,
  `L'arrivée, avec le mot «${NB}OASIS${NB}» écrit en points lumineux.`,
];
const description = `Bonjour,

Voici «${NB}La Dernière Caravane${NB}», le jeu que j'ai réalisé pour le cours de steering behaviors de Michel Buffa (Master 2 MIAGE IA2).

Le principe est simple${NB}: je guide une caravane de dromadaires de Marrakech jusqu'à une oasis lointaine, avant de manquer d'eau. Je ne contrôle que le guide, avec la souris${NB}; tout le reste de la caravane réagit seul, grâce aux comportements de Craig Reynolds que nous avons vus en cours (arrive, separate, flee, pursue, wander, follow, avoid et le flocking).

Dans la vidéo${NB}:
${chapitres.map((c, i) => `${mmss(c.t)} ${PHRASES[i] || c.titre}`).join("\n")}

Pour jouer, il suffit de la souris pour guider la caravane. Le clic maintenu allume la torche, les touches N, L et V changent la formation, D affiche le mode debug, P met en pause, R relance la partie et M coupe le son.

Jouer en ligne${NB}: (lien à ajouter)
Code source${NB}: (lien à ajouter)

La musique et les bruitages sont créés directement par le programme, sans aucun fichier audio${NB}: il n'y a donc aucun problème de droits d'auteur. La partie que l'on voit a été jouée automatiquement par un petit script, puis filmée depuis le jeu.

Bon visionnage${NB}!
`;
writeFileSync(path.join(DOSSIER, "description-youtube.txt"), description, "utf8");

process.stdout.write(
  `Vidéo enregistrée : ${path.relative(ROOT, SORTIE)} (≈ ${duree.toFixed(1)} s ; fin : ${fin.etat}, ${fin.camels}/${fin.depart} dromadaires)\n` +
    `Description : ${path.relative(ROOT, path.join(DOSSIER, "description-youtube.txt"))}\n`
);
