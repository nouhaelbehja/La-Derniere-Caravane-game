// Camel : un dromadaire de la caravane.
// Il n'a pas de comportement de base à lui : il COMBINE ceux de Vehicle
// selon la formation choisie par le joueur (cibles et poids fournis par Formation).
class Camel extends Vehicle {
  constructor(x, y) {
    // maxSpeed 5 (> 4 du guide) : un dromadaire distancé peut rattraper le guide.
    // maxForce 0.3 : il tourne un peu plus vite que le guide (0.25).
    super(x, y, 5, 0.3);
    this.vel.set(0, 0);
    this.r = 10;
    this.pathMaxLength = 0; // pas de traînée : 30 dromadaires = 30 copies de vecteur en moins par frame
    this.etat = "arrive+separate";
    // Nombre de frames consécutives passées dans le cercle devant le guide
    this.framesDansCercle = 0;
  }

  // index : rang du dromadaire dans la caravane ; guide : le leader ;
  // troupeau : tous les dromadaires ; voisins : troupeau + guide (pour separate) ;
  // formation : cibles et poids ; s : réglages du panneau
  applyBehaviors(index, guide, troupeau, voisins, formation, s) {
    if (formation.mode === "L") {
      this.framesDansCercle = 0;
      // File à la queue leu leu (transparent 23, Snake du prof) :
      // arrive sur celui de devant, en s'arrêtant à distFile de lui.
      // Le premier de la file suit directement le guide.
      const devant = index === 0 ? guide.pos : troupeau[index - 1].pos;
      const f = this.arrive(devant, s.distFile);
      f.mult(Formation.POIDS.L.arrive);
      this.applyForce(f);
      this.etat = "arrive précédent";
      return;
    }

    if (formation.mode === "V") {
      this.framesDansCercle = 0;
      // V : arrive sur sa place, décalée et tournée avec le guide
      const f = this.arrive(formation.places[index]);
      f.mult(Formation.POIDS.V.arrive);
      const sep = this.separate(voisins, s.distSeparation);
      sep.mult(Formation.POIDS.V.separate);
      this.applyForce(f);
      this.applyForce(sep);
      this.etat = "arrive place V+separate";
      return;
    }

    // --- N : suivi de leader non naïf (transparents 50, 61, 62 ; CockroachSoldier, 3-Arrival) ---

    // Règle « ne pas se mettre devant le leader » : si je suis dans le cercle
    // devant le guide, je fuis le centre de ce cercle. Comme chez le prof, cette
    // fuite est PRIORITAIRE : on l'applique seule et on sort (décision D2).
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
    const fSeparate = this.separate(voisins, s.distSeparation);
    fSeparate.mult(s.poidsSeparate);

    this.applyForce(fArrive);
    this.applyForce(fSeparate);
    this.etat = "arrive+separate";
  }

  edges() {
    this.edgesBloquer();
  }

  show(s) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.cap);
    noStroke();
    // Cou et tête (vers l'avant)
    stroke(120, 72, 34);
    strokeWeight(4);
    line(8, 0, 16, 0);
    noStroke();
    fill(120, 72, 34);
    ellipse(18, 0, 8, 6);
    // Corps (vue de dessus) brun chaud, plus sombre que le sable
    fill(150, 96, 48);
    ellipse(0, 0, this.r * 2.4, this.r * 1.3);
    // Bosse
    fill(110, 66, 30);
    circle(-1, 0, this.r * 0.9);
    pop();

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
