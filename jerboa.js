// Jerboa : gerboise, la petite vie du désert.
// Comportements : wander, puis flee à l'approche de la caravane.
class Jerboa extends Vehicle {
  constructor(x, y) {
    super(x, y, 3.5, 0.25);
    this.vel = p5.Vector.random2D();
    this.r = 4;
    this.pathMaxLength = 0;
    this.distanceCercle = 40; // petit cercle de wander : trajets courts et nerveux
    this.wanderRadius = 20;
    this.wanderWeight = 1;
  }

  // menaces : guide + dromadaires
  applyBehaviors(menaces) {
    // Sélection d'action : la menace la plus proche (distance au carré)
    let proche = null;
    let record = 90 * 90; // elle ne réagit qu'à moins de 90 px
    for (const m of menaces) {
      const dx = m.pos.x - this.pos.x;
      const dy = m.pos.y - this.pos.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < record) {
        record = d2;
        proche = m;
      }
    }
    if (proche) {
      // flee poids 2 : la fuite remplace l'errance
      const f = this.flee(proche.pos);
      f.mult(2);
      this.applyForce(f);
    } else {
      // wander poids 0.5 : elle trottine sans s'éloigner beaucoup
      const w = this.wander();
      w.mult(0.5);
      this.applyForce(w);
    }
    // boundaries poids 3 (repère du prof) : elle reste dans l'écran
    const b = this.boundaries(0, 0, width, height, 30);
    b.mult(3);
    this.applyForce(b);
  }

  edges() {
    this.edgesBloquer();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.cap);
    noStroke();
    // Longue queue fine avec un pompon
    stroke(150, 110, 70);
    strokeWeight(1);
    line(-4, 0, -14, 0);
    noStroke();
    fill(90, 60, 35);
    circle(-14, 0, 3);
    // Corps
    fill(205, 160, 105);
    ellipse(0, 0, 9, 7);
    pop();
  }
}
