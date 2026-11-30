// LightPoint : point lumineux qui forme le mot « OASIS » à la victoire.
// Même principe que TextFragment (3-Arrival) et l'exercice du transparent 24 :
// chaque point fait un arrive sur un point de textToPoints().
class LightPoint extends Vehicle {
  constructor(x, y, cibleX, cibleY) {
    // maxSpeed 7, maxForce 0.4 : ils jaillissent de l'oasis puis freinent sur la lettre
    super(x, y, 7, 0.4);
    this.vel = p5.Vector.random2D().mult(random(2, 6)); // gerbe au départ
    this.cible = createVector(cibleX, cibleY);
    this.r = 3;
    this.pathMaxLength = 0;
    this.rayonZoneDeFreinage = 80;
    this.phase = random(TWO_PI); // scintillement décalé
  }

  applyBehaviors() {
    // arrive poids 1 : seul objectif, se poser exactement sur sa place de la lettre
    this.applyForce(this.arrive(this.cible));
  }

  show() {
    const eclat = 200 + 55 * Math.sin(frameCount * 0.1 + this.phase);
    push();
    noStroke();
    fill(255, 210, 90, 60);
    circle(this.pos.x, this.pos.y, 12);
    fill(255, 240, 170, eclat);
    circle(this.pos.x, this.pos.y, 5);
    pop();
  }
}
