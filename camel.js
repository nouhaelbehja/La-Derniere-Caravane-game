// Camel : un dromadaire de la caravane.
// Il n'a pas de comportement de base à lui : il COMBINE ceux de Vehicle
// selon la formation choisie par le joueur (cibles et poids fournis par Formation).
class Camel extends Vehicle {
  // Poids arrive × RAPPEL quand le dromadaire est à plus de 100 px de sa place (N).
  // Choix de l'étudiant (2026-12-01) : caravane collée au guide (×3) plutôt que
  // le risque « le troupeau passe mal les gorges ». Mesures (frames de passage
  // de la gorge N / L ; écart max au guide en virage) :
  //   ×1 : 852 / 283 ; 288 px   ×2 : 526 / 284 ; 286 px   ×3 : 295 / 281 ; 214 px
  static RAPPEL = 3;

  constructor(x, y, faible = false) {
    // maxSpeed 5 (> 4 du guide) : un dromadaire distancé peut rattraper le guide.
    // maxForce 0.3 : il tourne un peu plus vite que le guide (0.25).
    // Un dromadaire FAIBLE est plus lent (4.2) : cible préférée des chacals.
    super(x, y, faible ? 4.2 : 5, 0.3);
    this.vel.set(0, 0);
    this.faible = faible;
    this.vitesseNormale = this.maxSpeed;
    this.egare = false; // paniqué, hors de la caravane (décision D6)
    // Couleur de la selle (pure décoration), tirée une seule fois
    this.couleurSelle = random(["#c0392b", "#2e86c1", "#27ae60", "#8e44ad", "#e67e22"]);
    this.r = faible ? 8 : 10;
    this.pathMaxLength = 0; // pas de traînée : 30 dromadaires = 30 copies de vecteur en moins par frame
    this.etat = "arrive+separate";
    // Nombre de frames consécutives passées dans le cercle devant le guide
    this.framesDansCercle = 0;
    // Chocs avec les rochers (risque visible des formations)
    this.enContact = false;
    this.chocs = 0;
    // Carré de la distance à sa cible de formation (pour repérer les distancés)
    this.ecart2 = 0;
  }

  // Vitesse max d'un dromadaire de la caravane : LA MÊME que celle du guide
  // (retour de l'étudiant : avant, 5 contre 4, les dromadaires partaient devant
  // ou s'étiraient). Seul un dromadaire en retard (à plus de 60 px de sa cible
  // de formation) accélère à × 1.3 pour revenir ; un faible reste un peu plus lent (× 0.95).
  // C'est seulement la valeur de maxSpeed : les comportements ne changent pas.
  vitesseCaravane(game) {
    const enRetard = this.ecart2 > 60 * 60;
    return game.guide.maxSpeed * (this.faible ? 0.95 : 1) * (enRetard ? 1.3 : 1);
  }

  // Mémorise le carré de la distance à la cible de formation
  memoriserEcart(cible) {
    const dx = cible.x - this.pos.x;
    const dy = cible.y - this.pos.y;
    this.ecart2 = dx * dx + dy * dy;
  }

  // index : rang du dromadaire parmi les suiveurs ; game : accès au guide,
  // aux autres dromadaires, à la formation, aux rochers et aux réglages
  applyBehaviors(index, game) {
    const s = game.s;
    const guide = game.guide;
    const formation = game.formation;
    const troupeau = game.suiveurs;

    if (this.placeArrivee) {
      // Victoire : arrive poids 1 sur sa place autour de l'oasis finale
      this.applyForce(this.arrive(this.placeArrivee));
      this.etat = "arrive à l'oasis";
      return;
    }

    if (this.egare) {
      // Dromadaire égaré (paniqué) : wander + avoid + boundaries.
      // maxSpeed 3 (< 3.5 des chacals) : il erre lentement, une proie facile.
      this.maxSpeed = 3;
      this.applyForce(this.wander()); // wander poids 1 : il erre au hasard
      const fA = this.avoid(game.stage.rochers);
      fA.mult(s.poidsAvoid);
      const fB = this.boundaries(0, 0, width, height, 30);
      fB.mult(3); // boundaries poids 3 (repère du prof) : il reste dans l'écran
      this.applyForce(fA);
      this.applyForce(fB);
      this.etat = "égaré : wander";
      return;
    }
    this.maxSpeed = this.vitesseCaravane(game);
    this.maxForce = 0.3;

    // avoid, dans toutes les formations (poids du slider, 3 par défaut, repère
    // du prof) : ne pas rentrer dans un rocher passe avant la formation.
    const fAvoid = this.avoid(game.stage.rochers);
    // Un rocher le gêne-t-il en ce moment ? (sert au choix du poids de rappel en N)
    this.gene = fAvoid.magSq() > 0;
    fAvoid.mult(s.poidsAvoid);
    this.applyForce(fAvoid);

    if (formation.mode === "L") {
      this.framesDansCercle = 0;
      // File à la queue leu leu (transparent 23, Snake du prof) :
      // arrive sur celui de devant, en s'arrêtant à distFile de lui.
      // Le premier de la file suit directement le guide.
      const devant = index === 0 ? guide.pos : troupeau[index - 1].pos;
      this.memoriserEcart(devant);
      // Réglage de la file, sans changer l'algorithme arrive(précédent, d) :
      // comme les anneaux du Snake du prof (maxForce 2, maxSpeed 10, plus
      // réactifs que la tête), chaque dromadaire de la file est plus vif
      // (vitesse × 1.2, force 0.6) et freine sur une courte distance (3 × d).
      // Avec le freinage de 100 px, un dromadaire à 40 px de celui de devant
      // n'allait qu'à 1/4 de sa vitesse : le retard s'additionnait le long de la
      // file (retour de l'étudiant à l'étape 2).
      this.maxSpeed = this.vitesseCaravane(game) * 1.1;
      this.maxForce = 0.6;
      this.rayonZoneDeFreinage = s.distFile * 3;
      const f = this.arrive(devant, s.distFile);
      f.mult(Formation.POIDS.L.arrive);
      this.applyForce(f);
      this.etat = "arrive précédent";
      return;
    }

    if (formation.mode === "V") {
      this.framesDansCercle = 0;
      // V : arrive sur sa place, décalée et tournée avec le guide
      this.memoriserEcart(formation.places[index]);
      const f = this.arrive(formation.places[index]);
      f.mult(Formation.POIDS.V.arrive);
      const sep = this.separate(game.voisins, s.distSeparation);
      sep.mult(Formation.POIDS.V.separate);
      this.applyForce(f);
      this.applyForce(sep);
      this.etat = "arrive place V+separate";
      return;
    }

    // --- N : suivi de leader non naïf (transparents 50, 61, 62 ; CockroachSoldier, 3-Arrival) ---

    // Règle « ne pas se mettre devant le leader » : si je suis dans le cercle
    // devant le guide, je fuis le centre de ce cercle. Comme chez le prof, cette
    // fuite est PRIORITAIRE sur arrive et separate (décision D2).
    this.memoriserEcart(formation.pointDerriere);
    const c = formation.centreDevant;
    const dx = this.pos.x - c.x;
    const dy = this.pos.y - c.y;
    if (dx * dx + dy * dy < s.rayonDevant * s.rayonDevant) {
      this.framesDansCercle++;
      const fuite = this.flee(c);
      // Poids « evade du guide » (1.5 par défaut ; 1.6 chez le prof) :
      // il faut dégager vite le passage du guide
      fuite.mult(s.poidsEvade);
      this.applyForce(fuite);
      this.etat = "flee devant";
      return;
    }
    this.framesDansCercle = 0;

    // Règle « rester avec le leader » : arrive sur le point derrière le guide.
    // Poids 0.25 (repère du prof pour arrive, exemple 6) : un suivi souple,
    // qui laisse la séparation organiser le troupeau.
    const fArrive = this.arrive(formation.pointDerriere);
    // Rappel (« laisse ») : un dromadaire à plus de 100 px du point derrière le
    // guide reçoit un poids arrive × 4 jusqu'à ce qu'il revienne. Sinon, avec 0.25,
    // le troupeau lancé continuait tout droit quand le guide tournait et finissait
    // à 273 px de lui (trace : traces/tache-16/ratés/). C'est le choix du POIDS,
    // pas un nouvel algorithme : arrive reste celui du cours.
    // Pas de rappel quand un rocher le gêne : dans une gorge, le troupeau ne
    // force pas le passage et s'entasse contre le mur (risque voulu du N).
    // Mesures : rappel ×4 partout -> le N passait la gorge plus vite que la file
    // L (153 contre 283 frames), le risque du N disparaissait.
    const rappel = this.ecart2 > 100 * 100 && !this.gene ? Camel.RAPPEL : 1;
    fArrive.mult(s.poidsArrive * rappel);

    // Règle « garder ses distances » : separate entre dromadaires.
    // Poids 0.5 (repère du prof, exemple 6) : plus fort que arrive pour que
    // le troupeau s'étale en tache au lieu de s'empiler sur le point.
    // Le guide fait partie des voisins : sans lui, des dromadaires se collaient
    // sur ses flancs (trace : traces/tache-03/ratés/dromadaires-colles-au-guide.png).
    const fSeparate = this.separate(game.voisins, s.distSeparation);
    fSeparate.mult(s.poidsSeparate);

    this.applyForce(fArrive);
    this.applyForce(fSeparate);
    this.etat = "arrive+separate";
  }

  // Compte un choc à chaque NOUVEAU contact avec un rocher
  verifierChocs(rochers) {
    let touche = false;
    for (const r of rochers) {
      const dx = this.pos.x - r.pos.x;
      const dy = this.pos.y - r.pos.y;
      const lim = r.r + this.r * 0.8;
      if (dx * dx + dy * dy < lim * lim) {
        touche = true;
        break;
      }
    }
    if (touche && !this.enContact) this.chocs++;
    this.enContact = touche;
    return touche;
  }

  edges() {
    this.edgesBloquer();
  }

  show(s) {
    const corps = this.enContact ? "#c4472f" : this.faible ? "#e3c48f" : "#b9824a";
    const fonce = this.faible ? "#c7a571" : "#8f5f33";
    const h = this.faible ? 8 : 11; // hauteur du corps au-dessus du sol (vue 3/4)
    const marche = this.vel.magSq() > 0.05 ? frameCount * 0.35 + this.r : 0;
    push();
    translate(this.pos.x, this.pos.y);
    ombrePortee(this.r * 2.8, this.r * 1.3, 6, 2);
    // Quatre pattes fines
    pattes([[-7, -4], [-7, 4], [7, -4], [7, 4]], this.cap, h, fonce, 2.5, marche);
    translate(0, -h);
    rotate(this.cap);
    // Cou et tête (vers l'avant)
    traitContoure(8, 0, 17, 0, 4, corps);
    contour(2);
    fill(corps);
    ellipse(20, 0, 10, 7);
    noStroke();
    fill(CONTOUR);
    circle(18, -3, 3);
    circle(18, 3, 3);
    // Corps avec un côté ombré (volume)
    contour(2.5);
    fill(corps);
    ellipse(0, 0, this.r * 2.5, this.r * 1.45);
    noStroke();
    fill(fonce);
    arc(0, 0, this.r * 2.5 - 3, this.r * 1.45 - 3, 0.2, PI - 0.2, OPEN);
    if (!this.faible) {
      // Sacs de chargement de chaque côté + selle colorée sur la bosse
      contour(2);
      fill("#8b5a2b");
      rect(-7, -this.r * 0.95, 9, 6, 2);
      rect(-7, this.r * 0.95 - 6, 9, 6, 2);
      fill(this.couleurSelle);
      rect(-6, -this.r * 0.6, 10, this.r * 1.2, 3);
    }
    // Reflet sur la bosse
    noStroke();
    fill(255, 255, 255, 70);
    circle(-3, -3, this.r * 0.5);
    pop();

    if (this.egare) bulle(this.pos.x, this.pos.y - h - 20, "!", "#ff5a4a");

    if (Vehicle.debug) {
      push();
      // Rayon de séparation
      noFill();
      stroke(255, 255, 255, 70);
      circle(this.pos.x, this.pos.y, s.distSeparation * 2);
      // Comportements actifs, au-dessus du dromadaire
      noStroke();
      fill(30, 20, 10);
      textSize(10);
      textAlign(CENTER, BOTTOM);
      text(this.etat, this.pos.x, this.pos.y - 26);
      pop();
    }
  }
}
