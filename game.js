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
    this.formation = new Formation();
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

    // Dromadaires en petit groupe derrière le guide (à sa gauche),
    // sur une grille de 4 lignes espacée de 30 px
    this.camels = [];
    this.nbCamelsDepart = this.s.nbCamels;
    for (let i = 0; i < this.s.nbCamels; i++) {
      const col = Math.floor(i / 4);
      const lig = i % 4;
      this.camels.push(new Camel(this.guide.pos.x - 60 - col * 30, this.guide.pos.y - 45 + lig * 30));
    }
    this.formation.setMode("N");
    this.majVoisins();

    // Valeurs du HUD, encore fixes : l'eau, la torche, les étapes et le score
    // arrivent aux tâches 6, 7, 9 et 10
    this.eau = 100;
    this.torche = 100;
    this.etape = 1;
    this.score = 0;
  }

  // Voisins pour separate : les dromadaires + le guide. Tableau construit
  // une fois (et à chaque changement du troupeau), pas à chaque frame.
  majVoisins() {
    this.voisins = [...this.camels, this.guide];
  }

  setCible(x, y) {
    // La cible reste dans le canvas, même si la souris en sort
    this.cible.set(constrain(x, 0, width), constrain(y, 0, height));
  }

  // Textes du HUD
  nomFormation() {
    return Formation.NOMS[this.formation.mode];
  }

  resumeFormation() {
    return Formation.RESUMES[this.formation.mode];
  }

  // Touches N, L, V
  changerFormation(mode) {
    this.formation.setMode(mode);
  }

  togglePause() {
    if (this.etat === Game.ETATS.PLAYING) this.etat = Game.ETATS.PAUSED;
    else if (this.etat === Game.ETATS.PAUSED) this.etat = Game.ETATS.PLAYING;
  }

  update() {
    if (this.etat !== Game.ETATS.PLAYING) return;

    // Réglages du panneau appliqués au guide.
    // La formation peut le ralentir (V en virage serré).
    const g = this.guide;
    g.facteurVitesse = this.formation.facteurVitesseGuide(g, this.cible);
    g.maxSpeed = this.s.guideMaxSpeed * g.facteurVitesse;
    g.maxForce = this.s.guideMaxForce;
    g.rayonZoneDeFreinage = this.s.rayonFreinage;

    // Pipeline du cours : applyBehaviors -> applyForce -> update -> edges
    g.applyBehaviors(this.cible);
    g.update();
    g.edges();

    // La formation calcule les cibles autour du guide (point derrière, cercle devant)
    this.formation.update(g, this.camels.length, this.s);

    for (let i = 0; i < this.camels.length; i++) {
      const c = this.camels[i];
      c.rayonZoneDeFreinage = this.s.rayonFreinage;
      c.applyBehaviors(i, g, this.camels, this.voisins, this.formation, this.s);
      c.update();
      c.edges();
    }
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
    this.formation.show(this.s, this.guide, this.camels);
    for (const c of this.camels) c.show(this.s);
    this.guide.show();
  }
}
