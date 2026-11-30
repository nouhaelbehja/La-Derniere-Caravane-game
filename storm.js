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
    // Tempête en vue 3/4 : un nuage de poussière au sol (zone dangereuse, rayon r)
    // et une colonne de sable qui tourbillonne et monte. Dessinée APRÈS
    // l'obscurité de la nuit pour rester bien visible (retour de l'étudiant).
    const t = frameCount;
    push();
    translate(this.pos.x, this.pos.y);
    // Zone dangereuse au sol : cercle qui pulse en pointillés
    noFill();
    stroke(255, 120, 60, 150 + Math.sin(t * 0.1) * 60);
    strokeWeight(3);
    drawingContext.setLineDash([14, 10]);
    drawingContext.lineDashOffset = -t * 0.8;
    ellipse(0, 0, this.r * 2, this.r * 1.6);
    drawingContext.setLineDash([]);
    // Nuage de poussière au sol
    noStroke();
    fill(215, 170, 110, 90);
    ellipse(0, 0, this.r * 2.1, this.r * 1.5);
    // Colonne qui monte : ellipses empilées, de plus en plus larges, qui ondulent
    for (let k = 0; k < 10; k++) {
      const y = -k * 20;
      const l = this.r * 0.35 + k * this.r * 0.14;
      const x = Math.sin(t * 0.06 + k * 0.7) * k * 2.5;
      stroke(120, 80, 45, 170);
      strokeWeight(2);
      fill(225, 180, 120, 150 - k * 8);
      ellipse(x, y, l, l * 0.32);
    }
    // Grains qui tournent autour de la colonne
    noStroke();
    fill(250, 220, 170, 220);
    for (const g of this.grains) {
      g.a += g.v * 2;
      circle(Math.cos(g.a) * g.d, Math.sin(g.a) * g.d * 0.5 - (g.d / this.r) * 120, g.t);
    }
    // Étiquette
    fill(255, 230, 190);
    stroke(CONTOUR);
    strokeWeight(4);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(15);
    // L'étiquette reste dans l'écran même si la tempête est tout en haut
    text("TEMPÊTE", 0, Math.max(-this.r * 2.25, 16 - this.pos.y));
    pop();
  }
}
