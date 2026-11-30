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
    push();
    translate(this.pos.x, this.pos.y);
    ombrePortee(30, 22);
    rotate(this.cap);
    // Bâton de marche, tenu devant à droite
    traitContoure(2, 10, 22, 10, 3, "#8b5a2b");
    // Cape bleu indigo (vue de dessus) : couleur froide, bien distincte du sable
    contour(2.5);
    fill("#3a3fa8");
    ellipse(-2, 0, 26, 24);
    // Écharpe rouge sur les épaules
    fill("#d94a3a");
    arc(-2, 0, 26, 24, -0.9, 0.9, CHORD);
    // Tête : turban blanc avec un pan orange
    fill("#f5efe0");
    circle(4, 0, 15);
    noStroke();
    fill("#f0a030");
    circle(7, -3, 5);
    pop();

    if (Vehicle.debug) {
      // Vecteur vitesse (×10 pour être visible)
      this.drawVector(this.pos, p5.Vector.mult(this.vel, 10), "blue");
    }
  }
}
