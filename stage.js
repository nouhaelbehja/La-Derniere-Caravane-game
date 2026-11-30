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
    this.oasis = []; // oasis cachées (la volée d'oiseaux tourne au-dessus)
    this.outres = []; // outres d'eau à ramasser
    this.nbChacals = { 0: 0, 1: 0, 2: 3, 3: 4 }[numero];
    this.piste = null; // ancienne piste (suivie par les marchands)
    this.tempete = null; // tempête de sable (étape 3)
    // Ambiance : jour, crépuscule, nuit
    this.ambiance = { 0: "jour", 1: "jour", 2: "crépuscule", 3: "nuit" }[numero];
    this.marchands = [];
    this.gerboises = [];

    const w = width;
    const h = height;
    // Sol dessiné une seule fois (image hors écran)
    this.decor = new Decor(numero, w, h);
    if (numero === 1) {
      this.ajouterRochers([
        [0.42, 0.22, 30], [0.5, 0.78, 34], [0.66, 0.3, 26], [0.78, 0.68, 32], [0.9, 0.2, 24],
      ], w, h);
      this.oasis.push(new Oasis(0.62 * w, 0.84 * h));
      this.ajouterOutres([[0.3, 0.3], [0.32, 0.7], [0.55, 0.5], [0.7, 0.55], [0.85, 0.42]], w, h);
      this.creerPiste([[0, 0.5], [0.2, 0.56], [0.4, 0.43], [0.6, 0.5], [0.8, 0.38], [1, 0.45]], w, h);
    } else if (numero === 2) {
      this.construireGorge(0.45 * w, 0.65 * w, h / 2, w, h);
      this.ajouterRochers([[0.25, 0.25, 28], [0.25, 0.78, 26], [0.82, 0.3, 30], [0.85, 0.75, 26]], w, h);
      this.oasis.push(new Oasis(0.9 * w, 0.14 * h));
      this.ajouterOutres([[0.3, 0.5], [0.38, 0.2], [0.38, 0.82], [0.75, 0.5], [0.72, 0.85]], w, h);
      // La piste passe par la gorge : c'est le seul passage
      this.creerPiste([[0, 0.5], [0.3, 0.5], [0.45, 0.5], [0.65, 0.5], [0.8, 0.56], [1, 0.5]], w, h);
    } else if (numero === 3) {
      this.ajouterRochers([
        [0.35, 0.3, 28], [0.4, 0.72, 32], [0.58, 0.45, 26], [0.7, 0.18, 30], [0.72, 0.8, 28],
      ], w, h);
      this.oasis.push(new Oasis(0.5 * w, 0.12 * h));
      // Oasis d'arrivée, toujours visible, au bout du voyage
      this.oasisFinale = new Oasis(0.93 * w, 0.5 * h, true);
      this.ajouterOutres([[0.25, 0.5], [0.48, 0.55], [0.62, 0.7], [0.8, 0.35]], w, h);
      // La piste s'efface dans les dunes à mi-chemin : la fin du voyage se fait sans elle
      this.creerPiste([[0, 0.5], [0.2, 0.62], [0.5, 0.58]], w, h);
      this.tempete = new Storm(0.62 * w, 0.32 * h);
    }
  }

  // Piste + 2 marchands qui la suivent + 5 gerboises dans le sable
  creerPiste(liste, w, h) {
    this.piste = new Trail(liste.map(([fx, fy]) => createVector(fx * w, fy * h)));
    const p = this.piste.points;
    // Les marchands partent du milieu de la piste : le joueur doit aller à leur
    // rencontre (au départ, l'un d'eux passait sur le guide et donnait son eau
    // tout seul ; trace : traces/tache-14/ratés/)
    this.marchands.push(new Merchant(p[1].x, p[1].y));
    this.marchands.push(new Merchant(p[2].x, p[2].y));
    for (let i = 0; i < 5; i++) this.gerboises.push(new Jerboa(random(0.2, 0.95) * w, random(0.1, 0.9) * h));
  }

  ajouterOutres(liste, w, h) {
    for (const [fx, fy] of liste) this.outres.push(new WaterSkin(fx * w, fy * h));
  }

  // Première oasis cachée pas encore découverte : la cible des oiseaux
  oasisCachee() {
    for (const o of this.oasis) if (!o.decouverte) return o;
    return null;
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

  // Libère l'image du sol quand on quitte l'étape
  liberer() {
    this.decor.liberer();
  }

  show(guide) {
    this.decor.show();
    if (this.piste) this.piste.show();
    for (const o of this.oasis) o.show(guide);
    if (this.oasisFinale) this.oasisFinale.show(guide);
    // Rochers et outres ont une hauteur : ils sont dessinés par Game, triés
    // par profondeur avec les personnages (vue 3/4)
  }
}
