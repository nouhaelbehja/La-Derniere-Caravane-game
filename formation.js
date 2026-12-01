// Formation : couche « sélection d'action » (Reynolds) de la caravane.
// Elle ne déplace personne : elle calcule les CIBLES et les POIDS que chaque
// dromadaire utilisera avec les comportements du cours (arrive, flee, separate).
// Ce n'est pas un Vehicle : c'est un objet de calcul, rien n'est dessiné à part le debug.
//
//   N : troupeau, suivi de leader non naïf (transparents 50, 61, 62)
//   L : file à la queue leu leu, arrive sur le précédent (transparent 23, Snake du prof)
//   V : formation en V, arrive sur des cibles décalées tournées avec le guide
//       (transparent 23, CockroachLeader.getFormationSlot du prof)
class Formation {
  static NOMS = { N: "Troupeau (N)", L: "File (L)", V: "Formation en V" };

  // Avantage / risque de chaque formation, affichés dans le HUD
  static RESUMES = {
    N: "ramasse large, mais s'étale : proie des chacals",
    L: "passe les gorges, queue exposée aux chacals",
    V: "protège les faibles, +30 % d'eau, tourne mal",
  };

  // Poids des comportements en L et en V (N utilise les sliders du panneau).
  //  L : arrive seul, poids 1, comme le Snake du prof (3-Arrival_correction) :
  //      chaque dromadaire n'a qu'un objectif, coller à celui de devant.
  //  V : arrive poids 1 sur sa place (objectif principal) + separate 0.3,
  //      juste assez pour éviter les chevauchements pendant les virages.
  static POIDS = {
    L: { arrive: 1 },
    V: { arrive: 1, separate: 0.3 },
  };

  // Consommation d'eau relative (utilisée à la tâche 6) : le V coûte plus cher
  static FACTEUR_EAU = { N: 1, L: 1, V: 1.3 };

  constructor() {
    this.mode = "N";
    // Vecteurs réutilisés à chaque frame (pas d'allocation dans draw())
    this.pointDerriere = createVector(0, 0);
    this.centreDevant = createVector(0, 0);
    this.places = []; // places du V, une par dromadaire
  }

  setMode(mode) {
    if (Formation.NOMS[mode]) this.mode = mode;
  }

  // Calcule les points de référence autour du guide, une fois par frame.
  update(guide, nbCamels, s, nbFaibles = 0) {
    // Direction du guide : son cap (reste valable quand il est arrêté)
    const fx = Math.cos(guide.cap);
    const fy = Math.sin(guide.cap);

    // N — point DERRIÈRE le guide = pos − direction × distance
    this.pointDerriere.set(guide.pos.x - fx * s.distDerriere, guide.pos.y - fy * s.distDerriere);
    // N — cercle DEVANT le guide (zone à fuir), à la même distance devant
    this.centreDevant.set(guide.pos.x + fx * s.distDerriere, guide.pos.y + fy * s.distDerriere);

    if (this.mode === "V") this.calculerPlacesV(guide, nbCamels, fx, fy, s, nbFaibles);
  }

  // V — même calcul que CockroachLeader.getFormationSlot() (3-Arrival) :
  // place = pos − avant × recul + côté × décalage, dans le repère du guide.
  // Les nbFaibles derniers dromadaires (les faibles) sont placés À L'INTÉRIEUR
  // du V, sur l'axe du guide : entourés par les bras, ils ont beaucoup de
  // voisins et les chacals ne les choisissent plus comme « le plus isolé ».
  calculerPlacesV(guide, nb, fx, fy, s, nbFaibles = 0) {
    // Espacement plus grand que la distance de séparation, pour que separate
    // ne repousse pas un dromadaire qui est déjà à sa place
    // Espacement 30 px (au lieu de 45) et bras ouverts à 0.6 : un V plus serré,
    // qui reste près du guide (retour de l'étudiant : le V s'étirait trop loin)
    const esp = Math.max(30, s.distSeparation * 0.75);
    const rx = -fy; // vecteur « côté droit » du guide
    const ry = fx;
    while (this.places.length < nb) this.places.push(createVector(0, 0));
    const nbBras = nb - nbFaibles;
    for (let j = 0; j < nbFaibles; j++) {
      const recul = (j + 1) * esp; // sur l'axe, entre les deux bras
      this.places[nbBras + j].set(guide.pos.x - fx * recul, guide.pos.y - fy * recul);
    }
    for (let i = 0; i < nbBras; i++) {
      const rang = Math.floor(i / 2) + 1; // 1, 1, 2, 2, 3, 3...
      const cote = i % 2 === 0 ? -1 : 1; // alternance gauche / droite
      const recul = rang * esp;
      const decalage = cote * rang * esp * 0.6; // bras du V ouverts à ~31°
      this.places[i].set(guide.pos.x - fx * recul + rx * decalage, guide.pos.y - fy * recul + ry * decalage);
    }
  }

  // V « tourne mal » : en virage serré (cible à plus de 60° du cap actuel),
  // le guide ralentit à 80 % pour ne pas disloquer le V.
  facteurVitesseGuide(guide, cible) {
    if (this.mode !== "V") return 1;
    const vx = guide.vel.x;
    const vy = guide.vel.y;
    const v2 = vx * vx + vy * vy;
    if (v2 < 0.25) return 1; // presque arrêté : pas de virage
    const dx = cible.x - guide.pos.x;
    const dy = cible.y - guide.pos.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1) return 1;
    const cosAngle = (vx * dx + vy * dy) / Math.sqrt(v2 * d2);
    return cosAngle < 0.5 ? 0.8 : 1; // cos 60° = 0.5
  }

  show(s, guide, camels) {
    if (!Vehicle.debug) return;
    push();
    if (this.mode === "N") {
      // Cercle devant le guide (rouge) : un dromadaire qui y entre le fuit
      noFill();
      stroke(239, 68, 68, 200);
      strokeWeight(1.5);
      circle(this.centreDevant.x, this.centreDevant.y, s.rayonDevant * 2);
      // Point derrière le guide (vert) : cible du arrive du troupeau
      noStroke();
      fill(22, 163, 74);
      circle(this.pointDerriere.x, this.pointDerriere.y, 10);
    } else if (this.mode === "L") {
      // Liens de la file : chaque dromadaire vise celui de devant
      stroke(22, 163, 74, 180);
      strokeWeight(1.5);
      let prec = guide.pos;
      for (const c of camels) {
        line(c.pos.x, c.pos.y, prec.x, prec.y);
        prec = c.pos;
      }
    } else {
      // Places du V (croix vertes)
      stroke(22, 163, 74);
      strokeWeight(2);
      for (let i = 0; i < camels.length; i++) {
        const p = this.places[i];
        line(p.x - 5, p.y - 5, p.x + 5, p.y + 5);
        line(p.x - 5, p.y + 5, p.x + 5, p.y - 5);
      }
    }
    pop();
  }
}
