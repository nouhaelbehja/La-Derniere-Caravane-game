// Guide : le seul personnage contrôlé directement par le joueur (souris).
// Comportements : arrive sur la souris + avoid (rochers) + boundaries.
class Guide extends Vehicle {
  constructor(x, y) {
    // maxSpeed 4 et maxForce 0.25 : valeurs par défaut des sliders
    super(x, y, 4, 0.25);
    this.vel.set(0, 0); // le guide attend le joueur au départ
    this.r = 12;
    this.pathMaxLength = 0; // pas de traînée (économise une copie de vecteur par frame)
    // Facteur appliqué à maxSpeed par la formation (V : virage serré -> 0.8)
    this.facteurVitesse = 1;
  }

  applyBehaviors(cible, rochers, s) {
    // arrive, poids 1 : c'est l'objectif principal, le guide va où pointe la souris
    // et freine dans le rayon de freinage (rayonZoneDeFreinage).
    const fArrive = this.arrive(cible);

    // avoid, poids 3 par défaut (repère du prof, exemple 6 : avoid 3 contre
    // arrive 0.25 chez lui) : éviter un rocher passe avant la souris.
    const fAvoid = this.avoid(rochers);
    fAvoid.mult(s.poidsAvoid);

    // boundaries, poids 3 (repère du prof, exemple 6) : rester dans l'écran
    // doit l'emporter sur la souris si elle est trop près d'un bord.
    const fBords = this.boundaries(0, 0, width, height, 40);
    fBords.mult(3);

    this.applyForce(fArrive);
    this.applyForce(fAvoid);
    this.applyForce(fBords);
  }

  edges() {
    this.edgesBloquer();
  }

  show() {
    const h = 12; // hauteur du corps au-dessus du sol (vue 3/4)
    const v = this.vel.mag();
    const marche = v > 0.22 ? frameCount * 0.3 : 0;
    push();
    translate(this.pos.x, this.pos.y);
    // Anneau doré au sol : repère du personnage joué (il pulse doucement)
    noFill();
    stroke(255, 205, 60, 200);
    strokeWeight(3);
    const pulse = 1 + Math.sin(frameCount * 0.12) * 0.06;
    ellipse(0, 0, 40 * pulse, 20 * pulse);
    ombrePortee(26, 12, 6, 2);
    pattes([[2, -4], [2, 4]], this.cap, h, "#1c1c3a", 3, marche);
    translate(0, -h);
    rotate(this.cap);
    // Bâton de marche avec un pompon bleu (et la flamme si la torche est allumée)
    traitContoure(4, 11, 26, 11, 3, "#7a4a20");
    if (this.torche) {
      noStroke();
      fill(255, 140, 30, 200);
      circle(27, 11, 13 + Math.sin(frameCount * 0.5) * 2);
      fill(255, 235, 130);
      circle(27, 11, 6);
    } else {
      contour(1.5);
      fill("#2e86c1");
      circle(26, 11, 6);
    }
    // Grande robe indigo de Touareg, qui flotte derrière lui quand il marche
    const flotte = Math.sin(frameCount * 0.25) * Math.min(v, 4) * 1.2;
    contour(2.5);
    fill("#24307a");
    beginShape();
    vertex(9, 0);
    bezierVertex(9, -13, -6, -14, -14, -10);
    vertex(-24, -4 + flotte);
    vertex(-25, 3 + flotte);
    vertex(-14, 10);
    bezierVertex(-6, 14, 9, 13, 9, 0);
    endShape(CLOSE);
    // Liseré doré et ceinture rouge
    noFill();
    stroke("#f2c14e");
    strokeWeight(1.5);
    arc(-3, 0, 20, 20, HALF_PI + 0.3, PI + HALF_PI - 0.3);
    contour(2);
    fill("#c0392b");
    rect(-3, -11, 5, 22, 2);
    // Bras (manches) de chaque côté
    fill("#2c3a90");
    ellipse(2, -11, 9, 7);
    ellipse(2, 11, 9, 7);
    // Tête : chèche indigo (tagelmust) avec la fente des yeux, vue de dessus
    fill("#1b2363");
    circle(4, 0, 16);
    noStroke();
    fill("#d9a066");
    rect(8, -4, 3, 8, 1); // visage visible par la fente
    fill(20);
    circle(10, -2, 1.8);
    circle(10, 2, 1.8);
    fill(255, 255, 255, 90);
    circle(1, -3, 5); // reflet sur le tissu
    pop();

    if (Vehicle.debug) {
      // Vecteur vitesse (×10 pour être visible)
      this.drawVector(this.pos, p5.Vector.mult(this.vel, 10), "blue");
    }
  }
}
