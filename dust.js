// Dust : petit nuage de poussière soulevé par les pas d'un dromadaire.
// Il bouge et s'efface, donc c'est un Vehicle (règle d'architecture).
// Comportement : arrive sur un point un peu au-dessus de son départ (il monte
// et ralentit), pendant que son rayon grandit et qu'il devient transparent.
class Dust extends Vehicle {
  constructor(x, y) {
    super(x, y, 0.8, 0.05);
    this.vel = p5.Vector.random2D().mult(0.4);
    this.cible = createVector(x + random(-6, 6), y - 10);
    this.rayonZoneDeFreinage = 12;
    this.pathMaxLength = 0;
    this.vie = 1;
  }

  applyBehaviors() {
    // arrive poids 1 : la poussière monte doucement et s'immobilise
    this.applyForce(this.arrive(this.cible));
    this.vie -= 1 / 40;
  }

  get fini() {
    return this.vie <= 0;
  }

  show() {
    push();
    noStroke();
    fill(240, 215, 170, 140 * this.vie);
    circle(this.pos.x, this.pos.y, 6 + (1 - this.vie) * 10);
    pop();
  }
}
