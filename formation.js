// Formation : couche « sélection d'action » (Reynolds) de la caravane.
// Elle ne déplace personne : elle calcule les CIBLES et les POIDS que chaque
// dromadaire utilisera avec les comportements du cours (arrive, flee, separate).
// Ce n'est pas un Vehicle : c'est un objet de calcul, rien n'est dessiné à part le debug.
class Formation {
  static NOMS = { N: "Troupeau (N)" };
  static RESUMES = { N: "ramasse large, passe mal les gorges" };

  constructor() {
    this.mode = "N";
    // Vecteurs réutilisés à chaque frame (pas d'allocation dans draw())
    this.pointDerriere = createVector(0, 0);
    this.centreDevant = createVector(0, 0);
  }

  setMode(mode) {
    if (Formation.NOMS[mode]) this.mode = mode;
  }

  // Calcule les points de référence autour du guide, une fois par frame.
  update(guide, s) {
    // Direction du guide : son cap (reste valable quand il est arrêté)
    const fx = Math.cos(guide.cap);
    const fy = Math.sin(guide.cap);

    // Suivi de leader non naïf (transparent 50) :
    // point DERRIÈRE le guide = pos − direction × distance
    this.pointDerriere.set(guide.pos.x - fx * s.distDerriere, guide.pos.y - fy * s.distDerriere);
    // cercle DEVANT le guide (zone interdite, à fuir), à la même distance devant
    this.centreDevant.set(guide.pos.x + fx * s.distDerriere, guide.pos.y + fy * s.distDerriere);
  }

  show(s) {
    if (!Vehicle.debug) return;
    push();
    noFill();
    // Cercle devant le guide (rouge) : un dromadaire qui y entre le fuit
    stroke(239, 68, 68, 200);
    strokeWeight(1.5);
    circle(this.centreDevant.x, this.centreDevant.y, s.rayonDevant * 2);
    // Point derrière le guide (vert) : cible du arrive du troupeau
    noStroke();
    fill(22, 163, 74);
    circle(this.pointDerriere.x, this.pointDerriere.y, 10);
    pop();
  }
}
