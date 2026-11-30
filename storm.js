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
    fill(190, 150, 100, 70);
    circle(0, 0, this.r * 2);
    fill(170, 130, 85, 90);
    circle(0, 0, this.r * 1.3);
    // Tourbillon : chaque grain tourne autour du centre
    fill(120, 90, 60, 160);
    for (const g of this.grains) {
      g.a += g.v;
      circle(Math.cos(g.a) * g.d, Math.sin(g.a) * g.d, g.t);
    }
    pop();
  }
}
