// Camel : un dromadaire de la caravane.
// Il n'a pas de comportement de base à lui : il COMBINE ceux de Vehicle
// selon la formation choisie par le joueur (cibles et poids fournis par Formation).
class Camel extends Vehicle {
  constructor(x, y, faible = false) {
    // maxSpeed 5 (> 4 du guide) : un dromadaire distancé peut rattraper le guide.
    // maxForce 0.3 : il tourne un peu plus vite que le guide (0.25).
    // Un dromadaire FAIBLE est plus lent (4.2) : cible préférée des chacals.
    super(x, y, faible ? 4.2 : 5, 0.3);
    this.vel.set(0, 0);
    this.faible = faible;
    this.vitesseNormale = this.maxSpeed;
    this.egare = false; // paniqué, hors de la caravane (décision D6)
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
    this.maxSpeed = this.vitesseNormale;

    // avoid, dans toutes les formations (poids du slider, 3 par défaut, repère
    // du prof) : ne pas rentrer dans un rocher passe avant la formation.
    const fAvoid = this.avoid(game.stage.rochers);
    fAvoid.mult(s.poidsAvoid);
    this.applyForce(fAvoid);

    if (formation.mode === "L") {
      this.framesDansCercle = 0;
      // File à la queue leu leu (transparent 23, Snake du prof) :
      // arrive sur celui de devant, en s'arrêtant à distFile de lui.
      // Le premier de la file suit directement le guide.
      const devant = index === 0 ? guide.pos : troupeau[index - 1].pos;
      this.memoriserEcart(devant);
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
    fArrive.mult(s.poidsArrive);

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
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.cap);
    // Cou et tête (vers l'avant)
    stroke(120, 72, 34);
    strokeWeight(4);
    line(8, 0, 16, 0);
    noStroke();
    fill(120, 72, 34);
    ellipse(18, 0, 8, 6);
    // Corps (vue de dessus) brun chaud, plus sombre que le sable ;
    // beige clair si faible ; rouge quand il cogne un rocher
    if (this.enContact) fill(185, 60, 40);
    else if (this.faible) fill(214, 170, 110);
    else fill(150, 96, 48);
    ellipse(0, 0, this.r * 2.4, this.r * 1.3);
    // Bosse
    fill(110, 66, 30);
    circle(-1, 0, this.r * 0.9);
    pop();

    if (this.egare) {
      // Point d'exclamation rouge : « venez me chercher »
      push();
      noStroke();
      fill(200, 30, 30);
      textSize(16);
      textAlign(CENTER, BOTTOM);
      text("!", this.pos.x, this.pos.y - 10);
      pop();
    }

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
      text(this.etat, this.pos.x, this.pos.y - 14);
      pop();
    }
  }
}
