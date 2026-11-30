// FloatingText : petit texte animé (« +12 eau », « Égaré ! »...) qui monte et
// s'efface. Il bouge, donc c'est un Vehicle (ARCHITECTURE.md cite le
// « score animé » comme exemple de sous-classe de Vehicle).
// Comportement : arrive sur un point situé 50 px au-dessus de son départ.
class FloatingText extends Vehicle {
  constructor(x, y, texte, couleur = "#ffffff") {
    super(x, y, 3, 0.25);
    this.vel.set(0, -2); // petit élan vers le haut
    this.cible = createVector(x, y - 50);
    this.rayonZoneDeFreinage = 40;
    this.pathMaxLength = 0;
    this.texte = texte;
    this.couleur = couleur;
    this.vie = 1; // 1 -> 0 en un peu plus d'une seconde
  }

  applyBehaviors() {
    // arrive poids 1 : il ralentit en douceur en arrivant en haut
    this.applyForce(this.arrive(this.cible));
    this.vie -= 1 / 75;
  }

  get fini() {
    return this.vie <= 0;
  }

  show() {
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(16);
    const a = 255 * constrain(this.vie * 1.5, 0, 1);
    stroke(59, 36, 20, a);
    strokeWeight(4);
    const c = color(this.couleur);
    c.setAlpha(a);
    fill(c);
    text(this.texte, this.pos.x, this.pos.y);
    pop();
  }
}
