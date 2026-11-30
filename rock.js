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
    push();
    translate(this.pos.x, this.pos.y);
    // Ombre portée décalée (lumière en haut à gauche)
    noStroke();
    fill(60, 35, 15, 60);
    beginShape();
    for (const p of this.contour) vertex(p.x + 6, p.y + 7);
    endShape(CLOSE);
    // Bloc de pierre
    contour(3);
    fill("#9b8573");
    beginShape();
    for (const p of this.contour) vertex(p.x, p.y);
    endShape(CLOSE);
    // Face éclairée et fissure
    noStroke();
    fill("#c2ad98");
    ellipse(-this.r * 0.25, -this.r * 0.28, this.r * 0.9, this.r * 0.6);
    stroke("#6e5a49");
    strokeWeight(2);
    line(this.r * 0.1, this.r * 0.05, this.r * 0.45, this.r * 0.35);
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
