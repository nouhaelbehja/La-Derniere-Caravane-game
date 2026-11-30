// Jackal : chacal du désert. Machine à états (sélection d'action de Reynolds) :
//   WANDER : wander + separate (chacals) + avoid + boundaries
//   HUNT   : pursue(dromadaire le plus isolé, T) + separate + avoid + boundaries
//   FLEE   : flee(guide) quand la torche l'éclaire
//   REPU   : s'éloigne en wander quelques secondes après une attaque
// La règle « le plus isolé » choisit seulement la CIBLE ; le mouvement est
// fait par les comportements du cours (pursue, flee, wander...).
class Jackal extends Vehicle {
  static DETECTION = 300; // rayon dans lequel il repère un dromadaire
  static VOISINAGE = 100; // rayon dans lequel on compte les voisins d'une proie

  constructor(x, y) {
    super(x, y, 3.5, 0.2);
    this.vel = p5.Vector.random2D().mult(2);
    this.r = 9;
    this.pathMaxLength = 0;
    this.wanderWeight = 1; // active le debug du wander du prof
    this.etat = "WANDER";
    this.cible = null;
    this.repos = 0; // frames restantes en REPU
  }

  // Choix de la cible : le dromadaire qui a le MOINS de voisins à 100 px
  // (le guide compte pour 3 voisins : il protège ceux qui sont près de lui).
  // Un dromadaire faible compte un voisin de moins (proie plus tentante).
  // En cas d'égalité, le plus proche du chacal.
  choisirCible(camels, guide) {
    let meilleur = null;
    let meilleurScore = Infinity;
    let meilleureDist = Infinity;
    const det2 = Jackal.DETECTION * Jackal.DETECTION;
    const r2 = Jackal.VOISINAGE * Jackal.VOISINAGE;
    for (const c of camels) {
      const dx = c.pos.x - this.pos.x;
      const dy = c.pos.y - this.pos.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > det2) continue;
      let score = c.faible ? -1 : 0;
      for (const o of camels) {
        if (o === c) continue;
        const ox = o.pos.x - c.pos.x;
        const oy = o.pos.y - c.pos.y;
        if (ox * ox + oy * oy < r2) score++;
      }
      const gx = guide.pos.x - c.pos.x;
      const gy = guide.pos.y - c.pos.y;
      if (gx * gx + gy * gy < r2) score += 3;
      if (score < meilleurScore || (score === meilleurScore && d2 < meilleureDist)) {
        meilleur = c;
        meilleurScore = score;
        meilleureDist = d2;
      }
    }
    return meilleur;
  }

  applyBehaviors(game) {
    const s = game.s;
    const g = game.guide;
    this.maxSpeed = s.vitesseChacals;

    // --- Sélection d'action ---
    const dgx = this.pos.x - g.pos.x;
    const dgy = this.pos.y - g.pos.y;
    const dGuide2 = dgx * dgx + dgy * dgy;
    const rTorche = s.rayonTorche;
    if (game.torcheActive && dGuide2 < rTorche * rTorche) {
      this.etat = "FLEE";
    } else if (this.etat === "FLEE" && dGuide2 < 1.3 * 1.3 * rTorche * rTorche && game.torcheActive) {
      // garde sa fuite tant qu'il est près de la lumière
    } else if (this.repos > 0) {
      this.repos--;
      this.etat = "REPU";
    } else {
      this.cible = this.choisirCible(game.camels, g);
      this.etat = this.cible ? "HUNT" : "WANDER";
    }

    // --- Forces (poids commentés) ---
    // avoid 3 et boundaries 3 : repères du prof (exemple 6), toujours actifs
    const fAvoid = this.avoid(game.stage.rochers);
    fAvoid.mult(3);
    const fBords = this.boundaries(0, 0, width, height, 30);
    fBords.mult(3);
    this.applyForce(fAvoid);
    this.applyForce(fBords);

    if (this.etat === "FLEE") {
      // flee poids 2 : la peur du feu l'emporte sur tout le reste
      const f = this.flee(g.pos);
      f.mult(2);
      this.applyForce(f);
      return;
    }

    // separate entre chacals, poids 1.2 (repère du prof, exemple 5-3) :
    // la meute s'étale et attaque par plusieurs côtés
    const fSep = this.separate(game.chacals, 60);
    fSep.mult(1.2);
    this.applyForce(fSep);

    if (this.etat === "HUNT") {
      // pursue poids 1 : interception du dromadaire choisi (T réglable)
      const f = this.pursue(this.cible, s.tPursue);
      this.applyForce(f);
    } else {
      // wander poids 1 : rôde en attendant une proie
      this.applyForce(this.wander());
    }
  }

  edges() {
    this.edgesBloquer();
  }

  // La nuit, seuls les yeux brillent dans le noir (dessinés par-dessus l'obscurité)
  showYeux() {
    push();
    translate(this.pos.x, this.pos.y - 7); // corps à 7 px du sol (vue 3/4)
    rotate(this.cap);
    noStroke();
    fill(255, 230, 90);
    circle(14, -2, 3.5);
    circle(14, 2, 3.5);
    pop();
  }

  show() {
    const h = 7;
    const marche = this.vel.magSq() > 0.05 ? frameCount * 0.45 : 0;
    push();
    translate(this.pos.x, this.pos.y);
    ombrePortee(24, 10, 5, 2);
    pattes([[-6, -3], [-6, 3], [6, -3], [6, 3]], this.cap, h, "#7a6240", 2.5, marche);
    translate(0, -h);
    rotate(this.cap);
    // Queue touffue
    traitContoure(-8, 0, -19, 2, 4, "#8a7048");
    // Corps fin gris-jaune, dos plus sombre
    contour(2.2);
    fill("#b39a68");
    ellipse(0, 0, 24, 11);
    noStroke();
    fill("#8f7a50");
    ellipse(-2, 0, 18, 4);
    // Tête et oreilles pointues
    contour(2.2);
    fill("#a08455");
    ellipse(12, 0, 11, 9);
    triangle(10, -3, 13, -10, 16, -3);
    triangle(10, 3, 13, 10, 16, 3);
    // Yeux jaunes
    noStroke();
    fill(250, 220, 80);
    circle(15, -2, 2.8);
    circle(15, 2, 2.8);
    pop();

    if (Vehicle.debug) {
      push();
      noStroke();
      fill(120, 0, 0);
      textSize(10);
      textAlign(CENTER, BOTTOM);
      text(this.etat, this.pos.x, this.pos.y - 18);
      if (this.etat === "HUNT" && this.cible) {
        stroke(200, 0, 0, 150);
        line(this.pos.x, this.pos.y, this.cible.pos.x, this.cible.pos.y);
      }
      pop();
    }
  }
}
