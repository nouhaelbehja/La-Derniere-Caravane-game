// Stage : contenu d'une étape (un écran, décision D7). Construit les rochers
// et les autres éléments du décor à des positions relatives à la taille du
// canvas, pour que le jeu marche sur tous les écrans.
//   0 : bac à sable (vide, touche B)
//   1 : apprendre les formations
//   2 : gorges et chacals
//   3 : nuit et tempête
class Stage {
  static TITRES = {
    0: "Bac à sable",
    1: "Étape 1 : apprendre les formations",
    2: "Étape 2 : gorges et chacals",
    3: "Étape 3 : nuit et tempête",
  };

  constructor(numero) {
    this.numero = numero;
    this.titre = Stage.TITRES[numero];
    this.rochers = [];

    const w = width;
    const h = height;
    if (numero === 1) {
      this.ajouterRochers([
        [0.42, 0.22, 30], [0.5, 0.78, 34], [0.66, 0.3, 26], [0.78, 0.68, 32], [0.9, 0.2, 24],
      ], w, h);
    } else if (numero === 2) {
      this.construireGorge(0.45 * w, 0.65 * w, h / 2, w, h);
      this.ajouterRochers([[0.25, 0.25, 28], [0.25, 0.78, 26], [0.82, 0.3, 30], [0.85, 0.75, 26]], w, h);
    } else if (numero === 3) {
      this.ajouterRochers([
        [0.35, 0.3, 28], [0.4, 0.72, 32], [0.58, 0.45, 26], [0.7, 0.18, 30], [0.72, 0.8, 28],
      ], w, h);
    }
  }

  ajouterRochers(liste, w, h) {
    for (const [fx, fy, r] of liste) this.rochers.push(new Rock(fx * w, fy * h, r));
  }

  // Gorge : un mur vertical de rochers du haut au bas de l'écran, percé d'un
  // couloir horizontal étroit bordé de deux rangées de rochers.
  //   x0..x1 : début et fin du couloir ; yc : centre du couloir
  construireGorge(x0, x1, yc, w, h) {
    const r = 20;
    const pas = 34; // < 2r : rochers jointifs, pas de trou dans le mur
    const demiLargeur = 50; // centre du couloir -> centre d'une rangée
    // Mur d'entrée, en haut puis en bas du couloir
    for (let y = r; y < yc - demiLargeur; y += pas) this.rochers.push(new Rock(x0, y, r));
    for (let y = h - r; y > yc + demiLargeur; y -= pas) this.rochers.push(new Rock(x0, y, r));
    // Les deux bords du couloir
    for (let x = x0; x <= x1; x += pas) {
      this.rochers.push(new Rock(x, yc - demiLargeur, r));
      this.rochers.push(new Rock(x, yc + demiLargeur, r));
    }
  }

  show() {
    for (const r of this.rochers) r.show();
  }
}
