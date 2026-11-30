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
    // Elle sautille quand elle bouge : hauteur qui rebondit
    const v2 = this.vel.magSq();
    const h = v2 > 0.2 ? 3 + Math.abs(Math.sin(frameCount * 0.4 + this.pos.x)) * 7 : 3;
    push();
    translate(this.pos.x, this.pos.y);
    ombrePortee(10, 5, 3, 1);
    translate(0, -h);
    rotate(this.cap);
    // Longue queue fine avec un pompon
    stroke(CONTOUR);
    strokeWeight(1.5);
    line(-4, 0, -14, 0);
    contour(1.5);
    fill("#3b2414");
    circle(-14, 0, 4);
    // Corps
    fill("#e0b47a");
    ellipse(0, 0, 10, 8);
    pop();
  }
}
