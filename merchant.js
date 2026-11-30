// Merchant : marchand qui suit l'ancienne piste et montre la route au joueur.
// Comportements : follow(piste) + separate + avoid (exemple 5-3 du prof).
class Merchant extends Vehicle {
  constructor(x, y) {
    // maxSpeed 2 : il marche à pied avec son âne, plus lent que la caravane
    super(x, y, 2, 0.15);
    this.r = 9;
    this.pathMaxLength = 0;
  }

  applyBehaviors(piste, marchands, rochers) {
    // follow poids 2 et separate poids 1.2 : poids du prof (5-3, followPathWeight
    // et separateWeight) pour des véhicules qui suivent un chemin ensemble
    const f = this.follow(piste);
    f.mult(2);
    const sep = this.separate(marchands, 30);
    sep.mult(1.2);
    // avoid poids 3 (repère du prof) : la piste frôle parfois un rocher
    const av = this.avoid(rochers);
    av.mult(3);
    this.applyForce(f);
    this.applyForce(sep);
    this.applyForce(av);

    // Arrivé au bout de la piste, il repart du début (téléportation)
    const fin = piste.points[piste.points.length - 1];
    const dx = fin.x - this.pos.x;
    const dy = fin.y - this.pos.y;
    if (dx * dx + dy * dy < 30 * 30) {
      this.pos.set(piste.points[0].x, piste.points[0].y);
      this.vel.set(0, 0);
    }
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.cap);
    noStroke();
    // Âne gris qui marche derrière
    fill(130, 125, 120);
    ellipse(-14, 0, 16, 8);
    // Marchand : robe blanche, turban orange
    fill(240, 235, 220);
    ellipse(0, 0, 14, 12);
    fill(230, 140, 40);
    circle(1, 0, 7);
    pop();
  }
}
