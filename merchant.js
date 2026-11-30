// Merchant : marchand qui suit l'ancienne piste et montre la route au joueur.
// Comportements : follow(piste) + separate + avoid (exemple 5-3 du prof).
class Merchant extends Vehicle {
  constructor(x, y) {
    // maxSpeed 2 : il marche à pied avec son âne, plus lent que la caravane
    super(x, y, 2, 0.15);
    this.r = 9;
    this.pathMaxLength = 0;
    this.aDonne = false; // il partage son eau une seule fois avec le guide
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
    ombrePortee(34, 16);
    rotate(this.cap);
    // Âne gris avec ses sacoches, derrière le marchand
    contour(2);
    fill("#9a948d");
    ellipse(-15, 0, 20, 10);
    fill("#c0392b");
    rect(-19, -7, 7, 4, 1);
    rect(-19, 3, 7, 4, 1);
    // Marchand : robe blanche, turban orange
    fill("#f4efe2");
    ellipse(0, 0, 16, 14);
    fill("#e8902a");
    circle(2, 0, 8);
    pop();
    // Bulle jaune « ! » : il a de l'eau à partager
    if (!this.aDonne) bulle(this.pos.x, this.pos.y - 18, "!", "#ffd23f");
  }
}
