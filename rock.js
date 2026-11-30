// Rock : rocher du désert. Immobile, mais c'est un Vehicle (règle d'architecture :
// tout élément susceptible de bouger en est un) : vel (0,0), maxSpeed 0.
class Rock extends Vehicle {
  constructor(x, y, r) {
    super(x, y, 0, 0); // maxSpeed 0, maxForce 0 : il ne bouge pas
    this.r = r;
    // MODIF D3 (voir vehicle.js) : rayon réel utilisé par avoid()
    this.avoidRadius = r;
    this.pathMaxLength = 0;

    // Contour irrégulier tiré une seule fois (pas de random() dans draw())
    this.contour = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TWO_PI;
      const k = random(0.82, 1.08);
      this.contour.push({ x: Math.cos(a) * r * k, y: Math.sin(a) * r * k });
    }
  }

  show() {
    // Vue 3/4 : le rocher a une hauteur. On empile sa face latérale (sombre)
    // du sol jusqu'à la hauteur h, puis on pose la face du dessus (claire).
    const h = this.r * 0.55;
    push();
    translate(this.pos.x, this.pos.y);
    // Ombre portée, allongée vers la droite (lumière en haut à gauche)
    noStroke();
    fill(60, 35, 15, 60);
    beginShape();
    for (const p of this.contour) vertex(p.x * 1.1 + 9, p.y * 0.8 + 4);
    endShape(CLOSE);
    // Face latérale
    contour(3);
    fill("#6f5d4e");
    beginShape();
    for (const p of this.contour) vertex(p.x, p.y);
    endShape(CLOSE);
    noStroke();
    fill("#6f5d4e");
    for (let k = 2; k < h; k += 3) {
      beginShape();
      for (const p of this.contour) vertex(p.x, p.y - k);
      endShape(CLOSE);
    }
    // Face du dessus
    contour(3);
    fill("#a99382");
    beginShape();
    for (const p of this.contour) vertex(p.x * 0.92, p.y * 0.92 - h);
    endShape(CLOSE);
    noStroke();
    fill("#cdb9a6");
    ellipse(-this.r * 0.25, -h - this.r * 0.25, this.r * 0.8, this.r * 0.5);
    stroke("#6e5a49");
    strokeWeight(2);
    line(this.r * 0.1, -h + this.r * 0.05, this.r * 0.45, -h + this.r * 0.35);
    pop();

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 255, 255, 90);
      circle(this.pos.x, this.pos.y, this.avoidRadius * 2);
      pop();
    }
  }
}
