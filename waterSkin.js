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
    noStroke();
    fill(120, 80, 40);
    ellipse(0, 0, 16, 11);
    fill(80, 50, 25);
    rect(6, -2, 5, 4, 1); // goulot
    // Reflet bleu pour signaler l'eau
    fill(90, 160, 220);
    circle(-2, -1, 4);
    pop();
  }
}
