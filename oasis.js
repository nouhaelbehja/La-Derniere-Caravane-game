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
    // Herbe autour de l'eau, berge plus sombre (épaisseur)
    contour(3);
    fill("#5a9a3c");
    ellipse(0, 4, this.r * 2.5, this.r * 2);
    fill("#7cbf4f");
    ellipse(0, 0, this.r * 2.5, this.r * 2);
    // Eau creusée : bord sombre en haut, reflets qui ondulent
    fill(this.utilisee ? "#7fb3c9" : "#2f8fcf");
    ellipse(0, 0, this.r * 1.6, this.r * 1.15);
    noStroke();
    fill(this.utilisee ? "#9cc9dc" : "#4fb3f0");
    ellipse(0, 3, this.r * 1.5, this.r * 0.95);
    noFill();
    stroke(255, 255, 255, 170);
    strokeWeight(2);
    const o = Math.sin(frameCount * 0.05) * 3;
    arc(-this.r * 0.2 + o, -this.r * 0.05, this.r * 0.6, 8, PI + 0.4, TWO_PI - 0.4);
    arc(this.r * 0.25 - o, this.r * 0.25, this.r * 0.5, 8, PI + 0.4, TWO_PI - 0.4);
    // Palmiers en vue 3/4 : ombre de la couronne au sol, tronc qui monte,
    // couronne de palmes en haut, qui se balance un peu au vent
    const hauteur = 34;
    for (const [px, py] of [[-this.r * 0.95, -this.r * 0.55], [this.r * 0.85, -this.r * 0.65], [this.r * 0.25, this.r * 0.8]]) {
      noStroke();
      fill(60, 35, 15, 55);
      ellipse(px + 16, py + 4, 34, 16);
      const vent = Math.sin(frameCount * 0.03 + px) * 2;
      traitContoure(px, py, px + 3 + vent, py - hauteur, 4, "#8b5a2b");
      contour(2);
      fill("#2f8f3a");
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TWO_PI;
        push();
        translate(px + 3 + vent + Math.cos(a) * 9, py - hauteur + Math.sin(a) * 6);
        rotate(a);
        ellipse(0, 0, 22, 8);
        pop();
      }
      fill("#5c3b1c");
      circle(px + 3 + vent, py - hauteur, 7);
    }
    pop();
  }
}
