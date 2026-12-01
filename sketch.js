// La Dernière Caravane — sketch.js
// Point d'entrée p5.js : crée le jeu, le panneau de réglages et le HUD,
// puis relaie la souris et le clavier.

// Réglages courants. Le panneau les modifie, le jeu les lit à chaque frame.
const settings = {
  // Guide
  guideMaxSpeed: 4,
  guideMaxForce: 0.25,
  rayonFreinage: 100,
  // Troupeau (tâche 3)
  nbCamels: 12,
  distDerriere: 60,
  rayonDevant: 60,
  distSeparation: 40,
  poidsArrive: 0.25,
  poidsSeparate: 0.5,
  poidsEvade: 1.5,
  // Formations (tâche 4)
  distFile: 20,
  // Obstacles (tâche 5)
  poidsAvoid: 3,
  // Oiseaux (tâche 6)
  nbOiseaux: 40,
  perceptionOiseaux: 50,
  // Chacals et torche (tâche 7)
  tPursue: 10,
  vitesseChacals: 3.5,
  rayonTorche: 120,
};

// Sliders du panneau : min / max / pas de la spécification
const DEFINITIONS_SLIDERS = [
  { groupe: "Guide", cle: "guideMaxSpeed", libelle: "Vitesse max du guide", min: 1, max: 10, pas: 0.5 },
  { groupe: "Guide", cle: "guideMaxForce", libelle: "Force max du guide", min: 0.05, max: 1, pas: 0.05 },
  { groupe: "Guide", cle: "rayonFreinage", libelle: "Rayon de freinage", min: 30, max: 200, pas: 10 },
  { groupe: "Troupeau", cle: "nbCamels", libelle: "Dromadaires (nouvelle partie)", min: 4, max: 30, pas: 1 },
  { groupe: "Troupeau", cle: "distDerriere", libelle: "Distance derrière le guide", min: 20, max: 150, pas: 5 },
  { groupe: "Troupeau", cle: "rayonDevant", libelle: "Rayon du cercle devant", min: 20, max: 150, pas: 5 },
  { groupe: "Troupeau", cle: "distSeparation", libelle: "Distance de séparation", min: 15, max: 100, pas: 5 },
  { groupe: "Troupeau", cle: "poidsArrive", libelle: "Poids arrive", min: 0, max: 3, pas: 0.05 },
  { groupe: "Troupeau", cle: "poidsSeparate", libelle: "Poids separate", min: 0, max: 5, pas: 0.1 },
  { groupe: "Troupeau", cle: "poidsEvade", libelle: "Poids evade du guide", min: 0, max: 5, pas: 0.1 },
  { groupe: "Formations (N, L, V)", cle: "distFile", libelle: "Distance dans la file", min: 10, max: 60, pas: 2 },
  { groupe: "Obstacles", cle: "poidsAvoid", libelle: "Poids avoid", min: 0, max: 10, pas: 0.5 },
  { groupe: "Oiseaux", cle: "nbOiseaux", libelle: "Nombre d'oiseaux", min: 10, max: 100, pas: 5 },
  { groupe: "Oiseaux", cle: "perceptionOiseaux", libelle: "Perception des oiseaux", min: 20, max: 120, pas: 5 },
  { groupe: "Chacals et torche", cle: "tPursue", libelle: "T de pursue (frames)", min: 2, max: 30, pas: 1 },
  { groupe: "Chacals et torche", cle: "vitesseChacals", libelle: "Vitesse max des chacals", min: 1, max: 8, pas: 0.5 },
  { groupe: "Chacals et torche", cle: "rayonTorche", libelle: "Rayon de la torche", min: 40, max: 250, pas: 10 },
];

let couleurSable; // pré-calculée dans setup() (P5JS_BEST_PRACTICES 2.5)
let police; // Inconsolata (licence OFL), pour textToPoints
let game;
const sons = new Sons(); // effets sonores synthétisés (touche M pour couper)

function preload() {
  police = loadFont("assets/inconsolata.otf");
}
let panneau;
let hud;

function setup() {
  createCanvas(windowWidth, windowHeight);
  couleurSable = color(217, 183, 126);
  // ?test dans l'URL : l'outil de vérification saute l'écran de menu
  const sauterMenu = new URLSearchParams(window.location.search).has("test");
  game = new Game(settings, police, sauterMenu, sons);
  hud = new Hud();
  panneau = new SettingsPanel(DEFINITIONS_SLIDERS, settings, (actif) => {
    Vehicle.debug = actif;
  });
}

function draw() {
  background(couleurSable);
  game.update();
  game.show();
  hud.show(game);
}

// ----- Souris -----
// p5 écoute la souris sur toute la fenêtre : un geste au-dessus du panneau
// ne doit déclencher aucune action de jeu.
function mouseMoved(event) {
  if (panneau.contient(event.target)) return;
  game.setCible(mouseX, mouseY);
}

function mouseDragged(event) {
  if (panneau.contient(event.target)) return;
  // Bac à sable (B) : glisser la souris peint des rochers
  if (game.bacASable) {
    game.ajouterRocher(mouseX, mouseY);
    return;
  }
  game.setCible(mouseX, mouseY);
}

function mousePressed(event) {
  if (panneau.contient(event.target)) return;
  sons.demarrer(); // le navigateur n'autorise le son qu'après un geste du joueur
  if (game.etat === Game.ETATS.MENU) {
    game.demarrer();
    return;
  }
  // Clic maintenu : la torche (sauf dans le bac à sable, où l'on peint)
  if (!game.bacASable) game.torcheDemandee = true;
}

function mouseReleased() {
  game.torcheDemandee = false;
}

// ----- Clavier -----
function keyPressed() {
  sons.demarrer();
  if (key === "m" || key === "M") {
    sons.basculer();
    return;
  }
  if (keyCode === ENTER) {
    game.demarrer();
    return;
  }
  const k = key.toLowerCase();
  if (k === "d") {
    Vehicle.debug = !Vehicle.debug;
    panneau.setDebug(Vehicle.debug);
  } else if (k === "p") {
    game.togglePause();
  } else if (k === "r") {
    game.reset();
  } else if (k === "n" || k === "l" || k === "v") {
    game.changerFormation(k.toUpperCase());
  } else if (k === "o") {
    game.ajouterRocher(mouseX, mouseY, 26);
  } else if (k === "b") {
    game.basculerBacASable();
  } else if (k === "w") {
    game.ajouterChacal();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Objet en lecture seule pour l'outil de test automatique (tools/verify.mjs).
// Il ne sert pas au jeu lui-même.
window.__game = {
  get frameCount() {
    return typeof frameCount === "number" ? frameCount : 0;
  },
  get debug() {
    return Vehicle.debug;
  },
  get etat() {
    return game.etat;
  },
  get guide() {
    const g = game.guide;
    return { x: g.pos.x, y: g.pos.y, vitesse: g.vel.mag(), facteurVitesse: g.facteurVitesse };
  },
  get depart() {
    return { ...game.depart };
  },
  get etape() {
    return game.etape;
  },
  get rochers() {
    return game.stage.rochers.map((r) => ({ x: r.pos.x, y: r.pos.y, r: r.r }));
  },
  get eau() {
    return game.eau;
  },
  get oiseaux() {
    return game.oiseaux.map((b) => ({ x: b.pos.x, y: b.pos.y }));
  },
  get oasisCachee() {
    const o = game.stage.oasisCachee();
    return o ? { x: o.pos.x, y: o.pos.y, r: o.r } : null;
  },
  get chocs() {
    return game.chocs;
  },
  get cible() {
    return { x: game.cible.x, y: game.cible.y };
  },
  get panneauOuvert() {
    return panneau.ouvert;
  },
  get caseDebug() {
    return panneau.caseDebug.checked;
  },
  get formation() {
    return game.formation.mode;
  },
  get camels() {
    const ordre = [...game.suiveurs, ...game.camels.filter((c) => c.egare)];
    return ordre.map((c) => ({ x: c.pos.x, y: c.pos.y, etat: c.etat, framesDansCercle: c.framesDansCercle, chocs: c.chocs, egare: c.egare, faible: c.faible }));
  },
  get chacals() {
    return game.chacals.map((j) => ({ x: j.pos.x, y: j.pos.y, etat: j.etat, cible: j.cible ? { x: j.cible.pos.x, y: j.cible.pos.y } : null }));
  },
  get ambiance() {
    return game.stage.ambiance;
  },
  get tempete() {
    const t = game.stage.tempete;
    return t ? { x: t.pos.x, y: t.pos.y, r: t.r } : null;
  },
  get lumieres() {
    return game.lumieres.map((l) => ({ x: l.pos.x, y: l.pos.y, cx: l.cible.x, cy: l.cible.y }));
  },
  get places() {
    return game.suiveurs.map((c) => ({ x: c.pos.x, y: c.pos.y, place: c.placeArrivee ? { x: c.placeArrivee.x, y: c.placeArrivee.y } : null }));
  },
  get score() {
    return { final: game.scoreFinal, courant: game.calculerScore(), temps: game.temps, eau: game.eau };
  },
  get raisonDefaite() {
    return game.raisonDefaite;
  },
  get surPiste() {
    return game.surPiste;
  },
  get marchands() {
    const p = game.stage.piste;
    return game.stage.marchands.map((m) => ({ x: m.pos.x, y: m.pos.y, surPiste: p ? p.contient(m.pos) : false }));
  },
  get gerboises() {
    return game.stage.gerboises.map((j) => ({ x: j.pos.x, y: j.pos.y }));
  },
  get torche() {
    return { niveau: game.torche, active: game.torcheActive };
  },
  get places() {
    return game.formation.places.slice(0, game.camels.length).map((p) => ({ x: p.x, y: p.y }));
  },
  get pointDerriere() {
    return { x: game.formation.pointDerriere.x, y: game.formation.pointDerriere.y };
  },
  get settings() {
    return { ...settings };
  },
};
