// Storm : tempête de sable, grand obstacle MOBILE (donc un Vehicle).
// Comportements : wander lent + boundaries. Les dromadaires pris dedans
// risquent de s'égarer (géré par Game) ; en formation V le risque est divisé par 3.
class Storm extends Vehicle {
  static RISQUE = 0.006; // probabilité par frame qu'un dromadaire pris dedans s'égare

  constructor(x, y) {
    // maxSpeed 1.2 : elle avance lentement, le joueur peut la contourner
    super(x, y, 1.2, 0.05);
    this.vel = p5.Vector.random2D().mult(1);
    this.r = 95;
    this.pathMaxLength = 0;
    this.wanderWeight = 1;
    // Grains de sable dessinés en tourbillon : tirés une seule fois
    this.grains = [];
    for (let i = 0; i < 70; i++) {
      this.grains.push({ a: random(TWO_PI), d: random(10, this.r), v: random(0.01, 0.04), t: random(2, 6) });
    }
  }

  applyBehaviors() {
    // wander poids 1 : trajectoire imprévisible
    this.applyForce(this.wander());
    // boundaries poids 3 (repère du prof), marge 100 : elle reste dans l'écran
    const b = this.boundaries(0, 0, width, height, 100);
    b.mult(3);
    this.applyForce(b);
  }

  // Vrai si le véhicule v est dans la tempête (distance au carré)
  contient(v) {
    const dx = v.pos.x - this.pos.x;
    const dy = v.pos.y - this.pos.y;
    return dx * dx + dy * dy < this.r * this.r;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    // Nuage de sable en couches, qui tourne lentement
    const rot = frameCount * 0.01;
    fill(200, 155, 100, 60);
    circle(0, 0, this.r * 2.1);
    fill(185, 140, 90, 70);
    for (let k = 0; k < 5; k++) {
      const a = rot + (k / 5) * TWO_PI;
      ellipse(Math.cos(a) * this.r * 0.45, Math.sin(a) * this.r * 0.45, this.r * 1.1, this.r * 0.8);
    }
    // Bras de la spirale (contour sombre en pointillés)
    noFill();
    stroke(110, 75, 45, 140);
    strokeWeight(3);
    drawingContext.setLineDash([10, 12]);
    for (let k = 0; k < 3; k++) arc(0, 0, this.r * (0.8 + k * 0.4), this.r * (0.8 + k * 0.4), rot * 2 + k, rot * 2 + k + PI);
    drawingContext.setLineDash([]);
    // Tourbillon de grains
    noStroke();
    fill(110, 80, 50, 170);
    for (const g of this.grains) {
      g.a += g.v;
      circle(Math.cos(g.a) * g.d, Math.sin(g.a) * g.d, g.t);
    }
    pop();
  }
}
