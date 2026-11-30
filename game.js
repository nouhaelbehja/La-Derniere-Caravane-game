// Game : machine à états de la partie. Elle ne déplace rien elle-même :
// elle choisit quels véhicules agissent et avec quels réglages, puis
// déroule le pipeline du cours pour chacun.
class Game {
  static ETATS = {
    MENU: "MENU", // écran d'accueil (tâche 10)
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    WON: "WON", // tâche 10
    LOST: "LOST", // tâche 10
  };

  constructor(settings) {
    this.s = settings;
    this.reset();
  }

  // Nouvelle partie (touche R) : relit les réglages « nouvelle partie »
  reset() {
    // Le menu arrivera à la tâche 10 : pour l'instant on joue directement
    this.etat = Game.ETATS.PLAYING;

    // Départ à gauche : la caravane traverse l'écran vers la droite
    this.guide = new Guide(width * 0.3, height / 2);
    // Cible de la souris. Elle reste sur le guide tant que la souris n'a pas bougé
    this.cible = createVector(this.guide.pos.x, this.guide.pos.y);

    this.camels = [];
    this.nbCamelsDepart = this.s.nbCamels;

    // Valeurs du HUD, encore fixes : l'eau, la torche, les étapes et le score
    // arrivent aux tâches 6, 7, 9 et 10
    this.eau = 100;
    this.torche = 100;
    this.etape = 1;
    this.score = 0;
  }

  setCible(x, y) {
    // La cible reste dans le canvas, même si la souris en sort
    this.cible.set(constrain(x, 0, width), constrain(y, 0, height));
  }

  // Textes du HUD (les formations N, L, V arrivent aux tâches 3 et 4)
  nomFormation() {
    return "Troupeau (N)";
  }

  resumeFormation() {
    return "à venir";
  }

  togglePause() {
    if (this.etat === Game.ETATS.PLAYING) this.etat = Game.ETATS.PAUSED;
    else if (this.etat === Game.ETATS.PAUSED) this.etat = Game.ETATS.PLAYING;
  }

  update() {
    if (this.etat !== Game.ETATS.PLAYING) return;

    // Réglages du panneau appliqués au guide
    const g = this.guide;
    g.maxSpeed = this.s.guideMaxSpeed * g.facteurVitesse;
    g.maxForce = this.s.guideMaxForce;
    g.rayonZoneDeFreinage = this.s.rayonFreinage;

    // Pipeline du cours : applyBehaviors -> applyForce -> update -> edges
    g.applyBehaviors(this.cible);
    g.update();
    g.edges();
  }

  show() {
    if (Vehicle.debug) {
      // Cible de la souris : petite croix
      push();
      stroke(220, 38, 38);
      strokeWeight(2);
      line(this.cible.x - 6, this.cible.y, this.cible.x + 6, this.cible.y);
      line(this.cible.x, this.cible.y - 6, this.cible.x, this.cible.y + 6);
      pop();
    }
    for (const c of this.camels) c.show();
    this.guide.show();
  }
}
