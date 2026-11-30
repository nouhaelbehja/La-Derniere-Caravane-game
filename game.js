// Game : machine à états de la partie. Elle ne déplace rien elle-même :
// elle choisit quels véhicules agissent et avec quels réglages, puis
// déroule le pipeline du cours pour chacun.
class Game {
  static ETATS = {
    MENU: "MENU", // écran d'accueil (tâche 10)
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    WON: "WON", // tâche 10
    LOST: "LOST", // tâche 10
  };

  constructor(settings) {
    this.s = settings;
    this.formation = new Formation();
    this.bacASable = false;
    this.reset();
  }

  // Nouvelle partie (touche R) : relit les réglages « nouvelle partie »
  reset() {
    this.etat = Game.ETATS.PLAYING;
    this.nbCamelsDepart = this.s.nbCamels;
    this.chocs = 0;
    this.distances = 0;
    this.bacASable = false;

    // Valeurs du HUD encore fixes : l'eau, la torche et le score
    // arrivent aux tâches 6, 7 et 10
    this.eau = 100;
    this.torche = 100;
    this.score = 0;

    this.formation.setMode("N");
    this.chargerEtape(1, false);
  }

  // Charge une étape. garderCaravane = false : nouvelle caravane au départ.
  chargerEtape(numero, garderCaravane = true) {
    this.stage = new Stage(numero);
    this.etape = numero;
    // Départ à gauche : la caravane traverse l'écran vers la droite.
    // Le bac à sable démarre plus au centre pour avoir de la place.
    this.depart = { x: numero === 0 ? width * 0.3 : width * 0.15, y: height / 2 };

    const ancienGuide = this.guide;
    this.guide = new Guide(this.depart.x, this.depart.y);
    // Cible de la souris : elle reste sur le guide tant que la souris n'a pas bougé
    this.cible = createVector(this.depart.x, this.depart.y);

    if (garderCaravane && this.camels) {
      // Téléportation de la caravane au départ de la nouvelle étape,
      // en gardant la position de chaque dromadaire par rapport au guide
      for (const c of this.camels) {
        c.pos.set(this.depart.x + (c.pos.x - ancienGuide.pos.x), this.depart.y + (c.pos.y - ancienGuide.pos.y));
        c.vel.set(0, 0);
        c.edgesBloquer();
      }
    } else {
      // Dromadaires en petit groupe derrière le guide (à sa gauche),
      // sur une grille de 4 lignes espacée de 30 px
      this.camels = [];
      for (let i = 0; i < this.nbCamelsDepart; i++) {
        const col = Math.floor(i / 4);
        const lig = i % 4;
        this.camels.push(new Camel(this.depart.x - 60 - col * 30, this.depart.y - 45 + lig * 30));
      }
    }
    this.majVoisins();
  }

  // Touche B : bac à sable (étape 0, vide) où l'on peint des rochers
  basculerBacASable() {
    this.bacASable = !this.bacASable;
    this.chargerEtape(this.bacASable ? 0 : 1, true);
  }

  // Suiveurs (dromadaires qui suivent la formation) et voisins pour separate
  // (suiveurs + guide). Tableaux reconstruits seulement quand le troupeau change.
  majVoisins() {
    this.suiveurs = this.camels;
    this.voisins = [...this.suiveurs, this.guide];
  }

  // Touches O et B (+ glisser) : ajoute un rocher, sauf trop près d'un autre
  ajouterRocher(x, y, r = 22) {
    for (const o of this.stage.rochers) {
      const dx = o.pos.x - x;
      const dy = o.pos.y - y;
      if (dx * dx + dy * dy < (o.r + r) * (o.r + r) * 0.5) return false;
    }
    this.stage.rochers.push(new Rock(x, y, r));
    return true;
  }

  setCible(x, y) {
    // La cible reste dans le canvas, même si la souris en sort
    this.cible.set(constrain(x, 0, width), constrain(y, 0, height));
  }

  // Textes du HUD
  nomFormation() {
    return Formation.NOMS[this.formation.mode];
  }

  resumeFormation() {
    return Formation.RESUMES[this.formation.mode];
  }

  // Touches N, L, V
  changerFormation(mode) {
    this.formation.setMode(mode);
  }

  togglePause() {
    if (this.etat === Game.ETATS.PLAYING) this.etat = Game.ETATS.PAUSED;
    else if (this.etat === Game.ETATS.PAUSED) this.etat = Game.ETATS.PLAYING;
  }

  update() {
    if (this.etat !== Game.ETATS.PLAYING) return;

    // Réglages du panneau appliqués au guide.
    // La formation peut le ralentir (V en virage serré).
    const g = this.guide;
    g.facteurVitesse = this.formation.facteurVitesseGuide(g, this.cible);
    g.maxSpeed = this.s.guideMaxSpeed * g.facteurVitesse;
    g.maxForce = this.s.guideMaxForce;
    g.rayonZoneDeFreinage = this.s.rayonFreinage;

    // Pipeline du cours : applyBehaviors -> applyForce -> update -> edges
    g.applyBehaviors(this.cible, this.stage.rochers, this.s);
    g.update();
    g.edges();

    // La formation calcule les cibles autour du guide
    this.formation.update(g, this.suiveurs.length, this.s);

    for (let i = 0; i < this.suiveurs.length; i++) {
      const c = this.suiveurs[i];
      c.rayonZoneDeFreinage = this.s.rayonFreinage;
      c.applyBehaviors(i, this);
      c.update();
      c.edges();
      // Chocs contre les rochers : compteur global (affiché dans le HUD)
      const avant = c.chocs;
      c.verifierChocs(this.stage.rochers);
      this.chocs += c.chocs - avant;
    }

    // Dromadaires distancés : à plus de 150 px de leur cible de formation
    // (point derrière, précédent ou place du V). Risque visible du troupeau N
    // dans les gorges, affiché dans le HUD.
    this.distances = 0;
    for (const c of this.suiveurs) if (c.ecart2 > 150 * 150) this.distances++;
  }

  show() {
    this.stage.show();
    if (Vehicle.debug) {
      // Cible de la souris : petite croix
      push();
      stroke(220, 38, 38);
      strokeWeight(2);
      line(this.cible.x - 6, this.cible.y, this.cible.x + 6, this.cible.y);
      line(this.cible.x, this.cible.y - 6, this.cible.x, this.cible.y + 6);
      pop();
    }
    this.formation.show(this.s, this.guide, this.suiveurs);
    for (const c of this.camels) c.show(this.s);
    this.guide.show();
  }
}
