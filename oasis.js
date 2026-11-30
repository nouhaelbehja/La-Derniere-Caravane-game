// Oasis : point d'eau caché. Immobile, mais c'est un Vehicle (règle d'architecture).
// Invisible tant que le guide n'est pas proche : le joueur la trouve en
// observant la volée d'oiseaux qui tourne au-dessus.
class Oasis extends Vehicle {
  constructor(x, y, finale = false) {
    super(x, y, 0, 0);
    this.r = finale ? 70 : 45;
    this.pathMaxLength = 0;
    this.finale = finale; // oasis d'arrivée (étape 3), toujours visible
    this.decouverte = finale;
    this.utilisee = false; // une oasis intermédiaire ne remplit l'eau qu'une fois
  }

  // Visible si découverte, si le guide est à moins de 170 px, ou en debug
  estVisible(guide) {
    if (this.decouverte) return true;
    const dx = guide.pos.x - this.pos.x;
    const dy = guide.pos.y - this.pos.y;
    return dx * dx + dy * dy < 170 * 170;
  }

  show(guide) {
    if (!this.estVisible(guide)) {
      if (Vehicle.debug) {
        // Position de l'oasis cachée (debug seulement)
        push();
        noFill();
        stroke(37, 99, 235, 160);
        drawingContext.setLineDash([6, 6]);
        circle(this.pos.x, this.pos.y, this.r * 2);
        drawingContext.setLineDash([]);
        pop();
      }
      return;
    }
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    // Herbe autour de l'eau
    fill(132, 158, 82);
    ellipse(0, 0, this.r * 2.4, this.r * 1.9);
    // Eau (plus pâle une fois utilisée)
    fill(this.utilisee ? color(120, 170, 190) : color(56, 140, 200));
    ellipse(0, 0, this.r * 1.6, this.r * 1.1);
    // Trois palmiers vus de dessus
    for (const [px, py] of [[-this.r * 0.9, -this.r * 0.5], [this.r * 0.8, -this.r * 0.6], [this.r * 0.2, this.r * 0.75]]) {
      fill(46, 110, 50);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TWO_PI;
        ellipse(px + Math.cos(a) * 7, py + Math.sin(a) * 7, 14, 6);
      }
      fill(110, 80, 40);
      circle(px, py, 6);
    }
    pop();
  }
}
