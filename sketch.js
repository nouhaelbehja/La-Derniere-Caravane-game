// La Dernière Caravane — sketch.js
// Tâche 1 : squelette minimal. Un seul Vehicle du prof en wander, pour
// vérifier que tout se charge. Le vrai jeu arrive à partir de la tâche 2.

// Couleur du sable, pré-calculée dans setup() (P5JS_BEST_PRACTICES 2.5)
let couleurSable;

// Tous les véhicules de la scène
const vehicles = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  couleurSable = color(217, 183, 126);

  // Démonstration : un véhicule du prof qui erre (wander).
  // maxSpeed 3 et maxForce 0.2 : une errance calme et lisible.
  const demo = new Vehicle(width / 2, height / 2, 3, 0.2);
  // Le debug du wander du prof ne s'affiche que si wanderWeight > 0
  demo.wanderWeight = 1;
  demo.color = "#7c4a1e";
  vehicles.push(demo);
}

function draw() {
  background(couleurSable);

  for (const v of vehicles) {
    // Pipeline du cours : applyBehaviors -> applyForce -> update -> edges -> show.
    // Sans argument, applyBehaviors() du prof applique wander().
    v.applyBehaviors();
    v.update();
    v.edges();
    v.show();
  }
}

function keyPressed() {
  // D : mode debug (vecteurs, cercle du wander...)
  if (key === "d" || key === "D") {
    Vehicle.debug = !Vehicle.debug;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// Objet en lecture seule utilisé par l'outil de test automatique
// (tools/verify.mjs). Il ne sert pas au jeu lui-même.
window.__game = {
  get vehicles() {
    return vehicles.map((v) => ({ x: v.pos.x, y: v.pos.y, vx: v.vel.x, vy: v.vel.y }));
  },
  get debug() {
    return Vehicle.debug;
  },
  get frameCount() {
    return typeof frameCount === "number" ? frameCount : 0;
  },
};
