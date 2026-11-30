// Trail : l'ancienne piste caravanière. Chemin OUVERT (closed = false) suivi
// par les marchands avec follow() (exemple 5-3 du prof).
// Ce n'est pas un Vehicle : comme Path chez le prof, le tracé est fixe et ne bouge jamais.
class Trail {
  constructor(points, radius = 25) {
    this.points = points; // p5.Vector
    this.radius = radius; // demi-largeur de la piste
    this.closed = false; // lu par Vehicle.follow() (MODIF chemin ouvert)
  }

  // Vrai si la position est sur la piste (distance à un segment < radius).
  // Même projection scalaire que le cours (findProjection), sur chaque segment.
  contient(pos) {
    const r2 = this.radius * this.radius;
    for (let i = 0; i < this.points.length - 1; i++) {
      const a = this.points[i];
      const b = this.points[i + 1];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const l2 = abx * abx + aby * aby;
      // t = position du projeté sur le segment, bornée entre 0 et 1
      let t = ((pos.x - a.x) * abx + (pos.y - a.y) * aby) / l2;
      t = Math.max(0, Math.min(1, t));
      const dx = pos.x - (a.x + t * abx);
      const dy = pos.y - (a.y + t * aby);
      if (dx * dx + dy * dy < r2) return true;
    }
    return false;
  }

  show() {
    push();
    noFill();
    strokeJoin(ROUND);
    // Bords sombres, puis sable tassé, plus clair que le désert
    stroke(120, 80, 45, 120);
    strokeWeight(this.radius * 2 + 6);
    beginShape();
    for (const p of this.points) vertex(p.x, p.y);
    endShape();
    stroke(238, 205, 150);
    strokeWeight(this.radius * 2);
    beginShape();
    for (const p of this.points) vertex(p.x, p.y);
    endShape();
    // Traces de pas au centre (pointillés)
    stroke(150, 115, 70, 160);
    strokeWeight(2);
    drawingContext.setLineDash([4, 10]);
    beginShape();
    for (const p of this.points) vertex(p.x, p.y);
    endShape();
    drawingContext.setLineDash([]);
    pop();
  }
}
