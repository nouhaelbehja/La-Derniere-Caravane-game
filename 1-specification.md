# La Dernière Caravane — Spécification

Projet du cours « Steering behaviors / comportements réactifs » (M2 MIAGE IA2, Michel Buffa).
Référence algorithmique : `../reference-prof/common/vehicle.js` (classe `Vehicle` unifiée du prof, exemples 1 à 7)
et `../reference-prof/8-EvolutionarySteeringBehavior/` (ADN, clonage, mutation 0.01).

Statuts : `[DONE]`, `[CURRENT]`, `[TODO]` à la fin du titre de chaque tâche.

Règle permanente : `README.md` est écrit par l'étudiant. Aucune IA ni aucun script ne le modifie.

---

## Conventions communes à toutes les tâches

- Pipeline de chaque `Vehicle` à chaque frame : `applyBehaviors()` → `applyForce()` → `update()` → `edges()` → `show()`.
- Un comportement retourne un `p5.Vector` limité à `maxForce` et n'appelle jamais `applyForce()`.
- La machine à états (jeu, formation, chacals) choisit seulement les comportements actifs et leurs poids.
- Les recherches de plus proche voisin et les tests de rayon utilisent des distances au carré.
- Les valeurs des sliders sont mises en cache dans un objet `settings`. `draw()` ne lit jamais le DOM.
- Critères de test communs, vérifiés par `npm run verify` après chaque tâche :
  - `node --check` passe sur tous les `.js` et `.mjs` ;
  - aucune erreur console, aucune exception, aucun fichier en 404 ;
  - FPS mesurés ≥ 30 (on précise si la mesure vient du mode headless) ;
  - deux captures (normale et debug) dans `traces/tache-NN/`, ouvertes et vérifiées ;
  - les scénarios des tâches précédentes passent encore (pas de régression).

---

## Tâche 1 — Structure, fichiers IA, docs, `Vehicle` du prof, outil de test [DONE]

**Objectif.** Créer un squelette de projet qui se charge sans erreur et un outil de vérification automatique.

**Contenu.**
- `index.html` charge dans cet ordre : `libraries/p5.min.js` (v1.7.0, copiée du repo du prof) → `vehicle.js` → `sketch.js`.
- `vehicle.js` : copie de `common/vehicle.js` du prof. Chaque modification est signalée par un commentaire
  `// MODIF (raison)`. Le tableau de correspondance est en annexe.
- `sketch.js` minimal : canvas plein écran, fond sable, un `Vehicle` de démonstration en `wander`.
- `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md` : ils renvoient vers `ARCHITECTURE.md`,
  `P5JS_BEST_PRACTICES.md`, `HANDOFF.md` et `README.md`. Ils contiennent la règle sur `README.md`.
- `ARCHITECTURE.md` et `P5JS_BEST_PRACTICES.md` : adaptés de ceux du prof, sans les consignes de mise à jour du README.
- `HANDOFF.md` (passation #1), `NOTES_POUR_README.md` (faits bruts), `README.md` vide.
- `package.json` (dev uniquement), `tools/verify.mjs`, `.gitignore` (`node_modules/`), `git init` et premier commit local.

**`tools/verify.mjs`.**
- Il démarre ou réutilise un serveur statique local.
- Il ouvre le jeu avec Playwright. Il utilise Edge en priorité (`channel: "msedge"`), sinon Chromium.
- Il échoue en cas d'erreur console, d'exception de page ou de requête en 404.
- Il exécute un scénario par tâche : mouvements de souris, touches, puis lecture de faits via `window.__game`.
  `window.__game` est un objet de lecture exposé par `sketch.js`.
- Il mesure les FPS sur 3 s et enregistre `traces/tache-NN/normal.png` et `traces/tache-NN/debug.png`.

**Comportements.** `wander` (démonstration de chargement uniquement).

**Debug.** Touche `D` : cercle de wander, ligne pointillée, centre rouge, cible verte (rendu du prof).

**Critères de test.**
- `npm run verify` passe.
- `window.__game.vehicles.length === 1`.
- La position du véhicule change entre deux mesures espacées de 1 s.
- `Vehicle.debug` passe de `false` à `true` après la touche `D`.

---

## Tâche 2 — Guide en `arrive`, boucle de jeu minimale, debug, panneau [DONE]

**Objectif.** Le guide suit la souris et le jeu possède un état et une interface.

**Classes.**
- `Guide extends Vehicle` (`guide.js`) : `arrive(souris)` + `boundaries`.
- `Game` (`game.js`) : état `MENU` / `PLAYING` / `PAUSED` / `WON` / `LOST`.
- `Hud` (`hud.js`) : affichage canvas, pas un `Vehicle`, car il est fixe à l'écran et ne bouge jamais.
- `SettingsPanel` (`settingsPanel.js`) : panneau DOM.

**Poids.** arrive 1 pour le guide (seule force hors des bords), boundaries 3.

**Sliders.** Vitesse max du guide (1–10, pas 0.5, défaut 4), Force max du guide (0.05–1, pas 0.05, défaut 0.25),
Rayon de freinage (30–200, pas 10, défaut 100).

**Panneau.**
- Accordéon en haut, semi-transparent, replié par défaut.
- Chaque slider affiche libellé, curseur et valeur.
- Case « Mode Debug » synchronisée avec `D`.
- Un clic dans le panneau ne déclenche aucune action de jeu.

**HUD.** Eau, dromadaires vivants, torche, étape, formation, score. Les valeurs sont factices à ce stade.

**Touches.** `D`, `P` (pause), `R` (recommencer).

**Debug.** Zone de freinage, vecteur vitesse, cible souris.

**Critères de test.**
- La souris est placée en (600, 400) et y reste immobile pendant 3 s : le guide finit à moins de 5 px du point,
  avec une vitesse inférieure à 0.1.
- Avec `P`, la position du guide est figée.
- Avec `R`, l'état est réinitialisé.
- Un clic sur le panneau ne change aucun état de jeu.
- La case debug et `D` restent synchronisées.

---

## Tâche 3 — Troupeau : suivi de leader non naïf [DONE]

**Objectif.** Formation `N`, en troupeau derrière le guide.

**Classe.** `Camel extends Vehicle` (`camel.js`).

**Comportements de chaque dromadaire.**
- `arrive(pointDerrière)`, avec `pointDerrière = guide.pos − normalize(guide.vel) × distanceDerrière`.
- Si le dromadaire est dans le cercle devant le guide (centre `guide.pos + normalize(guide.vel) × distanceDerrière`,
  rayon réglable), il fait un `flee` du centre de ce cercle, prioritaire sur les autres forces (décision D2, voir en bas).
- `separate(dromadaires, distSéparation)`.

**Poids de départ (prof).** arrive 0.25, separate 0.5, evade du guide 1.5.

**Sliders.**
- Nombre de dromadaires (4–30, pas 1, défaut 12, appliqué à la nouvelle partie) ;
- Distance derrière le guide (20–150, pas 5, défaut 60) ;
- Rayon du cercle devant (20–150, pas 5, défaut 60) ;
- Distance de séparation (15–100, pas 5, défaut 40) ;
- Poids arrive (0–3, pas 0.05, défaut 0.25) ;
- Poids separate (0–5, pas 0.1, défaut 0.5) ;
- Poids evade du guide (0–5, pas 0.1, défaut 1.5).

**Debug.** Point derrière, cercle devant, rayon de séparation, comportements actifs au-dessus de chaque dromadaire.

**Critères de test.**
- Le guide se déplace 5 s en ligne droite.
- Le centre de masse du troupeau finit à moins de `distanceDerrière + 60` px du point derrière.
- Aucun dromadaire ne reste plus de 1 s dans le cercle devant.
- La distance minimale entre deux dromadaires reste au moins égale à 0.5 × la distance de séparation.

---

## Tâche 4 — File et formation en V, changement avec N, L, V [DONE]

**Objectif.** Trois formations commutables en temps réel.

**Comportements.**
- File `L` : `camel[i].arrive(camel[i−1].pos, distFile)`, et `camel[0]` suit le guide.
- V `V` : cibles décalées attachées au guide et tournées selon son cap. Le calcul reprend
  `CockroachLeader.getFormationSlot()` (3-Arrival). Chaque dromadaire fait un `arrive` sur sa cible, plus `separate`.

**Classe.** `Formation` (`formation.js`) : elle calcule les cibles et les poids actifs pour N, L et V. Ce n'est pas un `Vehicle`.

**Coûts visibles.** V : consommation d'eau ×1.3, vitesse max du guide ×0.8 en virage serré. Valeurs à équilibrer en tâche 11.

**Sliders.** Distance entre éléments de la file (10–60, pas 2, défaut 20).

**Debug.** Cibles de formation, liens de la file, formation active écrite dans le HUD.

**Critères de test.**
- `L` : chaque dromadaire est à moins de `distFile + 15` px de son prédécesseur après 4 s.
- `V` : chaque dromadaire est à moins de 20 px de sa cible après 4 s.
- `N`, `L`, `V` changent bien `game.formation`.
- Les tests de la tâche 3 passent encore en `N`.

---

## Tâche 5 — Rochers, gorges, `avoid`, `boundaries` [DONE]

**Objectif.** Un désert avec des obstacles. Les gorges font apparaître les risques des formations.

**Classe.** `Rock extends Vehicle` (`rock.js`), immobile : `vel (0,0)`, `maxSpeed 0`. Une gorge est formée de deux
rangées de rochers avec un passage étroit.

**Comportements.** `avoid(rochers)` sur le guide et sur tous les dromadaires, avec la version multi-rayons du prof.
`boundaries` sur le guide.

**Poids de départ (prof).** avoid 3, boundaries 3.

**Touches.** `O` ajoute un rocher sous la souris. `B` active le mode bac à sable, où `mouseDragged` peint des rochers.

**Sliders.** Poids avoid (0–10, pas 0.5, défaut 3).

**Debug.** ahead et ahead2, zone de danger, vecteur d'évitement (jaune).

**Critères de test.**
- Le guide traverse un champ de rochers placé sur sa trajectoire : aucune intersection guide/rocher (distance > r rocher).
- En `L`, la caravane passe la gorge de test avec au plus 1 contact rocher par dromadaire.
- En `N`, des contacts et des ralentissements sont mesurables (risque visible).
- `O` ajoute bien un rocher.

---

## Tâche 6 — Eau, oasis cachées, volée d'oiseaux [DONE]

**Objectif.** Ressource eau et lecture de la nature.

**Classes.**
- `Bird extends Vehicle` (`bird.js`) : `flock` (align 1.5, cohesion 1, separation 2, boundaries 10, avoid 15),
  plus un `seek` faible (0.3) vers l'oasis la plus proche, plus un `flee` du guide dans un rayon de 80 px.
- `Oasis extends Vehicle` (`oasis.js`) : immobile, invisible tant que le guide est à plus de 120 px.
- `WaterSkin extends Vehicle` (`waterSkin.js`) : outre à ramasser (décision Q5, voir en bas).

**Règles.**
- L'eau baisse avec le temps et le nombre de dromadaires.
- Atteindre une oasis remplit l'eau.
- Le troupeau ramasse les outres sur une zone plus large (rayon de ramassage de chaque dromadaire).

**Sliders.** Nombre d'oiseaux (10–100, pas 5, défaut 40), Rayon de perception des oiseaux (20–120, pas 5, défaut 50).

**Debug.** Rayon de perception, position de l'oasis cachée, vecteur `seek` des oiseaux.

**Critères de test.**
- Après 10 s, le centre de masse des oiseaux est à moins de 200 px de l'oasis la plus proche.
- L'eau décroît de façon monotone sans oasis.
- L'eau remonte quand le guide entre dans une oasis.
- Avec le guide placé au centre de la volée, aucun oiseau ne reste à moins de 40 px.

---

## Tâche 7 — Chacals, dromadaires égarés, torche [DONE]

**Objectif.** Menace et défense.

**Classe `Jackal extends Vehicle` (`jackal.js`).** Machine à états :
- `WANDER` : `wander` + `separate` (chacals) + `avoid` ;
- `HUNT` : `pursue(dromadaire le plus isolé, T)` + `separate` + `avoid`.
  Le plus isolé est celui dont la distance au carré au voisin le plus proche est la plus grande.
- `FLEE` : `flee(torche, rayon)`.

**Dromadaire égaré.** Il passe en état `LOST` : `wander` + `avoid` + `boundaries`. Il revient au troupeau si le guide
passe à moins de 60 px. Il est perdu définitivement si un chacal l'atteint (décision Q6, voir en bas).

**Torche.**
- Clic maintenu : les chacals dans le rayon fuient.
- La jauge baisse pendant l'usage et se recharge lentement.

**Dromadaires « faibles ».** 3 dromadaires faibles (plus lents, ciblés en priorité). La formation V les place à l'intérieur.

**Touche.** `W` ajoute un chacal errant.

**Sliders.** T de pursue (2–30, pas 1, défaut 10), Vitesse max des chacals (1–8, pas 0.5, défaut 3.5),
Rayon de la torche (40–250, pas 10, défaut 120).

**Debug.** Point prédit de `pursue`, cible choisie, état du chacal, rayon de la torche.

**Critères de test.**
- Un chacal en `HUNT` réduit sa distance à sa cible sur 2 s.
- Avec la torche active sur lui, sa distance à la torche augmente.
- Un dromadaire égaré revient (état `FOLLOW`) quand le guide s'approche.
- `W` ajoute un chacal.

---

## Tâche 8 — Ancienne piste (`follow`), marchands, gerboises [DONE]

**Classes.**
- `Trail` (`trail.js`) : chemin ouvert à plusieurs segments. Ce n'est pas un `Vehicle`, car le chemin est fixe et
  ne bouge jamais, comme `Path` chez le prof.
- `Merchant extends Vehicle` (`merchant.js`) : `follow(piste)` + `separate`.
- `Jerboa extends Vehicle` (`jerboa.js`) : `wander`, puis `flee` de la caravane à moins de 90 px.

**Règle.** Rester sur la piste (distance à la piste < rayon) réduit la consommation d'eau de 30 %.

**Poids de départ (prof).** followPath 2, separate 1.2.

**Debug.** Point prédit, projection, cible 25 px devant, rayon de la piste.

**Critères de test.**
- Un marchand reste à moins de `rayon + 10` px de la piste pendant 90 % du temps sur 10 s.
- Une gerboise s'éloigne quand le guide s'approche.
- La consommation d'eau mesurée sur la piste est environ 0.7 fois celle hors piste.

---

## Tâche 9 — Tempête, 3 étapes, jour et nuit [DONE]

**Tempête.** `Storm extends Vehicle` (`storm.js`) : grand obstacle mobile en `wander` lent.
- Les dromadaires y entrent avec un risque de devenir égarés.
- En V, le risque est divisé par 3.

**Étapes.**
1. Apprendre les formations (jour).
2. Gorges et chacals (crépuscule).
3. Nuit et tempête (halo de torche ; le reste de l'écran est assombri).

**Debug.** Rayon de la tempête, étape courante.

**Critères de test.**
- Le passage d'étape se déclenche à l'arrivée en zone de sortie.
- L'ambiance (couleur de fond) change à chaque étape.
- Des dromadaires deviennent égarés quand la tempête traverse le troupeau en N, et moins souvent en V.

---

## Tâche 10 — Menu, tutoriel, victoire, défaite, score, arrivée « OASIS » [DONE]

**Écrans.**
- Le menu explique le jeu en moins de 30 s de lecture.
- Le tutoriel est intégré à l'étape 1.

**Défaite.** Eau à 0 ou plus aucun dromadaire.

**Victoire.**
- Chaque dromadaire fait un `arrive` sur sa place à l'oasis.
- Des `Vehicle` lumineux forment « OASIS » avec `textToPoints`, comme `TexteAnime` dans 3-Arrival.

**Score.** survivants × 100 + eau restante × 2 + bonus de temps (formule à équilibrer).

**Critères de test.**
- Le scénario défaite (eau forcée à 0) affiche l'écran défaite.
- Le scénario victoire affiche « OASIS ».
- Les points lumineux arrivent à moins de 3 px de leur cible.
- Le score affiché est égal au calcul attendu.

---

## Tâche 11 — Équilibrage, performance, publication GitHub Pages [CURRENT]

**Contenu.**
- Réglage des poids en jouant.
- Une partie dure 3 à 5 minutes.
- Aucune formation n'est la meilleure partout.

**Performance.** Pire cas (30 dromadaires, 100 oiseaux, 8 chacals, tempête) : au moins 30 FPS.
Partitionnement spatial seulement si la mesure le justifie.

**Nettoyage.** Aucun `console.log`.

**Publication GitHub Pages.** Seulement avec ton accord, puis vérification à l'URL publique.

**Livrables à la fin.** Checklist des rubriques du README à rédiger, plan de tournage de 60 s.

---

## Tâche 12 — OPTIONNEL : `BehaviorManager` [TODO]

`add`, `remove`, `activate`, `deactivate`, `changeWeight`, `getBehavior`, `getSteeringForce`, sauvegarde JSON
et localStorage. Si tu l'acceptes, je propose de la faire avant la tâche 3.

## Tâche 13 — OPTIONNEL : les chacals apprennent [TODO]

ADN de l'exemple 8 : poids `pursue` et `separate`, rayon de perception. Clonage et mutation 0.01.
Les chacals qui survivent à une nuit transmettent leurs gènes. Règle de reproduction à valider.

---

## Annexe — Correspondance avec le code du prof

| Comportement | Fichier et méthode du prof | Usage dans le jeu | Modification éventuelle et raison |
|---|---|---|---|
| seek | `common/vehicle.js` `seek(target, arrival, d)` | base de tout | aucune |
| arrive | `arrive(target, d)` → `seek(…, true, d)` | guide, troupeau, V, file, arrivée OASIS | aucune |
| flee | `flee(target, distanceDeDetection)` = `seek().mult(-1)` | torche, gerboises, oiseaux/guide | version du prof conservée (D1) |
| pursue | `pursue(vehicle)`, T = 10 codé en dur | chacals | ajout d'un paramètre `T` et du point prédit en debug |
| evade | `evade(vehicle)` = `pursue().mult(-1)` | cercle devant le guide (troupeau) | version du prof conservée (D1, D2) |
| wander | `wander()` + `drawWanderDebug()` | chacals, égarés, gerboises, tempête | debug conditionné à `wanderWeight > 0` : poser `wanderWeight = 1` dans les sous-classes errantes |
| follow | `follow(path)` (5-3, chemin fermé par modulo) | marchands, bonus piste | piste ouverte : ne pas boucler du dernier au premier point |
| avoid | `avoid(avoidables)` multi-rayons (6-ObstacleAvoidance) | guide, dromadaires, chacals | rayon d'un obstacle `Vehicle` réduit à `max(r × 0.5, 24)` : corrigé par `avoidRadius` (D3) |
| boundaries | `boundaries(bx, by, bw, bh, d)` | guide, égarés, oiseaux | aucune |
| separate | `separate(vehicles, dist)` | dromadaires, chacals, marchands | aucune |
| align / cohesion | `align()`, `cohesion()` (2 × perception) | oiseaux | aucune |
| flock | `flock(boids, obstacles)` | oiseaux | `separationWeight` vaut 0.5 dans `common` (2 dans 7-Boids, 3 dans le prompt) : 2 posé dans `Bird` comme 7-Boids (D4) |
| file | `3-Arrival_correction/snake.js` `move()` : `arrive(précédent, 20)` | formation L | aucune |
| leader non naïf / V | `3-Arrival/cockroachLeader.js` `getFrontExclusionCenter()`, `getFormationSlot()` ; `cockroachSoldier.js` `applyBehaviors()` | formations N et V | flee du centre devant, prioritaire (D2) |
| textToPoints | `3-Arrival/texteAnime.js`, `textFragment.js` | arrivée « OASIS » | réutiliser le principe arrive + flee |
| ADN | `8-EvolutionarySteeringBehavior/vehicle.js` (mr = 0.01, clone 0.002) | tâche 13 | adaptation à la nuit |
| plus proche | `findClosestTarget()`, `getObstacleLePlusProche()` (distances au carré) | cible des chacals, oasis | aucune |

---

## Décisions validées (2026-11-26)

Règle donnée par l'étudiant : en cas d'ambiguïté, suivre la logique du cours et du code du prof.
On peut l'améliorer, mais en gardant la même base et les mêmes principes.

- **D1 — flee / evade** (révisée le 2026-11-26 après lecture du PDF du cours) : on garde les signatures du prof,
  mais on applique la version « correcte » demandée dans les exercices du cours (transparents 18 et 20) : on inverse
  la VITESSE DÉSIRÉE, puis force = desired − vel, limitée à maxForce.
  - `flee` : desired = (pos − cible).setMag(maxSpeed).
  - `evade` : même calcul, avec la position prédite de `pursue`.
  - Le code d'origine du prof (`seek().mult(-1)`) reste cité en commentaire, avec la raison du changement.
- **D2 — Suivi de leader non naïf** : logique de `CockroachSoldier` (3-Arrival).
  - Un dromadaire dans le cercle devant le guide fait un `flee` du centre de ce cercle, prioritaire : on applique cette force seule et on sort.
  - Le slider « Poids evade du guide » multiplie ce flee (1.6 chez le prof, 1.5 par défaut ici).
  - Sinon : `arrive` sur le point derrière, plus `separate`, plus `avoid`.
- **D3 — Rochers dans `avoid()`** : modification minimale et commentée. `avoid()` utilise `obs.avoidRadius` s'il existe,
  sinon la règle du prof (`max(r × 0.5, 24)` pour un `Vehicle`). `Rock` définit `avoidRadius = r`.
- **D4 — Oiseaux** : poids de séparation 2, comme `7-Boids/boids.js`, réglable dans `Bird`.
- **D5 — Eau** : outres dispersées à ramasser (le troupeau a un rayon de ramassage plus large) et oasis intermédiaires qui remplissent l'eau.
- **D6 — Perte d'un dromadaire** : un chacal ou la tempête le rend « égaré » ; s'il est égaré et qu'un chacal l'atteint, il est perdu.
- **D7 — Monde** : un écran par étape, traversée de gauche à droite, zone de sortie à droite.

## Contraintes du projet

- Rendu : mardi 1er décembre 2026. Travail en monôme, sous Windows 11.
- Planning visé :
  - jeudi 26/11 : tâches 1 et 2 ;
  - vendredi 27/11 : tâches 3 à 5 ;
  - samedi 28/11 : tâches 6 et 7 ;
  - dimanche 29/11 : tâches 8 et 9 ;
  - lundi 30/11 : tâches 10 et 11 ;
  - mardi 1/12 : README et vidéo, écrits et tournés par l'étudiant.
- Tâches 12 et 13 abandonnées sauf avance importante.

---

## Tâche 14 — Direction artistique « cartoon vu de dessus » et enrichissements [DONE]

Ajoutée le 2026-11-30 à la demande de l'étudiant, après une première partie jouée.
Elle ne touche ni aux algorithmes du cours ni aux idées de base.

**Graphisme.** Style des jeux d'action 2D vus de dessus : contours sombres épais, couleurs franches,
ombres portées. C'est un style de genre, pas la copie d'un jeu précis.
- Sol de chaque étape dessiné une seule fois hors écran (`Decor`, `createGraphics`) : dunes, rides,
  cailloux, buissons, cactus ; canyon rouge avec ossements et fissures à l'étape 2.
- Personnages redessinés :
  - dromadaires avec selle colorée et sacs (les faibles n'en ont pas) ;
  - guide, chacals, marchands, oiseaux avec leur ombre au sol ;
  - oasis avec palmiers.
- HUD de jeu d'action :
  - carte d'étape en haut à gauche ;
  - barre en bas (jauges d'eau et de torche, caravane, touches N / L / V) ;
  - pastilles d'état ;
  - sortie signalée par une bande lumineuse et des chevrons.

**Enrichissements.**
- Après la découverte de l'oasis, la volée part vers la sortie (ou vers l'oasis finale) : même seek,
  nouvelle cible. Avant, elle se dispersait.
- Un marchand rencontré sur la piste partage 15 points d'eau, une seule fois (bulle « ! »).
- `FloatingText extends Vehicle` : « +12 eau », « Égaré ! », « Retrouvé ! », « Perdu… », « −1 eau »
  (arrive vers un point au-dessus).
- Consommation d'eau un peu plus douce : 0.3 + 0.04 × dromadaires.

**Critères de test.** Sol pré-rendu à la taille du canvas ; volée à moins de 260 px de la sortie 9 s après
l'oasis ; marchand +15 une seule fois ; textes animés qui apparaissent puis disparaissent ; pire cas toujours ≥ 30 FPS.

## Tâche 15 — Vue 3/4 (fausse 3D), file L réactive, tempête visible [DONE]

Ajoutée le 2026-11-30 sur retour de l'étudiant. Les algorithmes du cours sont inchangés ; seuls des réglages et le dessin changent.

- **Vue 3/4.** Une vraie 3D (WEBGL) obligerait à réécrire tout le rendu et la conversion souris → monde la veille du rendu : risque trop grand.
  - Chaque personnage a ses pieds à `pos` (utilisée par toutes les forces) et son corps dessiné plus haut, avec des pattes (`pattes()` dans `dessin.js`).
  - Rochers extrudés, palmiers et cactus debout, oiseaux en altitude avec leur ombre au sol.
  - Tri par profondeur (`pos.y`), lumière et vignette pré-rendues dans le sol, poussière des pas (`Dust extends Vehicle`).
- **File L.**
  - Réglage inspiré du Snake du prof (anneaux plus réactifs que la tête) : vitesse × 1.2, force 0.6, freinage sur 3 × distFile. Même `arrive(précédent, d)`.
  - Ordre de la file de proche en proche à partir du guide, faibles en queue.
- **Tempête.** Colonne de sable dessinée après l'obscurité de la nuit, zone dangereuse au sol en pointillés, pastille « Tempête proche : passe en V ».

**Critères de test.** Premier de la file = dromadaire le plus proche du guide. Pendant 5 s de marche, plus grand écart entre deux voisins de file < distFile + 25. Pire cas toujours ≥ 30 FPS.

## Tâche 16 — Caravane à la vitesse du guide, groupée près de lui, nouveau guide, sons [DONE]

Ajoutée le 2026-12-01 sur retour de l'étudiant. Les algorithmes du cours sont inchangés : seuls des réglages et le choix des poids changent.

- **Vitesse.** maxSpeed d'un dromadaire = maxSpeed du guide. × 1.3 seulement s'il est à plus de 60 px de sa cible de formation (pour rattraper), × 0.95 pour un faible.
- **Rappel en N.** Poids arrive × 3 quand le dromadaire est à plus de 100 px du point derrière, sauf si un rocher le gêne.
  - Choix de l'étudiant entre trois options mesurées : la caravane reste collée au guide, au prix d'un risque « gorges » du troupeau N devenu faible.
  - Le résumé HUD de N devient « ramasse large, mais s'étale : proie des chacals ».
- **V plus serré.** Espacement 30 px au lieu de 45, bras ouverts à 0.6.
- **Guide redessiné.** Robe indigo de Touareg qui flotte, chèche, ceinture rouge, anneau doré au sol, repère de destination au sol.
- **Sons synthétisés** (Web Audio, aucun fichier) : eau, oasis, marchand, attaque, perte, retour, choc, étape, victoire, défaite. Touche M pour couper.

**Critères de test.** Vitesse ≤ 1.3 × celle du guide. Écart au guide pendant une marche sinueuse < 230 px (N) et < 250 px (V). Gorge traversée en N et en L.
