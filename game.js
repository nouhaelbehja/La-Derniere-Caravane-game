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

  // police : p5.Font pour textToPoints (mot OASIS) ;
  // sauterMenu : vrai pour l'outil de test (paramètre ?test dans l'URL)
  static LARGEUR_SORTIE = 70; // largeur de la zone de sortie (bord droit)

  // Tri par profondeur (fonction nommée, réutilisée : pas de fonction anonyme par frame)
  static parProfondeur(a, b) {
    return a.pos.y - b.pos.y;
  }

  constructor(settings, police, sauterMenu = false, sons = null) {
    this.s = settings;
    this.police = police;
    this.sons = sons || new Sons(); // effets sonores (touche M pour couper)
    this.formation = new Formation();
    this.bacASable = false;
    this.reset();
    if (!sauterMenu) this.etat = Game.ETATS.MENU;
  }

  // Entrée ou clic sur le menu : le voyage commence
  demarrer() {
    if (this.etat === Game.ETATS.MENU) this.etat = Game.ETATS.PLAYING;
  }

  // Score = survivants × 100 + eau restante × 2 + bonus de temps (300 − secondes)
  calculerScore() {
    const survivants = this.suiveurs.length;
    const eau = Math.round(this.eau);
    const bonusTemps = Math.max(0, Math.round(300 - this.temps));
    return { survivants, eau, bonusTemps, total: survivants * 100 + eau * 2 + bonusTemps };
  }

  // Victoire : chaque dromadaire reçoit une place autour de l'oasis finale,
  // et des points lumineux sortent de l'oasis pour écrire « OASIS » (textToPoints).
  preparerArrivee() {
    this.scoreFinal = this.calculerScore();
    const o = this.stage.oasisFinale;
    const n = this.suiveurs.length;
    for (let i = 0; i < n; i++) {
      const a = PI / 2 + (i / n) * TWO_PI;
      this.suiveurs[i].placeArrivee = createVector(o.pos.x + Math.cos(a) * (o.r + 30), o.pos.y + Math.sin(a) * (o.r + 30));
    }
    this.lumieres = [];
    if (!this.police) return;
    const taille = Math.min(width * 0.16, 200);
    const b = this.police.textBounds("OASIS", 0, 0, taille);
    const x = width / 2 - b.w / 2 - b.x;
    const y = height * 0.45 - b.h / 2 - b.y;
    const points = this.police.textToPoints("OASIS", x, y, taille, { sampleFactor: 0.12 });
    for (const p of points) this.lumieres.push(new LightPoint(o.pos.x, o.pos.y, p.x, p.y));
  }

  // Nouvelle partie (touche R) : relit les réglages « nouvelle partie »
  reset() {
    this.etat = Game.ETATS.PLAYING;
    this.nbCamelsDepart = this.s.nbCamels;
    this.chocs = 0;
    this.distances = 0;
    this.surPiste = false;
    this.bacASable = false;

    // Valeurs du HUD encore fixes : l'eau, la torche et le score
    // arrivent aux tâches 6, 7 et 10
    this.eau = 100;
    this.torche = 100;
    this.torcheDemandee = false; // clic maintenu (hors panneau)
    this.torcheActive = false;
    this.perdus = 0;
    this.score = 0;
    this.temps = 0; // secondes de voyage (pour le score)
    this.lumieres = [];
    this.scoreFinal = null;
    this.textes = []; // textes flottants (FloatingText)
    this.poussieres = []; // poussière soulevée par les pas (Dust)

    this.formation.setMode("N");
    this.chargerEtape(1, false);
  }

  // Volée d'oiseaux : regroupée au-dessus de l'oasis cachée de l'étape
  creerOiseaux() {
    this.oiseaux = [];
    this.ajusterOiseaux();
  }

  // Ajuste le nombre d'oiseaux au slider (ajout près de l'oasis ou retrait)
  ajusterOiseaux() {
    const n = this.stage.numero === 0 ? 0 : this.s.nbOiseaux; // pas d'oiseaux dans le bac à sable
    const o = this.stage.oasisCachee();
    const cx = o ? o.pos.x : width / 2;
    const cy = o ? o.pos.y : height / 3;
    while (this.oiseaux.length < n) {
      this.oiseaux.push(new Bird(constrain(cx + random(-150, 150), 30, width - 30), constrain(cy + random(-120, 120), 30, height - 30)));
    }
    if (this.oiseaux.length > n) this.oiseaux.length = n;
  }

  // Charge une étape. garderCaravane = false : nouvelle caravane au départ.
  chargerEtape(numero, garderCaravane = true) {
    // Les dromadaires égarés ne suivent pas la caravane dans l'étape suivante : ils sont perdus
    if (garderCaravane && this.camels && numero > 0) {
      const egares = this.camels.filter((c) => c.egare).length;
      this.perdus += egares;
      this.camels = this.camels.filter((c) => !c.egare);
    }
    if (this.stage) this.stage.liberer();
    this.stage = new Stage(numero);
    // Bandeau du titre de l'étape pendant 3 s
    this.bandeau = { texte: this.stage.titre, fin: millis() + 3000 };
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
      // 1 dromadaire sur 4 est faible (au moins 1)
      this.camels = [];
      const nbFaibles = Math.max(1, Math.floor(this.nbCamelsDepart / 4));
      for (let i = 0; i < this.nbCamelsDepart; i++) {
        const col = Math.floor(i / 4);
        const lig = i % 4;
        const faible = i >= this.nbCamelsDepart - nbFaibles;
        this.camels.push(new Camel(this.depart.x - 60 - col * 30, this.depart.y - 45 + lig * 30, faible));
      }
    }
    this.majVoisins();
    this.creerChacals();
    this.creerOiseaux();
  }

  // Touche B : bac à sable (étape 0, vide) où l'on peint des rochers
  basculerBacASable() {
    this.bacASable = !this.bacASable;
    this.chargerEtape(this.bacASable ? 0 : 1, true);
  }

  // Suiveurs (dromadaires non égarés) et voisins pour separate (suiveurs + guide).
  // Les faibles sont mis en fin de liste : en file L ils ferment la marche
  // (risque), en V ils prennent les places intérieures (protection).
  // Tableaux reconstruits seulement quand le troupeau change, pas à chaque frame.
  majVoisins() {
    const forts = this.camels.filter((c) => !c.egare && !c.faible);
    const faibles = this.camels.filter((c) => !c.egare && c.faible);
    this.suiveurs = [...forts, ...faibles];
    this.nbFaiblesSuiveurs = faibles.length;
    this.voisins = [...this.suiveurs, this.guide];
  }

  // Chacals de l'étape, qui arrivent par le bord droit
  creerChacals() {
    this.chacals = [];
    for (let i = 0; i < this.stage.nbChacals; i++) this.ajouterChacal(width - 40, ((i + 0.5) / this.stage.nbChacals) * height);
  }

  // Touche W : un chacal errant de plus, sur un bord au hasard
  ajouterChacal(x = random() < 0.5 ? 30 : width - 30, y = random(30, height - 30)) {
    this.chacals.push(new Jackal(x, y));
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

  // Petit texte animé qui monte au-dessus d'un événement (+12 eau, Égaré !...)
  annoncer(x, y, texte, couleur) {
    this.textes.push(new FloatingText(x, y - 14, texte, couleur));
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
    if (mode === "L") this.ordonnerFile();
  }

  // Ordre de la file L : de proche en proche à partir du guide (le plus proche
  // du guide, puis le plus proche de celui-ci, etc.), les faibles en queue.
  // Avant, l'ordre du tableau faisait se croiser la file en passant de N à L.
  // C'est une règle de choix de cible : le mouvement reste arrive(précédent, d).
  ordonnerFile() {
    const ordre = [];
    let tete = this.guide.pos;
    const prendre = (liste) => {
      while (liste.length > 0) {
        let k = 0;
        let record = Infinity;
        for (let i = 0; i < liste.length; i++) {
          const dx = liste[i].pos.x - tete.x;
          const dy = liste[i].pos.y - tete.y;
          if (dx * dx + dy * dy < record) {
            record = dx * dx + dy * dy;
            k = i;
          }
        }
        const c = liste.splice(k, 1)[0];
        ordre.push(c);
        tete = c.pos;
      }
    };
    prendre(this.camels.filter((c) => !c.egare && !c.faible));
    prendre(this.camels.filter((c) => !c.egare && c.faible));
    this.camels = [...ordre, ...this.camels.filter((c) => c.egare)];
    this.majVoisins();
  }

  togglePause() {
    if (this.etat === Game.ETATS.PLAYING) this.etat = Game.ETATS.PAUSED;
    else if (this.etat === Game.ETATS.PAUSED) this.etat = Game.ETATS.PLAYING;
  }

  update() {
    if (this.etat === Game.ETATS.WON) {
      this.animerArrivee();
      return;
    }
    if (this.etat !== Game.ETATS.PLAYING) return;
    // Pas de temps réel (s), borné pour qu'un onglet en arrière-plan ne vide pas l'eau
    const dt = Math.min(deltaTime, 50) / 1000;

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
    this.formation.update(g, this.suiveurs.length, this.s, this.nbFaiblesSuiveurs);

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
      // Un choc blesse le dromadaire : 1 point d'eau pour le soigner
      this.eau -= c.chocs - avant;
      if (c.chocs > avant) {
        this.annoncer(c.pos.x, c.pos.y, "−1 eau", "#ff7a6a");
        this.sons.choc();
      }
    }

    // Dromadaires égarés : ils errent, et reviennent si le guide passe à moins de 60 px
    let troupeauChange = false;
    for (const c of this.camels) {
      if (!c.egare) continue;
      c.applyBehaviors(-1, this);
      c.update();
      c.edges();
      if (this.estProche(c, g, 60)) {
        c.egare = false;
        troupeauChange = true;
        this.annoncer(c.pos.x, c.pos.y, "Retrouvé !", "#7be07b");
        this.sons.retrouve();
      }
    }

    // Torche : clic maintenu, jauge limitée (−25 %/s allumée, +5 %/s éteinte)
    this.torcheActive = this.torcheDemandee && this.torche > 0;
    this.torche = constrain(this.torche + (this.torcheActive ? -25 : 5) * dt, 0, 100);

    // Chacals
    for (const j of this.chacals) {
      j.applyBehaviors(this);
      j.update();
      j.edges();
      // Attaque : un dromadaire en formation devient égaré ; un égaré est perdu (D6)
      if (j.etat === "HUNT" && j.cible && this.estProche(j, j.cible, j.cible.r + 8)) {
        const c = j.cible;
        if (c.egare) {
          this.camels.splice(this.camels.indexOf(c), 1);
          this.perdus++;
          j.repos = 240; // 4 s repu
          this.annoncer(c.pos.x, c.pos.y, "Perdu…", "#ff5a4a");
          this.sons.perdu();
        } else {
          c.egare = true;
          j.repos = 150; // 2.5 s : il s'éloigne
          this.annoncer(c.pos.x, c.pos.y, "Égaré !", "#ff9a4a");
          this.sons.attaque();
        }
        j.cible = null;
        troupeauChange = true;
      }
    }
    if (troupeauChange) {
      this.majVoisins();
      if (this.formation.mode === "L") this.ordonnerFile(); // un égaré revenu reprend sa place
    }
    if (this.camels.length === 0 && this.stage.numero !== 0) {
      this.etat = Game.ETATS.LOST;
      this.raisonDefaite = "Tous les dromadaires sont perdus.";
      this.sons.defaite();
    }

    // Tempête (étape 3) : un dromadaire pris dedans peut s'égarer.
    // En V, les dromadaires se protègent mutuellement : risque divisé par 3.
    const tempete = this.stage.tempete;
    if (tempete) {
      tempete.applyBehaviors();
      tempete.update();
      const risque = Storm.RISQUE / (this.formation.mode === "V" ? 3 : 1);
      for (const c of this.suiveurs) {
        if (tempete.contient(c) && random() < risque) {
          c.egare = true;
          troupeauChange = true;
        }
      }
    }
    if (troupeauChange) {
      this.majVoisins();
      if (this.formation.mode === "L") this.ordonnerFile(); // un égaré revenu reprend sa place
    }

    // Ancienne piste : marchands (follow) et gerboises (wander / flee)
    const st = this.stage;
    this.surPiste = st.piste !== null && st.piste.contient(g.pos);
    for (const m of st.marchands) {
      m.applyBehaviors(st.piste, st.marchands, st.rochers);
      m.update();
      // Rencontre : le marchand partage 15 points d'eau, une seule fois
      if (!m.aDonne && this.stage.numero !== 0 && this.estProche(g, m, 45)) {
        m.aDonne = true;
        this.eau = Math.min(100, this.eau + 15);
        this.annoncer(m.pos.x, m.pos.y, "+15 eau (marchand)", "#7fd0ff");
        this.sons.marchand();
      }
    }
    for (const j of st.gerboises) {
      j.applyBehaviors(this.voisins);
      j.update();
      j.edges();
    }

    // Volée d'oiseaux au-dessus de l'oasis cachée. Une fois l'oasis trouvée,
    // la volée s'envole vers la suite du voyage (sortie ou oasis finale) :
    // le joueur continue à « lire la nature » au lieu de voir la volée se disperser.
    this.ajusterOiseaux();
    const cibleOiseaux = this.cibleDesOiseaux();
    for (const b of this.oiseaux) {
      b.applyBehaviors(this.oiseaux, cibleOiseaux, g, this.s);
      b.update();
      b.edges();
    }

    this.gererEau(dt);
    this.animerTextes();
    // Tempête à moins de 250 px du guide : pastille d'alerte dans le HUD
    const tp = this.stage.tempete;
    this.tempeteProche = !!tp && this.estProche(tp, this.guide, tp.r + 250);
    if (this.stage.numero !== 0) this.temps += dt;
    this.gererSortie();

    // Dromadaires distancés : à plus de 150 px de leur cible de formation
    // (point derrière, précédent ou place du V). Risque visible du troupeau N
    // dans les gorges, affiché dans le HUD.
    this.distances = 0;
    for (const c of this.suiveurs) if (c.ecart2 > 150 * 150) this.distances++;
  }

  // Cible de la volée : l'oasis cachée, sinon la sortie (étapes 1, 2) ou l'oasis finale (3)
  cibleDesOiseaux() {
    const o = this.stage.oasisCachee();
    if (o) return o.pos;
    if (this.stage.oasisFinale) return this.stage.oasisFinale.pos;
    if (this.stage.numero === 0) return null;
    if (!this.pointSortie) this.pointSortie = createVector(0, 0);
    this.pointSortie.set(width - 60, height / 2);
    return this.pointSortie;
  }

  // Eau : consommation, outres, oasis, défaite
  gererEau(dt) {
    if (this.stage.numero === 0) return; // pas de soif dans le bac à sable
    const g = this.guide;
    const mode = this.formation.mode;

    // Consommation en % par seconde : une base + un coût par dromadaire,
    // multipliée par la formation (V × 1.3). Avec 12 dromadaires en N :
    // 0.3 + 0.04 × 12 ≈ 0.78 %/s, soit environ 130 s sans boire
    // (0.9 %/s au départ : trop dur pour une première partie, retour de jeu).
    // Sur l'ancienne piste, le sable est tassé : consommation × 0.7.
    const conso = (0.3 + 0.04 * this.suiveurs.length) * Formation.FACTEUR_EAU[mode] * (this.surPiste ? 0.7 : 1);
    this.eau -= conso * dt;

    // Outres : le guide les ramasse à 22 px, un dromadaire à 32 px en
    // troupeau N (il s'étale et couvre une large zone), à 16 px sinon.
    const rayonCamel = mode === "N" ? 32 : 16;
    const outres = this.stage.outres;
    for (let i = outres.length - 1; i >= 0; i--) {
      if (this.estProche(g, outres[i], 22) || this.suiveurs.some((c) => this.estProche(c, outres[i], rayonCamel))) {
        this.annoncer(outres[i].pos.x, outres[i].pos.y, `+${WaterSkin.GAIN} eau`, "#7fd0ff");
        this.sons.eau();
        outres.splice(i, 1);
        this.eau += WaterSkin.GAIN;
      }
    }

    // Oasis : le guide la découvre en y entrant ; elle remplit l'eau une fois
    for (const o of this.stage.oasis) {
      if (!o.utilisee && this.estProche(g, o, o.r)) {
        o.decouverte = true;
        o.utilisee = true;
        this.eau = 100;
        this.annoncer(o.pos.x, o.pos.y - o.r, "Oasis : eau pleine !", "#7fd0ff");
        this.sons.oasis();
      }
    }

    this.eau = constrain(this.eau, 0, 100);
    if (this.eau <= 0) {
      this.etat = Game.ETATS.LOST;
      this.raisonDefaite = "La caravane n'a plus d'eau.";
      this.sons.defaite();
    }
  }

  // Sortie de l'étape (bord droit) ou arrivée à l'oasis finale (étape 3)
  gererSortie() {
    const g = this.guide;
    const n = this.stage.numero;
    // Zone de sortie : les 70 derniers pixels. Elle doit être PLUS LARGE que la
    // marge de boundaries du guide (40 px, poids 3), sinon boundaries repousse
    // le guide avant qu'il l'atteigne. Avec 25 px, la sortie était impossible en
    // jouant (trace : traces/tache-14/ratés/sortie-impossible-capture-etudiant.png).
    if ((n === 1 || n === 2) && g.pos.x > width - Game.LARGEUR_SORTIE) {
      this.chargerEtape(n + 1, true);
      this.sons.etape();
    } else if (n === 3 && this.estProche(g, this.stage.oasisFinale, this.stage.oasisFinale.r)) {
      this.etat = Game.ETATS.WON;
      this.preparerArrivee();
      this.sons.victoire();
    }
  }

  // Animation de victoire : arrive des dromadaires et des points lumineux
  // Textes flottants : arrive vers le haut, puis retirés quand ils sont effacés
  animerTextes() {
    for (const t of this.textes) {
      t.applyBehaviors();
      t.update();
    }
    this.textes = this.textes.filter((t) => !t.fini);

    // Poussière : un petit nuage toutes les 8 frames sous chaque dromadaire qui
    // marche vite (au plus 60 nuages à la fois, pour la performance)
    if (frameCount % 8 === 0) {
      for (const c of this.camels) {
        if (this.poussieres.length < 60 && c.vel.magSq() > 4) this.poussieres.push(new Dust(c.pos.x - c.vel.x * 3, c.pos.y));
      }
    }
    for (const d of this.poussieres) {
      d.applyBehaviors();
      d.update();
    }
    this.poussieres = this.poussieres.filter((d) => !d.fini);
  }

  animerArrivee() {
    for (let i = 0; i < this.suiveurs.length; i++) {
      const c = this.suiveurs[i];
      c.applyBehaviors(i, this);
      c.update();
    }
    for (const l of this.lumieres) {
      l.applyBehaviors();
      l.update();
    }
  }

  // Vrai si a est à moins de d pixels de b (distance au carré)
  estProche(a, b, d) {
    const dx = a.pos.x - b.pos.x;
    const dy = a.pos.y - b.pos.y;
    return dx * dx + dy * dy < d * d;
  }

  show() {
    this.stage.show(this.guide);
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
    this.dessinerDestination();
    for (const d of this.poussieres) d.show();
    if (this.torcheActive) {
      // Halo de la torche : lumière chaude autour du guide
      push();
      noStroke();
      fill(255, 190, 80, 60);
      circle(this.guide.pos.x, this.guide.pos.y, this.s.rayonTorche * 2);
      pop();
    }
    this.guide.torche = this.torcheActive; // flamme au bout du bâton

    // Vue 3/4 : tout ce qui a une hauteur est trié par profondeur (pos.y) :
    // un objet plus bas à l'écran est plus près et passe devant.
    // Le tableau est réutilisé d'une frame à l'autre.
    const scene = this.scene || (this.scene = []);
    scene.length = 0;
    const st = this.stage;
    for (const r of st.rochers) scene.push(r);
    for (const o of st.outres) scene.push(o);
    for (const m of st.marchands) scene.push(m);
    for (const j of st.gerboises) scene.push(j);
    for (const c of this.camels) scene.push(c);
    for (const j of this.chacals) scene.push(j);
    scene.push(this.guide);
    scene.sort(Game.parProfondeur);
    for (const o of scene) o.show(this.s);

    this.dessinerAmbiance();
    // La tempête est dessinée après l'obscurité : visible même la nuit
    // (sauf à la victoire : elle cachait le mot OASIS)
    if (this.stage.tempete && this.etat !== Game.ETATS.WON) this.stage.tempete.show();
    const nuit = this.stage.ambiance === "nuit";
    for (const b of this.oiseaux) b.show(nuit);
    // L'oasis finale brille dans la nuit : on la redessine par-dessus l'obscurité
    if (nuit && this.stage.oasisFinale) this.stage.oasisFinale.show(this.guide);
    if (nuit) for (const j of this.chacals) j.showYeux();
    for (const l of this.lumieres) l.show();
    for (const t of this.textes) t.show();
    this.dessinerSortie();
  }

  // Repère au sol à l'endroit visé par la souris (comme dans les jeux d'action
  // vus de dessus) : visible tant que le guide n'y est pas arrivé
  dessinerDestination() {
    if (this.etat !== Game.ETATS.PLAYING || this.estProche(this.guide, { pos: this.cible }, 25)) return;
    push();
    translate(this.cible.x, this.cible.y);
    const t = (frameCount % 40) / 40;
    noFill();
    stroke(255, 205, 60, 220 * (1 - t));
    strokeWeight(3);
    ellipse(0, 0, 14 + t * 26, (14 + t * 26) * 0.5);
    stroke(255, 205, 60, 220);
    strokeWeight(2);
    line(-5, 0, 5, 0);
    line(0, -3, 0, 3);
    pop();
  }

  // Crépuscule : voile orangé. Nuit : obscurité, sauf un halo autour du guide
  // (plus grand quand la torche est allumée). Un seul dégradé radial du canvas
  // par frame (drawingContext), rien n'est alloué dans une boucle.
  dessinerAmbiance() {
    const a = this.stage.ambiance;
    if (a === "crépuscule") {
      push();
      noStroke();
      fill(255, 110, 40, 45);
      rect(0, 0, width, height);
      pop();
    } else if (a === "nuit") {
      const g = this.guide.pos;
      const r = this.torcheActive ? this.s.rayonTorche + 90 : 150;
      const ctx = drawingContext;
      const grad = ctx.createRadialGradient(g.x, g.y, r * 0.35, g.x, g.y, r);
      grad.addColorStop(0, "rgba(10, 10, 35, 0)");
      grad.addColorStop(1, "rgba(10, 10, 35, 0.86)");
      ctx.save();
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // Sortie bien visible sur le bord droit (étapes 1 et 2) : bande lumineuse,
  // chevrons qui avancent et panneau « SORTIE »
  dessinerSortie() {
    const n = this.stage.numero;
    if (n !== 1 && n !== 2) return;
    push();
    noStroke();
    for (let k = 0; k < 6; k++) {
      fill(120, 230, 120, 18 + k * 10);
      rect(width - Game.LARGEUR_SORTIE + k * 12, 0, 12, height);
    }
    const dec = (frameCount * 0.6) % 24;
    contour(2.5);
    fill("#7be07b");
    for (let k = 0; k < 3; k++) {
      const x = width - 70 + k * 18 + dec * 0.4;
      triangle(x, height / 2 - 14, x + 12, height / 2, x, height / 2 + 14);
    }
    fill(43, 29, 18, 225);
    rect(width - 120, height / 2 - 52, 100, 28, 8);
    noStroke();
    fill("#7be07b");
    textStyle(BOLD);
    textSize(15);
    textAlign(CENTER, CENTER);
    text("SORTIE →", width - 70, height / 2 - 38);
    pop();
  }
}
