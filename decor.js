// Decor : le sol de l'étape (dunes, rides de sable, cailloux, buissons secs,
// cactus, ossements, fissures). Tout est immobile et ne bougera jamais : ce n'est
// donc pas un Vehicle. Il est dessiné UNE SEULE FOIS dans une image hors écran
// (createGraphics), puis recopié à chaque frame : aucun calcul dans draw()
// (P5JS_BEST_PRACTICES 2.5, « Frontloading »).
class Decor {
  // Couleurs du sable par étape : [base, clair, sombre]
  static PALETTES = {
    0: ["#e8c07d", "#f3d79e", "#d4a45f"],
    1: ["#e8c07d", "#f3d79e", "#d4a45f"],
    2: ["#d9925a", "#e8ad74", "#b86e3c"], // canyon rouge du crépuscule
    3: ["#e2c48f", "#efd6a8", "#c9a66b"],
  };

  constructor(numero, w, h) {
    const [base, clair, sombre] = Decor.PALETTES[numero];
    const g = createGraphics(w, h);
    this.g = g;
    g.background(base);
    g.noStroke();

    // Grandes taches de dunes, claires et sombres, très transparentes
    for (let i = 0; i < 26; i++) {
      const c = g.color(random() < 0.5 ? clair : sombre);
      c.setAlpha(70);
      g.fill(c);
      g.ellipse(random(w), random(h), random(180, 420), random(90, 200));
    }

    // Rides de sable laissées par le vent : petits arcs parallèles
    g.noFill();
    const ride = g.color(sombre);
    ride.setAlpha(120);
    g.stroke(ride);
    g.strokeWeight(2);
    for (let i = 0; i < 70; i++) {
      const x = random(w);
      const y = random(h);
      const l = random(30, 70);
      for (let k = 0; k < 3; k++) g.arc(x, y + k * 7, l, 14, PI + 0.3, TWO_PI - 0.3);
    }

    // Cailloux avec contour
    g.stroke(CONTOUR);
    g.strokeWeight(1.5);
    for (let i = 0; i < 90; i++) {
      g.fill(random() < 0.5 ? "#a08a74" : "#8c7660");
      g.ellipse(random(w), random(h), random(4, 9), random(3, 7));
    }

    // Buissons secs : grappes de petits ronds vert-olive contourés
    for (let i = 0; i < 14; i++) this.buisson(g, random(w), random(h));

    if (numero === 1 || numero === 3 || numero === 0) {
      for (let i = 0; i < 6; i++) this.cactus(g, random(w * 0.25, w), random(h));
    }
    if (numero === 2) {
      for (let i = 0; i < 5; i++) this.ossements(g, random(w * 0.2, w), random(h));
      for (let i = 0; i < 9; i++) this.fissure(g, random(w), random(h));
    }

    // Lumière (soleil en haut à gauche) et vignette sombre sur les bords :
    // donne de la profondeur à la vue 3/4. Calculé une seule fois.
    const ctx = g.drawingContext;
    const lumiere = ctx.createLinearGradient(0, 0, w, h);
    lumiere.addColorStop(0, "rgba(255, 245, 210, 0.18)");
    lumiere.addColorStop(1, "rgba(90, 50, 20, 0.12)");
    ctx.fillStyle = lumiere;
    ctx.fillRect(0, 0, w, h);
    const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vignette.addColorStop(0, "rgba(40, 20, 5, 0)");
    vignette.addColorStop(1, "rgba(40, 20, 5, 0.38)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }

  buisson(g, x, y) {
    g.stroke(CONTOUR);
    g.strokeWeight(2);
    g.fill("#8a8f3c");
    for (let k = 0; k < 5; k++) g.circle(x + random(-9, 9), y + random(-7, 7), random(9, 15));
    g.noStroke();
    g.fill("#a7ad55");
    g.circle(x - 2, y - 3, 6);
  }

  cactus(g, x, y) {
    // Vue 3/4 : ombre allongée au sol, tronc vertical et deux bras levés
    g.noStroke();
    g.fill(60, 35, 15, 60);
    g.ellipse(x + 16, y + 2, 40, 12);
    g.stroke(CONTOUR);
    g.strokeWeight(2.5);
    g.fill("#4f9a4a");
    g.rect(x - 7, y - 40, 14, 42, 7); // tronc
    g.rect(x - 19, y - 28, 8, 16, 4); // bras gauche
    g.rect(x - 15, y - 18, 10, 6, 3);
    g.rect(x + 11, y - 34, 8, 18, 4); // bras droit
    g.rect(x + 5, y - 22, 10, 6, 3);
    g.noStroke();
    g.fill("#6fbf5f");
    g.rect(x - 4, y - 36, 4, 32, 2); // reflet
  }

  ossements(g, x, y) {
    g.stroke(CONTOUR);
    g.strokeWeight(2);
    g.fill("#f1ead8");
    g.ellipse(x, y, 18, 12); // crâne
    g.rect(x + 8, y - 2, 20, 4, 2); // os
    g.circle(x + 28, y - 3, 6);
    g.circle(x + 28, y + 3, 6);
  }

  fissure(g, x, y) {
    g.stroke("#7a4524");
    g.strokeWeight(2);
    g.noFill();
    let px = x;
    let py = y;
    for (let k = 0; k < 5; k++) {
      const nx = px + random(8, 20);
      const ny = py + random(-10, 10);
      g.line(px, py, nx, ny);
      px = nx;
      py = ny;
    }
  }

  show() {
    image(this.g, 0, 0, width, height);
  }

  // Libère l'image hors écran quand on change d'étape
  liberer() {
    this.g.remove();
  }
}
