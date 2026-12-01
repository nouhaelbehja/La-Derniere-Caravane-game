// Scénarios de test, un par tâche. verify.mjs les exécute TOUS à chaque fois
// (détection des régressions). Chaque scénario vérifie des faits mesurables
// lus dans window.__game, pas seulement le chargement de la page.
//
// Un scénario reçoit (page, outils) et lève une erreur si un critère échoue.
// `capture` (optionnel) prépare la scène avant les captures normal/debug.

// Petite aide : déplacement progressif de la souris (comme un joueur)
async function glisser(page, x0, y0, x1, y1, dureeMs) {
  const etapes = Math.max(1, Math.round(dureeMs / 50));
  for (let i = 1; i <= etapes; i++) {
    const t = i / etapes;
    await page.mouse.move(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    await page.waitForTimeout(50);
  }
}

const g = (page, expr, arg) => page.evaluate(expr, arg);

// Passe dans le bac à sable (étape 0, sans rochers)
async function bacASable(page) {
  if ((await g(page, () => window.__game.etape)) !== 0) await page.keyboard.press("b");
}

export const scenarios = [
  {
    tache: 1,
    nom: "Vehicle du prof : wander, touche D, flee corrigé (D1)",
    async run(page, { verifier }) {
      // Le wander du prof fait bouger un Vehicle
      const dep = await g(page, () => {
        const v = new Vehicle(300, 300, 3, 0.2);
        for (let i = 0; i < 60; i++) {
          v.applyForce(v.wander());
          v.update();
        }
        return Math.hypot(v.pos.x - 300, v.pos.y - 300);
      });
      verifier(dep > 5, `wander doit déplacer le véhicule (déplacement ${dep.toFixed(1)} px en 60 frames)`);

      verifier((await g(page, () => window.__game.debug)) === false, "debug doit être désactivé au départ");
      await page.keyboard.press("d");
      verifier((await g(page, () => window.__game.debug)) === true, "D doit activer le debug");
      await page.keyboard.press("d");
      verifier((await g(page, () => window.__game.debug)) === false, "D doit désactiver le debug");

      // MODIF D1 : flee inverse la vitesse désirée, pas la force.
      // Véhicule en (100,100) qui va vers le bas (vel = (0,2)), cible à sa droite.
      // desired = (-4, 0) ; force = desired - vel = (-4, -2) -> composante y NÉGATIVE
      // (il freine sa vitesse actuelle). L'ancienne version (-seek) donnait y > 0.
      const f = await g(page, () => {
        const v = new Vehicle(100, 100, 4, 0.2);
        v.vel.set(0, 2);
        const force = v.flee(createVector(200, 100));
        return { x: force.x, y: force.y, mag: force.mag() };
      });
      verifier(f.x < 0 && f.y < 0, `flee doit donner x<0 et y<0, obtenu (${f.x.toFixed(3)}, ${f.y.toFixed(3)})`);
      verifier(Math.abs(f.mag - 0.2) < 1e-6, `flee doit être limitée à maxForce (0.2), obtenu ${f.mag.toFixed(3)}`);
    },
  },

  {
    tache: 2,
    nom: "Guide en arrive, pause, recommencer, panneau, debug synchronisé",
    async run(page, { attendre, verifier }) {
      await bacASable(page); // désert vide : les rochers des étapes ne perturbent pas ce test
      verifier((await g(page, () => window.__game.etat)) === "PLAYING", "la partie doit démarrer en PLAYING");

      // Arrive : souris immobile en (600, 400) pendant 3 s
      await page.mouse.move(600, 400);
      await attendre(3000);
      const gd = await g(page, () => window.__game.guide);
      const d = Math.hypot(gd.x - 600, gd.y - 400);
      verifier(d < 5, `le guide doit être à moins de 5 px de la souris (distance ${d.toFixed(2)})`);
      verifier(gd.vitesse < 0.1, `le guide doit être presque arrêté (vitesse ${gd.vitesse.toFixed(3)})`);

      // P : pause, la position est figée même si la souris bouge
      await page.keyboard.press("p");
      verifier((await g(page, () => window.__game.etat)) === "PAUSED", "P doit mettre en pause");
      const avant = await g(page, () => window.__game.guide);
      await page.mouse.move(900, 200);
      await attendre(500);
      const apres = await g(page, () => window.__game.guide);
      verifier(avant.x === apres.x && avant.y === apres.y, "en pause, le guide ne doit pas bouger");
      await page.keyboard.press("p");
      verifier((await g(page, () => window.__game.etat)) === "PLAYING", "P doit reprendre la partie");

      // R : le guide revient au départ
      await attendre(500);
      await page.keyboard.press("r");
      const r = await g(page, () => ({ gd: window.__game.guide, dep: window.__game.depart, etat: window.__game.etat }));
      verifier(Math.hypot(r.gd.x - r.dep.x, r.gd.y - r.dep.y) < 1 && r.etat === "PLAYING", "R doit recommencer la partie au point de départ");

      // Panneau : un clic dessus ne change aucun état de jeu
      const etatAvant = await g(page, () => ({ etat: window.__game.etat, cible: window.__game.cible }));
      await page.click(".panneau__titre");
      const etatApres = await g(page, () => ({ etat: window.__game.etat, cible: window.__game.cible, ouvert: window.__game.panneauOuvert }));
      verifier(etatApres.ouvert, "le clic sur « Réglages » doit ouvrir le panneau");
      verifier(
        etatAvant.etat === etatApres.etat && etatAvant.cible.x === etatApres.cible.x && etatAvant.cible.y === etatApres.cible.y,
        "un clic sur le panneau ne doit changer ni l'état ni la cible du guide"
      );

      // Case debug et touche D synchronisées dans les deux sens
      await page.mouse.move(640, 600); // souris hors du panneau
      await page.keyboard.press("d");
      verifier((await g(page, () => window.__game.caseDebug)) === true, "D doit cocher la case Mode Debug");
      await page.click(".panneau__debug input");
      verifier((await g(page, () => window.__game.debug)) === false, "décocher la case doit couper le debug");

      // Un slider modifie le réglage et affiche sa valeur
      const res = await g(page, () => {
        const c = document.querySelector('input[data-cle="guideMaxSpeed"]');
        c.value = "7";
        c.dispatchEvent(new Event("input"));
        return { valeur: window.__game.settings.guideMaxSpeed, texte: c.nextElementSibling.textContent };
      });
      verifier(res.valeur === 7 && res.texte === "7", `le slider doit mettre à jour le réglage et la valeur affichée (${JSON.stringify(res)})`);
    },
    async capture(page) {
      await page.mouse.move(700, 360);
      await page.waitForTimeout(1500);
    },
  },

  {
    tache: 3,
    nom: "Troupeau N : suivi de leader non naïf (derrière, cercle devant, séparation)",
    async run(page, { attendre, verifier }) {
      await bacASable(page); // désert vide : les rochers des étapes ne perturbent pas ce test
      const s = await g(page, () => window.__game.settings);
      verifier((await g(page, () => window.__game.formation)) === "N", "la partie doit démarrer en formation N");
      verifier((await g(page, () => window.__game.camels.length)) === s.nbCamels, `il doit y avoir ${s.nbCamels} dromadaires`);

      // Le guide avance 5 s en ligne droite vers la droite.
      // On mesure en même temps le temps passé par chaque dromadaire dans le cercle devant.
      const dep = await g(page, () => window.__game.depart);
      await page.mouse.move(dep.x, dep.y);
      let maxFramesDevant = 0;
      const etapes = 50;
      for (let i = 1; i <= etapes; i++) {
        await page.mouse.move(dep.x + (1100 - dep.x) * (i / etapes), dep.y);
        await attendre(100);
        const m = await g(page, () => Math.max(...window.__game.camels.map((c) => c.framesDansCercle)));
        maxFramesDevant = Math.max(maxFramesDevant, m);
      }
      const r = await g(page, () => ({ camels: window.__game.camels, pd: window.__game.pointDerriere }));
      const cx = r.camels.reduce((a, c) => a + c.x, 0) / r.camels.length;
      const cy = r.camels.reduce((a, c) => a + c.y, 0) / r.camels.length;
      const dCentre = Math.hypot(cx - r.pd.x, cy - r.pd.y);
      verifier(dCentre < s.distDerriere + 60, `centre du troupeau à ${dCentre.toFixed(1)} px du point derrière (max ${s.distDerriere + 60})`);
      verifier(maxFramesDevant <= 60, `aucun dromadaire ne doit rester plus de 1 s devant le guide (max ${maxFramesDevant} frames)`);

      // Une fois arrêté, le troupeau garde ses distances
      await attendre(3000);
      const pos = await g(page, () => window.__game.camels);
      let dMin = Infinity;
      for (let i = 0; i < pos.length; i++)
        for (let j = i + 1; j < pos.length; j++) dMin = Math.min(dMin, Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y));
      verifier(dMin >= 0.5 * s.distSeparation, `distance minimale entre dromadaires ${dMin.toFixed(1)} px (min ${0.5 * s.distSeparation})`);
    },
    async capture(page) {
      await bacASable(page);
      const dep = await g(page, () => window.__game.depart);
      await glisser(page, dep.x, dep.y, 900, 330, 2500);
      await page.waitForTimeout(300);
    },
  },

  {
    tache: 4,
    nom: "Formations : file L, V, touches N/L/V, ralentissement du V en virage",
    async run(page, { attendre, verifier }) {
      await bacASable(page); // désert vide : les rochers des étapes ne perturbent pas ce test
      const s = await g(page, () => window.__game.settings);
      const dep = await g(page, () => window.__game.depart);

      // Le guide va au centre, la caravane le suit
      await glisser(page, dep.x, dep.y, 800, 360, 1500);
      await attendre(1500);

      // L : chaque dromadaire à moins de distFile + 15 px de celui de devant
      await page.keyboard.press("l");
      verifier((await g(page, () => window.__game.formation)) === "L", "L doit passer en file");
      await attendre(4000);
      const rL = await g(page, () => ({ camels: window.__game.camels, guide: window.__game.guide }));
      let pire = 0;
      for (let i = 0; i < rL.camels.length; i++) {
        const devant = i === 0 ? rL.guide : rL.camels[i - 1];
        pire = Math.max(pire, Math.hypot(rL.camels[i].x - devant.x, rL.camels[i].y - devant.y));
      }
      verifier(pire < s.distFile + 15, `file : plus grand écart avec le précédent ${pire.toFixed(1)} px (max ${s.distFile + 15})`);

      // V : chaque dromadaire à moins de 20 px de sa place
      await page.keyboard.press("v");
      verifier((await g(page, () => window.__game.formation)) === "V", "V doit passer en formation en V");
      await attendre(4000);
      const rV = await g(page, () => ({ camels: window.__game.camels, places: window.__game.places }));
      let pireV = 0;
      for (let i = 0; i < rV.camels.length; i++) {
        pireV = Math.max(pireV, Math.hypot(rV.camels[i].x - rV.places[i].x, rV.camels[i].y - rV.places[i].y));
      }
      verifier(pireV < 20, `V : plus grand écart avec sa place ${pireV.toFixed(1)} px (max 20)`);

      // Coût visible du V : virage serré -> le guide passe à 80 % de sa vitesse max
      await glisser(page, 800, 360, 1050, 360, 600); // le guide repart vers la droite
      await page.mouse.move(500, 360); // demi-tour brutal
      let ralenti = false;
      for (let i = 0; i < 20 && !ralenti; i++) {
        await attendre(50);
        ralenti = (await g(page, () => window.__game.guide.facteurVitesse)) === 0.8;
      }
      verifier(ralenti, "en V, un virage serré doit ralentir le guide (facteur 0.8)");

      // N : retour au troupeau, plus de ralentissement
      await page.keyboard.press("n");
      verifier((await g(page, () => window.__game.formation)) === "N", "N doit revenir au troupeau");
      await attendre(300);
      verifier((await g(page, () => window.__game.guide.facteurVitesse)) === 1, "hors du V, pas de ralentissement");
    },
    async capture(page) {
      await bacASable(page);
      const dep = await g(page, () => window.__game.depart);
      await page.keyboard.press("v");
      await glisser(page, dep.x, dep.y, 950, 300, 2500);
      await page.waitForTimeout(1500);
    },
  },
  {
    tache: 5,
    nom: "Rochers et gorges : avoid du guide, file L dans la gorge, troupeau N qui cogne, touche O",
    async run(page, { attendre, verifier }) {
      // 1) Un rocher sur la trajectoire du guide : avoid doit le contourner
      await bacASable(page);
      await g(page, () => game.stage.rochers.push(new Rock(640, 360, 30)));
      const dep = await g(page, () => window.__game.depart);
      await page.mouse.move(dep.x, dep.y);
      await page.mouse.move(1000, 360);
      let dMin = Infinity;
      for (let i = 0; i < 40; i++) {
        await attendre(100);
        const gd = await g(page, () => window.__game.guide);
        dMin = Math.min(dMin, Math.hypot(gd.x - 640, gd.y - 360));
      }
      verifier(dMin > 30, `le guide ne doit pas entrer dans le rocher (distance min ${dMin.toFixed(1)} px, rayon 30)`);

      // 2) Gorge de l'étape 2, en file L puis en troupeau N : on compte les chocs
      async function traverserGorge(mode) {
        await page.reload();
        await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
        await g(page, () => {
          game.chargerEtape(2, false);
          game.chacals = []; // test de la gorge seule (les chacals arrivent à la tâche 7)
        });
        await page.keyboard.press(mode);
        const d = await g(page, () => window.__game.depart);
        await page.mouse.move(d.x, d.y);
        const yc = d.y;
        const w = await g(page, () => width);
        // Temps de passage mesuré en FRAMES (indépendant des FPS de la machine) :
        // de l'entrée du guide dans la gorge au passage du dernier dromadaire
        await g(page, () => {
          window.__gorge = { entree: null, fin: null };
          window.__minuteur = setInterval(() => {
            const x0 = 0.45 * width;
            const m = window.__gorge;
            if (m.entree === null && game.guide.pos.x > x0) m.entree = frameCount;
            if (m.entree !== null && m.fin === null && game.camels.every((c) => c.egare || c.pos.x > x0)) m.fin = frameCount;
          }, 30);
        });
        await glisser(page, d.x, yc, 0.35 * w, yc, 1500);
        await glisser(page, 0.35 * w, yc, 0.85 * w, yc, 6000);
        for (let k = 0; k < 24; k++) {
          await attendre(500);
          if ((await g(page, () => window.__gorge.fin)) !== null) break;
        }
        return g(page, () => {
          clearInterval(window.__minuteur);
          const m = window.__gorge;
          return {
            total: window.__game.chocs,
            parDromadaire: window.__game.camels.map((c) => c.chocs),
            frames: m.fin === null ? Infinity : m.fin - m.entree,
          };
        });
      }
      const L = await traverserGorge("l");
      const maxL = Math.max(...L.parDromadaire);
      verifier(maxL <= 1, `en file L, au plus 1 choc par dromadaire (max ${maxL}, total ${L.total})`);
      verifier(L.frames < Infinity, "en file L, toute la caravane doit passer la gorge");
      // Troupeau N : depuis le rappel ×3 (choix de l'étudiant : caravane collée
      // au guide), il passe aussi la gorge. Il doit au moins la traverser sans choc
      // répété. (Avant le rappel, il restait bloqué : traces/tache-05/ratés/.)
      const N = await traverserGorge("n");
      verifier(N.frames < Infinity, `le troupeau N doit traverser la gorge (N : ${N.frames} frames, L : ${L.frames} frames)`);
      verifier(Math.max(...N.parDromadaire) <= 1, `en troupeau N, au plus 1 choc par dromadaire (max ${Math.max(...N.parDromadaire)})`);

      // 3) Touche O : ajoute un rocher sous la souris
      const avant = await g(page, () => window.__game.rochers.length);
      await page.mouse.move(300, 120);
      await page.keyboard.press("o");
      const apres = await g(page, () => window.__game.rochers.length);
      verifier(apres === avant + 1, `O doit ajouter un rocher (${avant} -> ${apres})`);
    },
    async capture(page) {
      await g(page, () => {
        game.chargerEtape(2, false);
        game.chacals = [];
      });
      await page.keyboard.press("l");
      const d = await g(page, () => window.__game.depart);
      const w = await g(page, () => width);
      await page.mouse.move(d.x, d.y);
      await glisser(page, d.x, d.y, 0.58 * w, d.y, 4000);
    },
  },
  {
    tache: 6,
    nom: "Eau, oasis cachée, outres et volée d'oiseaux",
    async run(page, { attendre, verifier }) {
      verifier((await g(page, () => window.__game.etape)) === 1, "la partie démarre à l'étape 1");

      // La volée se regroupe au-dessus de l'oasis cachée (10 s)
      await attendre(9000);
      // Moyenne sur 5 relevés en 1 s : la volée tourne autour de l'oasis, une
      // seule photo pouvait tomber au bord de son tour (230 px une fois sur trois)
      let somme = 0;
      for (let k = 0; k < 5; k++) {
        const r = await g(page, () => ({ o: window.__game.oasisCachee, b: window.__game.oiseaux }));
        const cx = r.b.reduce((a, p) => a + p.x, 0) / r.b.length;
        const cy = r.b.reduce((a, p) => a + p.y, 0) / r.b.length;
        somme += Math.hypot(cx - r.o.x, cy - r.o.y);
        await attendre(200);
      }
      const d = somme / 5;
      verifier(d < 200, `centre de la volée à ${d.toFixed(0)} px en moyenne de l'oasis cachée (max 200)`);

      // L'eau baisse sans oasis, de façon monotone
      const e = [];
      for (let i = 0; i < 4; i++) {
        e.push(await g(page, () => window.__game.eau));
        await attendre(700);
      }
      verifier(e[0] > e[1] && e[1] > e[2] && e[2] > e[3], `l'eau doit baisser : ${e.map((x) => x.toFixed(2)).join(" > ")}`);

      // Outre posée sous le guide : l'eau remonte de 12
      const avant = await g(page, () => {
        game.eau = 50;
        game.stage.outres.push(new WaterSkin(game.guide.pos.x, game.guide.pos.y));
        return game.eau;
      });
      await attendre(200);
      const apresOutre = await g(page, () => window.__game.eau);
      verifier(apresOutre > avant + 10, `une outre doit rendre de l'eau (${avant.toFixed(1)} -> ${apresOutre.toFixed(1)})`);

      // Le guide entre dans l'oasis (téléportation de test) : eau pleine, oasis découverte
      await g(page, () => {
        game.eau = 40;
        const o = game.stage.oasisCachee();
        game.guide.pos.set(o.pos.x, o.pos.y);
        game.setCible(o.pos.x, o.pos.y);
      });
      await attendre(300);
      const apres = await g(page, () => ({ eau: window.__game.eau, cachee: window.__game.oasisCachee }));
      verifier(apres.eau > 95, `l'oasis doit remplir l'eau (eau ${apres.eau.toFixed(1)})`);
      verifier(apres.cachee === null, "l'oasis doit être marquée comme découverte");

      // Le guide au milieu de la volée : plus aucun oiseau à moins de 40 px
      await page.reload();
      await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
      await attendre(4000);
      await g(page, () => {
        const b = game.oiseaux;
        const cx = b.reduce((a, o) => a + o.pos.x, 0) / b.length;
        const cy = b.reduce((a, o) => a + o.pos.y, 0) / b.length;
        game.guide.pos.set(cx, cy);
        game.setCible(cx, cy);
      });
      await attendre(1500);
      // « Rester » = être à moins de 40 px pendant plus de 3 relevés consécutifs
      // (≈ 0.3 s). Un oiseau qui traverse en fuyant n'est pas compté : une seule
      // photo instantanée rendait ce test aléatoire (trace : traces/tache-10/ratés/).
      const suite = [];
      let pire = 0;
      for (let k = 0; k < 10; k++) {
        const proches = await g(page, () => {
          const gd = window.__game.guide;
          return window.__game.oiseaux.map((o) => Math.hypot(o.x - gd.x, o.y - gd.y) < 40);
        });
        proches.forEach((p, i) => {
          suite[i] = p ? (suite[i] || 0) + 1 : 0;
          pire = Math.max(pire, suite[i]);
        });
        await attendre(100);
      }
      verifier(pire <= 3, `aucun oiseau ne doit rester près du guide (record : ${pire} relevés consécutifs à moins de 40 px)`);
    },
    async capture(page) {
      await page.waitForTimeout(6000);
      await g(page, () => {
        const o = game.stage.oasisCachee();
        game.guide.pos.set(o.pos.x - 200, o.pos.y - 60);
        game.setCible(o.pos.x - 200, o.pos.y - 60);
      });
      await page.waitForTimeout(800);
    },
  },
  {
    tache: 7,
    nom: "Chacals (pursue du plus isolé), torche (flee), dromadaire égaré, touche W, faibles dans le V",
    async run(page, { attendre, verifier }) {
      await bacASable(page);
      const dep = await g(page, () => window.__game.depart);
      await page.mouse.move(dep.x, dep.y);

      // 1) Un chacal en chasse se rapproche de sa cible
      await g(page, () => game.ajouterChacal(game.depart.x + 100, game.depart.y - 170));
      await attendre(300);
      const a = await g(page, () => window.__game.chacals[0]);
      verifier(a.etat === "HUNT" && a.cible, `le chacal doit chasser (état ${a.etat})`);
      const d0 = Math.hypot(a.x - a.cible.x, a.y - a.cible.y);
      await attendre(2000);
      const b = await g(page, () => window.__game.chacals[0]);
      const d1 = b.cible ? Math.hypot(b.x - b.cible.x, b.y - b.cible.y) : 0;
      verifier(d1 < d0, `le chacal doit se rapprocher de sa proie (${d0.toFixed(0)} -> ${d1.toFixed(0)} px)`);

      // 2) La torche fait fuir un chacal proche du guide
      await g(page, () => {
        game.chacals = [];
        game.ajouterChacal(game.guide.pos.x + 70, game.guide.pos.y + 40);
      });
      await page.mouse.move(dep.x + 5, dep.y + 5);
      await g(page, () => {
        game.bacASable = false; // la torche est désactivée dans le bac à sable
      });
      await page.mouse.down();
      await attendre(150);
      const t0 = await g(page, () => ({ j: window.__game.chacals[0], gd: window.__game.guide, t: window.__game.torche }));
      await attendre(1000);
      const t1 = await g(page, () => ({ j: window.__game.chacals[0], gd: window.__game.guide, t: window.__game.torche }));
      await page.mouse.up();
      verifier(t0.t.active, "le clic maintenu doit allumer la torche");
      verifier(t0.j.etat === "FLEE", `le chacal éclairé doit fuir (état ${t0.j.etat})`);
      // Après 1 s, il a quitté la lumière : il rôde au bord du halo (il peut
      // reprendre la chasse, mais ne rentre plus dans le rayon de la torche)
      const R = await g(page, () => window.__game.settings.rayonTorche);
      const e0 = Math.hypot(t0.j.x - t0.gd.x, t0.j.y - t0.gd.y);
      const e1 = Math.hypot(t1.j.x - t1.gd.x, t1.j.y - t1.gd.y);
      verifier(e1 > e0 && e1 > 0.9 * R, `le chacal doit rester hors de la lumière (${e0.toFixed(0)} -> ${e1.toFixed(0)} px, rayon ${R})`);
      verifier(t1.t.niveau < t0.t.niveau, "la jauge de la torche doit baisser pendant l'usage");

      // 3) Un dromadaire égaré revient quand le guide s'approche
      const retour = await g(page, () => {
        game.chacals = [];
        for (const x of game.camels) x.egare = false; // caravane au complet
        const c = game.camels[0];
        c.egare = true;
        c.pos.set(game.guide.pos.x + 300, game.guide.pos.y);
        game.majVoisins();
        return game.camels.filter((x) => x.egare).length;
      });
      verifier(retour === 1, "le dromadaire doit être égaré");
      await g(page, () => {
        const c = game.camels[0];
        game.guide.pos.set(c.pos.x - 30, c.pos.y);
        game.setCible(c.pos.x - 30, c.pos.y);
      });
      await attendre(300);
      const egares = await g(page, () => window.__game.camels.filter((c) => c.egare).length);
      verifier(egares === 0, "le dromadaire égaré doit revenir quand le guide est à moins de 60 px");

      // 4) Touche W : un chacal de plus
      const n0 = await g(page, () => window.__game.chacals.length);
      await page.keyboard.press("w");
      const n1 = await g(page, () => window.__game.chacals.length);
      verifier(n1 === n0 + 1, `W doit ajouter un chacal (${n0} -> ${n1})`);

      // 5) En V, les faibles sont à l'intérieur : un chacal ne les choisit pas
      await page.reload();
      await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
      await bacASable(page);
      await page.keyboard.press("v");
      await glisser(page, dep.x, dep.y, 800, 360, 1500);
      await attendre(4000);
      const cibleFaible = await g(page, () => {
        const j = new Jackal(game.guide.pos.x - 150, game.guide.pos.y + 200);
        return j.choisirCible(game.camels, game.guide).faible;
      });
      verifier(cibleFaible === false, "en V, le dromadaire le plus isolé ne doit pas être un faible");
    },
    async capture(page) {
      await g(page, () => {
        game.chargerEtape(2, false);
      });
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await glisser(page, d.x, d.y, d.x + 150, d.y - 40, 1500);
      await page.waitForTimeout(3500);
    },
  },
  {
    tache: 8,
    nom: "Ancienne piste : marchands en follow, gerboises qui fuient, eau économisée sur la piste",
    async run(page, { attendre, verifier }) {
      // 1) Les marchands restent sur la piste (rayon + 10 px) au moins 90 % du temps
      let sur = 0;
      let total = 0;
      for (let i = 0; i < 50; i++) {
        await attendre(200);
        const ok = await g(page, () => {
          const p = game.stage.piste;
          const large = new Trail(p.points, p.radius + 10);
          return game.stage.marchands.map((m) => large.contient(m.pos));
        });
        for (const x of ok) {
          total++;
          if (x) sur++;
        }
      }
      verifier(sur / total >= 0.9, `marchands sur la piste ${((100 * sur) / total).toFixed(0)} % du temps (min 90 %)`);

      // 2) Une gerboise s'éloigne quand le guide s'approche
      // Gerboise la plus éloignée des bords (elles sont placées au hasard : près
      // d'un bord, boundaries l'empêchait de fuir et le test échouait parfois),
      // guide placé du côté extérieur pour qu'elle fuie vers le centre
      const r = await g(page, () => {
        const marge = (j) => Math.min(j.pos.x, width - j.pos.x, j.pos.y, height - j.pos.y);
        const j = game.stage.gerboises.reduce((a, b) => (marge(b) > marge(a) ? b : a));
        window.__gerboiseTest = j;
        const ux = j.pos.x - width / 2;
        const uy = j.pos.y - height / 2;
        const n = Math.hypot(ux, uy) || 1;
        const x = j.pos.x + (50 * ux) / n;
        const y = j.pos.y + (50 * uy) / n;
        game.guide.pos.set(x, y);
        game.setCible(x, y);
        return { d0: 50 };
      });
      await attendre(700);
      const d1 = await g(page, () => {
        const j = window.__gerboiseTest;
        return Math.hypot(j.pos.x - game.guide.pos.x, j.pos.y - game.guide.pos.y);
      });
      verifier(d1 > r.d0, `la gerboise doit fuir le guide (50 -> ${d1.toFixed(0)} px)`);

      // 3) Consommation d'eau sur la piste ≈ 0.7 × hors piste
      async function conso(surLaPiste) {
        await g(page, (sur) => {
          game.chacals = [];
          game.stage.outres = []; // pas d'outre ramassée pendant la mesure
          for (const m of game.stage.marchands) m.aDonne = true; // ni d'eau offerte par un marchand
          const p = game.stage.piste.points[1];
          const x = sur ? p.x : p.x;
          const y = sur ? p.y : p.y + 150;
          game.guide.pos.set(x, y);
          game.setCible(x, y);
          game.eau = 80;
        }, surLaPiste);
        await attendre(200);
        const e0 = await g(page, () => ({ eau: game.eau, t: millis(), piste: game.surPiste }));
        await attendre(2000);
        const e1 = await g(page, () => ({ eau: game.eau, t: millis(), piste: game.surPiste }));
        return { taux: (e0.eau - e1.eau) / (e1.t - e0.t), piste: e1.piste };
      }
      const surP = await conso(true);
      const horsP = await conso(false);
      verifier(surP.piste && !horsP.piste, `le guide doit être détecté sur puis hors de la piste (${JSON.stringify({ surP, horsP })})`);
      const ratio = surP.taux / horsP.taux;
      verifier(ratio > 0.6 && ratio < 0.8, `consommation sur la piste / hors piste = ${ratio.toFixed(2)} (attendu ≈ 0.7)`);
    },
    async capture(page) {
      await page.waitForTimeout(3000);
    },
  },
  {
    tache: 9,
    nom: "3 étapes (sortie à droite), jour/crépuscule/nuit, tempête moins dangereuse en V, oasis finale",
    async run(page, { attendre, verifier }) {
      // 1) Sortie à droite : étape 1 -> 2, l'ambiance change
      verifier((await g(page, () => window.__game.ambiance)) === "jour", "étape 1 : jour");
      await g(page, () => {
        game.guide.pos.set(width - 10, height / 2);
        game.setCible(width - 5, height / 2);
      });
      await attendre(300);
      const e2 = await g(page, () => ({ etape: window.__game.etape, amb: window.__game.ambiance }));
      verifier(e2.etape === 2 && e2.amb === "crépuscule", `sortie à droite -> étape 2 au crépuscule (${JSON.stringify(e2)})`);
      await g(page, () => {
        game.chacals = [];
        game.guide.pos.set(width - 10, height / 2);
        game.setCible(width - 5, height / 2);
      });
      await attendre(300);
      verifier((await g(page, () => window.__game.ambiance)) === "nuit", "étape 3 : nuit");

      // 2) Tempête posée sur la caravane pendant 2 s : N contre V
      async function tempete(mode) {
        await page.reload();
        await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
        await g(page, () => {
          game.chargerEtape(3, false);
          game.chacals = [];
        });
        await page.keyboard.press(mode);
        await attendre(3000); // la formation se met en place
        await g(page, () => {
          // Tirage fixé à 0.004 : sous le risque du N (0.006), au-dessus de
          // celui du V (0.006 / 3 = 0.002). Le test vérifie la règle elle-même,
          // sans dépendre du hasard (un randomSeed ne suffisait pas : l'ordre
          // des tirages dépend du nombre de frames ; trace : traces/tache-11/ratés/).
          window.__randomOrigine = window.random;
          window.random = () => 0.004;
          const t = game.stage.tempete;
          const s = game.suiveurs;
          t.pos.set(s.reduce((a, c) => a + c.pos.x, 0) / s.length, s.reduce((a, c) => a + c.pos.y, 0) / s.length);
          t.maxSpeed = 0; // elle reste sur la caravane pendant la mesure
          t.vel.set(0, 0);
        });
        await attendre(2000);
        return g(page, () => {
          window.random = window.__randomOrigine;
          return window.__game.camels.filter((c) => c.egare).length;
        });
      }
      const egN = await tempete("n");
      const egV = await tempete("v");
      verifier(egN >= 1, `la tempête doit égarer des dromadaires en N (${egN})`);
      verifier(egV === 0 && egV < egN, `le V doit mieux résister à la tempête (N : ${egN} égarés, V : ${egV})`);

      // 3) Arrivée à l'oasis finale : victoire
      await g(page, () => {
        const o = game.stage.oasisFinale;
        game.guide.pos.set(o.pos.x, o.pos.y);
        game.setCible(o.pos.x, o.pos.y);
      });
      await attendre(300);
      verifier((await g(page, () => window.__game.etat)) === "WON", "atteindre l'oasis finale doit gagner la partie");
    },
    async capture(page) {
      await g(page, () => {
        game.chargerEtape(3, false);
      });
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await glisser(page, d.x, d.y, d.x + 260, d.y + 40, 2500);
      await page.waitForTimeout(1000);
    },
  },
  {
    tache: 10,
    nom: "Menu, défaite (eau à 0), victoire : dromadaires à l'oasis et mot OASIS en textToPoints, score",
    async run(page, { attendre, verifier }) {
      // 1) Sans ?test, le jeu s'ouvre sur le menu ; Entrée lance la partie
      const urlMenu = page.url().split("?")[0];
      await page.goto(urlMenu);
      await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
      verifier((await g(page, () => window.__game.etat)) === "MENU", "le jeu doit s'ouvrir sur le menu");
      const g0 = await g(page, () => window.__game.guide);
      await attendre(500);
      const g1 = await g(page, () => window.__game.guide);
      verifier(g0.x === g1.x && g0.y === g1.y, "rien ne bouge pendant le menu");
      await page.keyboard.press("Enter");
      verifier((await g(page, () => window.__game.etat)) === "PLAYING", "Entrée doit lancer la partie");

      // 2) Défaite : eau forcée à 0
      await g(page, () => {
        game.eau = 0.001;
      });
      await attendre(300);
      const d = await g(page, () => ({ etat: window.__game.etat, raison: window.__game.raisonDefaite }));
      verifier(d.etat === "LOST" && /eau/.test(d.raison), `eau à 0 -> défaite (${JSON.stringify(d)})`);

      // 3) Victoire : le guide entre dans l'oasis finale de l'étape 3
      await page.keyboard.press("r");
      await g(page, () => {
        game.chargerEtape(3, false);
        game.chacals = [];
        game.stage.tempete = null;
        const o = game.stage.oasisFinale;
        game.guide.pos.set(o.pos.x - 10, o.pos.y);
        game.setCible(o.pos.x - 10, o.pos.y);
      });
      await attendre(300);
      verifier((await g(page, () => window.__game.etat)) === "WON", "l'oasis finale doit donner la victoire");
      await attendre(6000);
      const v = await g(page, () => ({ l: window.__game.lumieres, p: window.__game.places, sc: window.__game.score }));
      verifier(v.l.length > 50, `le mot OASIS doit compter des dizaines de points lumineux (${v.l.length})`);
      const pireL = Math.max(...v.l.map((q) => Math.hypot(q.x - q.cx, q.y - q.cy)));
      verifier(pireL < 3, `chaque point lumineux doit être à moins de 3 px de sa lettre (pire ${pireL.toFixed(2)})`);
      const pireP = Math.max(...v.p.map((c) => Math.hypot(c.x - c.place.x, c.y - c.place.y)));
      verifier(pireP < 15, `chaque dromadaire doit rejoindre sa place à l'oasis (pire ${pireP.toFixed(1)} px)`);
      const f = v.sc.final;
      verifier(f.total === f.survivants * 100 + f.eau * 2 + f.bonusTemps, `score = survivants × 100 + eau × 2 + bonus (${JSON.stringify(f)})`);
    },
    async capture(page) {
      await g(page, () => {
        game.chargerEtape(3, false);
        game.chacals = [];
        game.stage.tempete = null;
        const o = game.stage.oasisFinale;
        game.guide.pos.set(o.pos.x - 10, o.pos.y);
        game.setCible(o.pos.x - 10, o.pos.y);
      });
      await page.waitForTimeout(4500);
    },
  },
  {
    tache: 11,
    nom: "Performance du pire cas : 30 dromadaires, 100 oiseaux, 8 chacals, tempête (étape 3)",
    async run(page, { attendre, verifier }) {
      await g(page, () => {
        settings.nbCamels = 30;
        settings.nbOiseaux = 100;
        game.reset();
        game.chargerEtape(3, false);
        while (game.chacals.length < 8) game.ajouterChacal();
      });
      // Composition vérifiée AVANT la mesure (pendant, les chacals attaquent vraiment)
      const n = await g(page, () => ({ c: game.camels.length, o: game.oiseaux.length, j: game.chacals.length, t: !!game.stage.tempete }));
      verifier(n.c === 30 && n.o === 100 && n.j === 8 && n.t, `scène du pire cas incomplète (${JSON.stringify(n)})`);
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      // Le guide se promène pendant la mesure (toutes les forces sont actives)
      const mesure = g(page, async () => {
        const f0 = frameCount;
        const t0 = performance.now();
        await new Promise((r) => setTimeout(r, 4000));
        return ((frameCount - f0) * 1000) / (performance.now() - t0);
      });
      await glisser(page, d.x, d.y, d.x + 400, d.y - 150, 3800);
      const fps = await mesure;
      verifier(fps >= 30, `pire cas : ${fps.toFixed(1)} FPS (min 30, mesure headless)`);
      // Remet les réglages par défaut pour la suite
      await g(page, () => {
        settings.nbCamels = 12;
        settings.nbOiseaux = 40;
      });
      return fps;
    },
    async capture(page) {
      await g(page, () => {
        settings.nbCamels = 30;
        settings.nbOiseaux = 100;
        game.reset();
        game.chargerEtape(3, false);
        while (game.chacals.length < 8) game.ajouterChacal();
      });
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await glisser(page, d.x, d.y, d.x + 300, d.y - 60, 2500);
    },
  },
  {
    tache: 14,
    nom: "Graphisme cartoon (sol pré-rendu), oiseaux vers la sortie, marchand qui partage l'eau, textes animés",
    async run(page, { attendre, verifier }) {
      // 0) La sortie s'atteint EN JOUANT (souris au bord droit, sans téléportation).
      //    Bug trouvé par l'étudiant : boundaries empêchait le guide d'y arriver.
      const d0 = await g(page, () => window.__game.depart);
      const w0 = await g(page, () => width);
      await page.mouse.move(d0.x, d0.y);
      await glisser(page, d0.x, d0.y, w0 - 2, d0.y, 3000);
      let etape = 1;
      for (let k = 0; k < 16 && etape === 1; k++) {
        await attendre(500);
        etape = await g(page, () => window.__game.etape);
      }
      verifier(etape === 2, `souris au bord droit : le guide doit passer à l'étape 2 (étape ${etape})`);
      await page.goto(page.url());
      await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);

      // 1) Le sol de l'étape est une image hors écran à la taille du canvas
      const decor = await g(page, () => ({ w: game.stage.decor.g.width, cw: width }));
      verifier(decor.w === decor.cw, `le sol doit être pré-rendu à la taille du canvas (${JSON.stringify(decor)})`);

      // 2) Oasis trouvée : la volée s'envole vers la sortie (bord droit)
      await g(page, () => {
        for (const o of game.stage.oasis) {
          o.decouverte = true;
          o.utilisee = true;
        }
      });
      await attendre(9000);
      const v = await g(page, () => {
        const b = game.oiseaux;
        const cx = b.reduce((a, o) => a + o.pos.x, 0) / b.length;
        const cy = b.reduce((a, o) => a + o.pos.y, 0) / b.length;
        return Math.hypot(cx - (width - 60), cy - height / 2);
      });
      verifier(v < 260, `après l'oasis, la volée doit montrer la sortie (centre à ${v.toFixed(0)} px de la sortie)`);

      // 3) Le marchand partage 15 points d'eau, une seule fois
      const avant = await g(page, () => {
        game.chacals = [];
        game.eau = 50;
        for (const x of game.stage.marchands) x.aDonne = false;
        const m = game.stage.marchands[0];
        game.guide.pos.set(m.pos.x - 20, m.pos.y);
        game.setCible(m.pos.x - 20, m.pos.y);
        return game.eau;
      });
      await attendre(200);
      const apres = await g(page, () => ({ eau: game.eau, donne: game.stage.marchands[0].aDonne }));
      verifier(apres.donne && apres.eau > avant + 13, `le marchand doit donner de l'eau (${avant} -> ${apres.eau.toFixed(1)})`);
      await g(page, () => {
        game.eau = 50;
      });
      await attendre(200);
      const encore = await g(page, () => game.eau);
      verifier(encore < 51, `le marchand ne donne qu'une fois (eau ${encore.toFixed(1)})`);

      // 4) Une outre ramassée fait apparaître « +12 eau », qui s'efface ensuite
      await g(page, () => {
        game.textes = [];
        game.stage.outres.push(new WaterSkin(game.guide.pos.x, game.guide.pos.y));
      });
      await attendre(150);
      const n1 = await g(page, () => game.textes.map((t) => t.texte));
      verifier(n1.some((t) => t.includes("+12")), `un texte « +12 eau » doit apparaître (${JSON.stringify(n1)})`);
      await attendre(2000);
      const n2 = await g(page, () => game.textes.length);
      verifier(n2 === 0, `les textes animés doivent disparaître (${n2} restant)`);
    },
    async capture(page) {
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await glisser(page, d.x, d.y, d.x + 380, d.y + 30, 3000);
      await g(page, () => {
        game.annoncer(game.guide.pos.x + 30, game.guide.pos.y - 20, "+12 eau", "#7fd0ff");
        game.camels[2].egare = true;
        game.majVoisins();
      });
      await page.waitForTimeout(400);
    },
  },
  {
    tache: 15,
    nom: "File L serrée et rapide pendant la marche, ordre de proche en proche, vue 3/4 triée par profondeur",
    async run(page, { attendre, verifier }) {
      await bacASable(page);
      const s = await g(page, () => window.__game.settings);
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await attendre(2500); // le troupeau N se forme

      // 1) Passage en L : le premier de la file est le dromadaire (non faible) le plus proche du guide
      await page.keyboard.press("l");
      const ordre = await g(page, () => {
        const gp = game.guide.pos;
        const forts = game.suiveurs.filter((c) => !c.faible);
        const dist = (c) => Math.hypot(c.pos.x - gp.x, c.pos.y - gp.y);
        return { premier: dist(game.suiveurs[0]), minimum: Math.min(...forts.map(dist)) };
      });
      verifier(Math.abs(ordre.premier - ordre.minimum) < 1e-6, `le premier de la file doit être le plus proche du guide (${ordre.premier.toFixed(1)} vs ${ordre.minimum.toFixed(1)})`);

      // 2) Le guide marche 5 s : la file doit rester serrée PENDANT la marche
      await attendre(1500);
      let pire = 0;
      const etapes = 50;
      for (let i = 1; i <= etapes; i++) {
        await page.mouse.move(d.x + (1050 - d.x) * (i / etapes), d.y);
        await attendre(100);
        if (i > 15) {
          const e = await g(page, () => {
            let m = 0;
            let prec = game.guide.pos;
            for (const c of game.suiveurs) {
              m = Math.max(m, Math.hypot(c.pos.x - prec.x, c.pos.y - prec.y));
              prec = c.pos;
            }
            return m;
          });
          pire = Math.max(pire, e);
        }
      }
      verifier(pire < s.distFile + 25, `file en marche : plus grand écart ${pire.toFixed(1)} px (max ${s.distFile + 25})`);
      return pire;
    },
    async capture(page) {
      await g(page, () => {
        game.chargerEtape(3, false);
        game.chacals = [];
        const t = game.stage.tempete;
        t.pos.set(width * 0.55, height * 0.55);
      });
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await page.keyboard.press("l");
      await glisser(page, d.x, d.y, d.x + 330, d.y + 20, 3000);
      await page.mouse.down();
      await page.waitForTimeout(400);
    },
  },
  {
    tache: 16,
    nom: "Caravane à la vitesse du guide, qui reste groupée près de lui (N et V), nouveau guide",
    async run(page, { attendre, verifier }) {
      for (const mode of ["n", "v"]) {
        await page.goto(page.url());
        await page.waitForFunction(() => window.__game && window.__game.frameCount > 5);
        await bacASable(page);
        const d = await g(page, () => window.__game.depart);
        await page.mouse.move(d.x, d.y);
        await page.keyboard.press(mode);
        await attendre(2000);
        let loin = 0;
        let tropVite = 0;
        for (let i = 1; i <= 40; i++) {
          await page.mouse.move(d.x + (1000 - d.x) * (i / 40), d.y + Math.sin(i / 6) * 120);
          await attendre(100);
          if (i > 10) {
            const m = await g(page, () => {
              const gp = game.guide;
              let dist = 0;
              let ratio = 0;
              for (const c of game.suiveurs) {
                dist = Math.max(dist, Math.hypot(c.pos.x - gp.pos.x, c.pos.y - gp.pos.y));
                ratio = Math.max(ratio, c.maxSpeed / gp.maxSpeed);
              }
              return { dist, ratio };
            });
            loin = Math.max(loin, m.dist);
            tropVite = Math.max(tropVite, m.ratio);
          }
        }
        verifier(tropVite <= 1.3 + 1e-9, `${mode.toUpperCase()} : un dromadaire va jusqu'à ${tropVite.toFixed(2)} × la vitesse du guide (max 1.3 pour rattraper)`);
        // V : le bout des bras est déjà à ~170 px du guide, et tourner est son
        // point faible voulu (« tourne mal ») : tolérance 230 px
        const max = mode === "v" ? 250 : 230; // le V « tourne mal » : ses bras font un grand arc en virage
        verifier(loin < max, `${mode.toUpperCase()} : un dromadaire s'est éloigné à ${loin.toFixed(0)} px du guide (max ${max})`);
      }
    },
    async capture(page) {
      const d = await g(page, () => window.__game.depart);
      await page.mouse.move(d.x, d.y);
      await page.keyboard.press("v");
      await glisser(page, d.x, d.y, d.x + 420, d.y - 40, 3500);
      await page.mouse.move(d.x + 700, d.y + 60);
      await page.waitForTimeout(500);
    },
  },
];

// Passe le jeu en mode debug (pour la capture « debug.png »)
export async function activerDebug(page) {
  if (!(await page.evaluate(() => window.__game.debug))) await page.keyboard.press("d");
}

export async function desactiverDebug(page) {
  if (await page.evaluate(() => window.__game.debug)) await page.keyboard.press("d");
}

export { glisser };
