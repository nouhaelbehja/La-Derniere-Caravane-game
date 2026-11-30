// Bird : oiseau de la volée qui trahit l'oasis cachée.
// Comportements : flock du prof (exemple 7) + seek faible vers l'oasis
// + flee du guide (exercice « la souris repousse les boids », transparent 41).
class Bird extends Vehicle {
  constructor(x, y) {
    // maxSpeed 4, maxForce 0.2 : valeurs de l'exemple 7-Boids du prof
    super(x, y, 4, 0.2);
    this.vel = p5.Vector.random2D().mult(3);
    this.r = 6;
    this.pathMaxLength = 0;
    // Poids du flock (repères du prof, exemple 7) : align 1.5, cohesion 1,
    // boundaries 10 (déjà dans Vehicle). Séparation 2 comme 7-Boids/boids.js (décision D4).
    this.separationWeight = 2;
  }

  applyBehaviors(oiseaux, cible, guide, s) {
    this.perceptionRadius = s.perceptionOiseaux;

    // flock() du prof calcule align, cohesion, separation et boundaries,
    // les pondère et appelle lui-même applyForce (son équivalent d'applyBehaviors)
    this.flock(oiseaux);

    // flee du guide dans un rayon de 80 px, poids 3 : la volée s'écarte
    // vivement quand le guide passe dessous. PRIORITAIRE sur le seek de
    // l'oasis (même principe que la fuite des cafards du prof, 3-Arrival) :
    // sinon le seek ramenait les oiseaux vers l'oasis... où se tient le guide.
    const fuite = this.flee(guide.pos, 80);
    if (fuite.magSq() > 0) {
      fuite.mult(3);
      this.applyForce(fuite);
      return;
    }

    // seek vers l'oasis cachée avec un poids « élastique » :
    //  - 0.3 (faible) au-dessus de l'oasis : la volée y tourne librement ;
    //  - jusqu'à 1.5 à 300 px et plus : elle revient vers l'oasis.
    // Avec un poids fixe de 0.3, l'alignement du flock l'emportait et la volée
    // dérivait loin de l'oasis (trace : traces/tache-06/ratés/).
    if (cible) {
      const dx = cible.x - this.pos.x;
      const dy = cible.y - this.pos.y;
      const poids = map(Math.sqrt(dx * dx + dy * dy), 0, 300, 0.3, 1.5, true);
      const f = this.seek(cible);
      f.mult(poids);
      this.applyForce(f);
      if (Vehicle.debug) this.drawVector(this.pos, p5.Vector.mult(f, 60), "purple");
    }
  }

  show(nuit = false) {
    push();
    // Ombre au sol, loin sous l'oiseau : il vole
    noStroke();
    fill(60, 35, 15, nuit ? 0 : 40);
    ellipse(this.pos.x + 10, this.pos.y + 18, 9, 5);
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    // Silhouette contourée : corps et deux ailes ; pâle la nuit (sous la lune)
    // pour que le joueur puisse toujours les lire
    stroke(nuit ? "#e8e8f5" : CONTOUR);
    strokeWeight(1.5);
    fill(nuit ? "#b8b8d0" : "#5a4a42");
    triangle(-2, 0, -8, -8, -5, 0);
    triangle(-2, 0, -8, 8, -5, 0);
    ellipse(0, 0, 8, 4);
    pop();
    if (Vehicle.debug) {
      push();
      noFill();
      stroke(80, 60, 160, 50);
      circle(this.pos.x, this.pos.y, this.perceptionRadius * 2);
      pop();
    }
  }
}
