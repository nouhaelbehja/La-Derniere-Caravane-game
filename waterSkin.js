// WaterSkin : outre d'eau abandonnée dans le sable (décision D5).
// Immobile, mais c'est un Vehicle (règle d'architecture).
// Le troupeau N la ramasse sur une zone plus large que la file ou le V.
class WaterSkin extends Vehicle {
  static GAIN = 12; // points d'eau rendus

  constructor(x, y) {
    super(x, y, 0, 0);
    this.r = 8;
    this.pathMaxLength = 0;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    ombrePortee(18, 8, 4, 2);
    translate(0, -4);
    // Outre en cuir contourée, côté ombré
    contour(2);
    fill("#a0662d");
    ellipse(0, 0, 18, 12);
    noStroke();
    fill("#7a4a1e");
    arc(0, 0, 15, 9, 0.2, PI - 0.2, OPEN);
    contour(2);
    fill("#7a4a1e");
    rect(7, -3, 6, 6, 2); // goulot
    // Goutte bleue qui flotte au-dessus pour signaler l'eau
    const b = Math.sin(frameCount * 0.08) * 2;
    fill("#4fb3f0");
    contour(1.5);
    beginShape();
    vertex(0, -22 + b);
    bezierVertex(5, -16 + b, 5, -12 + b, 0, -12 + b);
    bezierVertex(-5, -12 + b, -5, -16 + b, 0, -22 + b);
    endShape(CLOSE);
    pop();
  }
}
