# HANDOFF — Passation entre assistants IA

Ce fichier transmet le contexte du projet d'un assistant IA à un autre (Claude, Codex, Gemini, Copilot…).

## Checklist de prise en main
1. Lire [CLAUDE.md](./CLAUDE.md), [ARCHITECTURE.md](./ARCHITECTURE.md) et [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md).
2. Lire [1-specification.md](./1-specification.md) : tâche `[CURRENT]` et décisions D1 à D7.
3. Ne jamais modifier `README.md`, qui est écrit par l'étudiant.
4. Code de référence du prof : `../reference-prof/` (clone en lecture seule, ne rien y modifier).
5. En fin de tâche : `npm run verify -- --tache N`, puis une entrée ci-dessous et un commit local.

## État actuel
- Stack : JavaScript ES6 + p5.js 1.7.0 (`libraries/p5.min.js`), sans bundler, chargé par `<script>`.
- Node ne sert qu'aux outils de développement : `tools/serve.mjs` et `tools/verify.mjs` (playwright-core + Edge).
- Rendu prévu : mardi 1er décembre 2026. Étudiant en monôme, sous Windows 11.

---

## Journal de passation

### Passation #1 — 2026-11-26
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué :
  - Lecture du dépôt du prof (fichiers IA, ARCHITECTURE, P5JS_BEST_PRACTICES, HANDOFF, `common/vehicle.js`, obstacles, exemples 1 à 8) et du PDF du cours.
  - Tableau de correspondance comportement → code du prof (annexe de `1-specification.md`).
  - Rédaction de `1-specification.md` (13 tâches) et des décisions D1 à D7, validées par l'étudiant.
- Fichiers créés / modifiés : `1-specification.md`, `PROMPT_REPRISE.md`.
- Décisions prises : D1 à D7 (voir la spec). Ambiguïtés algorithmiques tranchées selon la logique du prof et du cours.
- Prochaines étapes : tâche 1.
- Points d'attention / bugs connus : aucun code écrit à ce stade.

### Passation #2 — 2026-11-28
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 1.
  - Squelette `index.html`, `style.css`, `sketch.js` (un `Vehicle` du prof en wander, touche D).
  - `vehicle.js` copié de `common/vehicle.js`, avec 4 modifications commentées `MODIF` :
    - D1 : `flee` et `evade` inversent la vitesse désirée ;
    - T : `pursue` reçoit `T` et dessine le point prédit ;
    - D3 : `avoid` utilise `avoidRadius` ;
    - garde sur `Obstacle` dans `applyBehaviors`.
  - Fichiers IA, docs, `README.md` vide, `NOTES_POUR_README.md`.
  - Outil de test `npm run verify` et serveur `npm run serve`.
- Fichiers créés / modifiés :
  - code : `index.html`, `style.css`, `sketch.js`, `vehicle.js`, `libraries/p5.min.js` ;
  - instructions IA : `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md` ;
  - docs : `ARCHITECTURE.md`, `P5JS_BEST_PRACTICES.md`, `HANDOFF.md`, `NOTES_POUR_README.md`, `README.md` (vide), `1-specification.md` ;
  - outils : `package.json`, `.gitignore`, `tools/serve.mjs`, `tools/verify.mjs`, `tools/scenarios.mjs` ;
  - traces : `traces/tache-01/normal.png`, `traces/tache-01/debug.png`.
- Décisions prises :
  - `flee` réutilise `seek` vers le point symétrique de la cible (pos + (pos − cible)). On obtient la vitesse désirée inversée sans dupliquer la formule de Reynolds.
  - `predictPosition(v, T)` est factorisée et partagée par `pursue` et `evade`.
  - On utilise `playwright-core` (pas de téléchargement de navigateur) avec le Edge installé.
- Résultats des tests :
  - `npm run verify -- --tache 1` passe : 6/6 `node --check`, scénario tâche 1 (dont le test numérique de D1), 0 erreur console ou 404 ;
  - 60 FPS en headless.
- Prochaines étapes : tâche 2 (guide en `arrive`, boucle de jeu minimale, panneau de réglages, HUD).
- Points d'attention / bugs connus :
  - Retard de 2 jours sur le planning : la tâche 1 était prévue le 26/11.
  - Le cercle cyan de 150 px affiché en debug vient de `drawDetectionCircle()` du prof (exemple 1-Seek). Il faudra le masquer ou l'utiliser selon l'entité.

### Passation #3 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 2.
  - `Guide extends Vehicle` : arrive sur la souris (poids 1) + boundaries (poids 3, marge 40 px).
  - Machine à états `Game` (PLAYING / PAUSED, MENU, WON et LOST prévus), `Hud` sur le canvas.
  - `SettingsPanel` : accordéon DOM en haut à droite, replié par défaut, case Mode Debug synchronisée avec D.
  - Touches D, P, R.
- Fichiers créés / modifiés :
  - nouveaux : `guide.js`, `game.js`, `hud.js`, `settingsPanel.js` ;
  - modifiés : `sketch.js`, `style.css`, `index.html`, `vehicle.js` (AJOUT `cap` et `edgesBloquer()`), `tools/scenarios.mjs`, `tools/verify.mjs`.
- Décisions prises :
  - La cible du guide n'est mise à jour que par `mouseMoved` / `mouseDragged` hors du panneau. Au départ, le guide ne file donc pas vers (0,0).
  - Le démo-véhicule de la tâche 1 est retiré. Le scénario de la tâche 1 teste désormais `wander` et `flee` directement dans la page.
  - `verify.mjs` capture automatiquement tout scénario raté dans `traces/tache-NN/ratés/` (section 8 du prompt).
- Résultats des tests : `npm run verify -- --tache 2` passe. Scénarios 1 et 2 OK, 0 erreur, 60.3 FPS en headless.
- Prochaines étapes : tâche 3 (troupeau, suivi de leader non naïf).
- Points d'attention / bugs connus : le compteur de dromadaires affiche 0 / 12 tant que la tâche 3 n'est pas faite.

### Passation #4 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 3, suivi de leader non naïf (formation N).
  - `Camel extends Vehicle` :
    - s'il est dans le cercle devant le guide : flee du centre, prioritaire (D2), poids `poidsEvade` 1.5 ;
    - sinon : arrive sur le point derrière (poids 0.25) + separate (poids 0.5).
  - `Formation` (non graphique) calcule le point derrière et le cercle devant à partir de `guide.cap`.
  - 7 sliders « Troupeau ». Debug : point derrière (vert), cercle devant (rouge), rayon de séparation, comportement actif au-dessus de chaque dromadaire.
- Fichiers créés / modifiés :
  - nouveaux : `camel.js`, `formation.js` ;
  - modifiés : `game.js`, `sketch.js`, `index.html`, `tools/scenarios.mjs`.
- Décisions prises : le guide est inclus dans les voisins de `separate`. Le tableau `game.voisins` est construit au reset, pas à chaque frame.
- Bug rencontré :
  - symptôme : dromadaires collés sur les flancs du guide, voire sur lui ;
  - cause : `separate` ne voyait que les autres dromadaires ;
  - correction : le guide est ajouté aux voisins ;
  - trace : `traces/tache-03/ratés/dromadaires-colles-au-guide*.png`.
- Résultats des tests : `npm run verify -- --tache 3` passe. Scénarios 1 à 3 OK, 0 erreur, 60.0 FPS en headless.
- Prochaines étapes : tâche 4 (file L et formation en V).
- Points d'attention / bugs connus : les étiquettes de debug se chevauchent quand le troupeau est serré (lisibilité seulement).

### Passation #5 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 4, formations commutables avec N, L et V.
  - L : `camel[i].arrive(camel[i−1].pos, distFile)`, `camel[0]` sur le guide. Poids 1 (Snake du prof).
  - V : places calculées comme `CockroachLeader.getFormationSlot()`, tournées selon `guide.cap`. arrive poids 1 + separate 0.3.
  - Coûts visibles du V :
    - virage serré (cible à plus de 60° du cap) → vitesse du guide × 0.8, affiché dans le HUD ;
    - `Formation.FACTEUR_EAU.V = 1.3`, prêt pour la tâche 6.
  - HUD : nom de la formation, avec son avantage et son risque.
  - Debug : liens de la file, places du V.
- Fichiers créés / modifiés : `formation.js`, `camel.js`, `game.js`, `sketch.js`, `tools/scenarios.mjs`.
- Décisions prises :
  - Les poids de L et V sont des constantes commentées dans `Formation.POIDS`. Les sliders « Poids arrive / separate / evade » ne règlent que N.
  - Espacement du V = max(45, distSeparation + 5) : separate ne repousse pas un dromadaire déjà à sa place.
- Résultats des tests : `npm run verify -- --tache 4` passe. Scénarios 1 à 4 OK, 0 erreur, 59.8 FPS en headless.
- Prochaines étapes : tâche 5 (rochers, gorges, `avoid`, `boundaries`).
- Points d'attention / bugs connus :
  - Avec 30 dromadaires, le V fait 15 rangs × 45 px, ce qui dépasse l'écran si le guide est près du bord gauche.
  - En debug, chaque `arrive` du prof dessine son cercle de freinage : vue chargée en L et en V.

### Passation #6 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 5.
  - `Rock extends Vehicle` (immobile, `avoidRadius = r`).
  - `Stage` construit les étapes 0 à 3 : 0 = bac à sable ; étape 2 = gorge (mur vertical percé d'un couloir de 100 px entre centres).
  - avoid (version multi-rayons du prof) sur le guide et sur les dromadaires dans toutes les formations, poids réglable (défaut 3).
  - Touche O (rocher sous la souris). Touche B (bac à sable : glisser peint des rochers).
  - HUD : étape, chocs, dromadaires distancés (à plus de 150 px de leur cible de formation).
- Fichiers créés / modifiés :
  - nouveaux : `rock.js`, `stage.js` ;
  - modifiés : `guide.js`, `camel.js`, `game.js`, `sketch.js`, `hud.js`, `index.html`, `tools/scenarios.mjs` ;
  - ajout : `assets/inconsolata.otf` (police OFL du dépôt du prof, pour la tâche 10).
- Décisions prises : `Camel.applyBehaviors(index, game)` lit le contexte dans `game`. Les tests des tâches 2 à 4 tournent dans le bac à sable.
- Raté instructif :
  - hypothèse du test : le troupeau N cognerait les rochers de la gorge ;
  - mesure : 0 choc, car avoid du prof fonctionne, mais 6 dromadaires sur 12 restent bloqués devant le mur ;
  - correction : le critère du test devient « dromadaires bloqués » ;
  - trace : `traces/tache-05/ratés/tache5-*.png`.
- Résultats des tests : `npm run verify -- --tache 5` passe. Tâches 1 à 5 OK, 59.9 FPS en headless.
- Prochaines étapes : tâche 6 (eau, oasis cachées, oiseaux).

### Passation #7 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 6.
  - Eau : consommation (0.35 + 0.045 × dromadaires) %/s × facteur de formation (V × 1.3). Un choc contre un rocher coûte 1 point d'eau. Défaite à 0.
  - `Oasis` (cachée, visible à moins de 170 px, remplit l'eau une fois) et `WaterSkin` (+12). Rayon de ramassage : guide 22 px ; dromadaires 32 px en N, 16 px sinon.
  - `Bird` : flock du prof (align 1.5, cohesion 1, separation 2, boundaries 10), puis :
    - flee du guide (80 px, poids 3), prioritaire ;
    - sinon seek « élastique » vers l'oasis (poids 0.3 → 1.5 selon la distance).
  - Sliders : nombre d'oiseaux, perception.
- Fichiers créés / modifiés :
  - nouveaux : `oasis.js`, `waterSkin.js`, `bird.js` ;
  - modifiés : `stage.js`, `game.js`, `sketch.js`, `hud.js`, `index.html`, `tools/scenarios.mjs`.
- Ratés :
  1. Avec un seek de poids fixe 0.3, l'alignement du flock l'emportait et la volée dérivait à 437 px de l'oasis. Correction : poids élastique.
  2. Le seek ramenait des oiseaux vers le guide posté sur l'oasis. Correction : flee du guide prioritaire.
  - Traces : `traces/tache-06/ratés/`.
- Résultats des tests : `npm run verify -- --tache 6` passe. Tâches 1 à 6 OK, 60.2 FPS en headless.
- Prochaines étapes : tâche 7 (chacals, dromadaires égarés, torche).

### Passation #8 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 7.
  - `Jackal` : machine à états WANDER / HUNT / FLEE / REPU.
    - Cible = dromadaire ayant le moins de voisins à 100 px. Le guide compte pour 3, un faible pour −1.
    - pursue(cible, T), separate 1.2, avoid 3, boundaries 3. flee de la torche poids 2.
  - Attaque :
    - un dromadaire en formation devient égaré ;
    - un égaré attaqué est perdu (D6).
  - Égaré : wander + avoid + boundaries, maxSpeed 3. Il revient si le guide passe à moins de 60 px.
  - Torche : clic maintenu, −25 %/s, +5 %/s éteinte, halo autour du guide.
  - Faibles : 1 dromadaire sur 4, plus lents (4.2), beiges. En fin de liste : queue de la file L, places intérieures (axe) du V.
  - Touche W. Sliders : T de pursue, vitesse des chacals, rayon de la torche. Chacals : 3 à l'étape 2, 4 à l'étape 3.
- Fichiers créés / modifiés :
  - nouveau : `jackal.js` ;
  - modifiés : `camel.js`, `formation.js`, `stage.js`, `game.js`, `sketch.js`, `hud.js`, `index.html`, `tools/scenarios.mjs`.
- Ratés :
  1. Le dernier faible du V, trop loin des bras (67 px de pas, voisinage 80 px), était jugé « le plus isolé ». Correction : places intérieures tous les 45 px, voisinage 100 px.
  2. Deux erreurs dans le test lui-même : un chacal hors du rayon de détection, et un égaré créé par une vraie attaque.
  - Traces : `traces/tache-07/ratés/`.
- Résultats des tests : `npm run verify -- --tache 7` passe. Tâches 1 à 7 OK, 60.2 FPS en headless.
- Prochaines étapes : tâche 8 (piste, marchands, gerboises).

### Passation #9 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 8.
  - `Trail` : piste ouverte (`closed = false`) avec un test « sur la piste » par projection sur les segments.
  - MODIF `Vehicle.follow()` : chemin ouvert, n − 1 segments, pas de rebouclage.
  - `Merchant` : follow × 2 + separate × 1.2 (poids 5-3 du prof) + avoid × 3 ; il repart du début en fin de piste.
  - `Jerboa` : wander × 0.5, flee × 2 de la menace la plus proche à moins de 90 px, boundaries × 3.
  - Guide sur la piste : eau × 0.7.
- Fichiers créés / modifiés :
  - nouveaux : `trail.js`, `merchant.js`, `jerboa.js` ;
  - modifiés : `vehicle.js`, `stage.js`, `game.js`, `hud.js`, `sketch.js`, `index.html`, `tools/scenarios.mjs`.
- Raté (dans le test) : l'utilitaire `g()` de `scenarios.mjs` ne transmettait pas l'argument à `page.evaluate`, donc les deux mesures se faisaient hors piste. Corrigé.
- Résultats des tests : `npm run verify -- --tache 8` passe. Tâches 1 à 8 OK, 60.0 FPS en headless.
- Prochaines étapes : tâche 9 (tempête, 3 étapes, jour et nuit).

### Passation #10 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 9.
  - `Storm extends Vehicle` (r 95, wander + boundaries × 3, maxSpeed 1.2). Un dromadaire pris dedans s'égare avec une probabilité de 0.006 par frame, divisée par 3 en V.
  - Enchaînement des étapes :
    - sortie par le bord droit aux étapes 1 et 2 ;
    - les égarés laissés derrière sont perdus ;
    - victoire en entrant dans l'oasis finale (étape 3).
  - Ambiance :
    - jour ;
    - crépuscule (voile orangé) ;
    - nuit (dégradé radial autour du guide, élargi par la torche, oiseaux pâles, yeux des chacals qui brillent).
  - Bandeau de titre (3 s), flèche « Sortie → », chronomètre `temps`.
- Fichiers créés / modifiés :
  - nouveau : `storm.js` ;
  - modifiés : `stage.js`, `game.js`, `bird.js`, `jackal.js`, `hud.js`, `sketch.js`, `index.html`, `tools/scenarios.mjs`.
- Résultats des tests : `npm run verify -- --tache 9` passe. Tâches 1 à 9 OK, 59.7 FPS en headless. Le test de la tempête fixe `randomSeed(7)` pour être reproductible.
- Prochaines étapes : tâche 10 (menu, victoire avec « OASIS », défaite, score).

### Passation #11 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 10.
  - Écran MENU (Entrée ou clic). Tutoriel : 5 conseils tournants pendant l'étape 1.
  - Écrans de défaite (raison) et de victoire. Score = survivants × 100 + eau × 2 + max(0, 300 − secondes).
  - Victoire :
    - chaque dromadaire fait un arrive sur une place en cercle autour de l'oasis finale ;
    - des `LightPoint` sortent de l'oasis et font un arrive sur les points de `textToPoints("OASIS")` (police Inconsolata OFL, `preload`).
  - Paramètre `?test` dans l'URL : saute le menu, utilisé seulement par `tools/verify.mjs`.
- Fichiers créés / modifiés :
  - nouveau : `lightPoint.js` ;
  - modifiés : `game.js`, `camel.js`, `hud.js`, `sketch.js`, `index.html`, `tools/verify.mjs`, `tools/scenarios.mjs`.
- Ratés (tests, pas le jeu) :
  1. Test de la gorge à durée fixe : il a échoué pendant une baisse passagère à 29.9 FPS (la physique avance par frame). Il attend maintenant le passage, 6 s au plus.
  2. Test « aucun oiseau près du guide » sur une seule photo : aléatoire. Il suit maintenant chaque oiseau sur 10 relevés.
  - Traces : `traces/tache-10/ratés/`.
- Résultats des tests : `npm run verify -- --tache 10` passe. Tâches 1 à 10 OK, 59.9 FPS en headless. Captures : `normal.png` (victoire OASIS), `debug.png`, `menu.png`.
- Prochaines étapes : tâche 11 (équilibrage, performance, publication avec accord).

### Passation #12 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Travail effectué : tâche 11, sauf la publication qui attend l'accord de l'étudiant.
  - Performance du pire cas (30 dromadaires, 100 oiseaux, 8 chacals, tempête, nuit) : 60.1 FPS en headless. Aucun partitionnement spatial nécessaire.
  - Aucun `console.log` dans le code du jeu.
  - Test de la tempête rendu déterministe (`random` fixé à 0.004 pendant la mesure).
  - `CHECKLIST_RENDU.md` : rubriques du README, plan de vidéo de 60 s, étapes GitHub Pages.
- Fichiers créés / modifiés : `CHECKLIST_RENDU.md`, `tools/scenarios.mjs`, `tools/verify.mjs`.
- Résultats des tests : `npm run verify -- --tache 11` passe deux fois de suite (tâches 1 à 11), 60 FPS en headless.
- Prochaines étapes :
  - l'étudiant joue et donne ses retours d'équilibrage ;
  - il crée le dépôt GitHub et donne son accord ;
  - push, GitHub Pages, vérification à l'URL publique.
- Points d'attention :
  - équilibrage non testé par un humain : durée réelle d'une partie, consommation d'eau, nombre de chacals ;
  - `gh` n'est pas installé sur la machine ;
  - les égarés présents à la victoire ne comptent pas dans les survivants.

### Passation #13 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Contexte : après une partie, l'étudiant a demandé un graphisme de jeu 2D vu de dessus et un développement de l'idée, sans changer la base.
- Travail effectué : tâche 14 (voir la spec).
  - Graphisme : `dessin.js` (fonctions de contour et d'ombre), `Decor` (sol pré-rendu), tous les `show()` redessinés, nouveau HUD.
  - Enrichissements :
    - oiseaux vers la sortie après l'oasis ;
    - marchand qui partage l'eau ;
    - `FloatingText extends Vehicle` ;
    - eau un peu plus douce ;
    - sortie bien signalée.
- Fichiers créés / modifiés :
  - nouveaux : `dessin.js`, `decor.js`, `floatingText.js` ;
  - redessinés (`show()`) : `guide.js`, `camel.js`, `jackal.js`, `rock.js`, `oasis.js`, `waterSkin.js`, `merchant.js`, `jerboa.js`, `bird.js`, `storm.js`, `trail.js` ;
  - modifiés : `hud.js`, `game.js`, `stage.js`, `index.html`, `tools/scenarios.mjs`.
- Raté :
  - symptôme : un marchand apparaissait sur le guide et donnait son eau tout seul au départ ;
  - correction : les marchands partent du milieu de la piste ;
  - trace : `traces/tache-14/ratés/`.
- Résultats des tests : `npm run verify -- --tache 14` passe (tâches 1 à 11 et 14). Pire cas 60.1 FPS en headless.
- Prochaines étapes : publication (tâche 11, en attente de l'accord et de l'URL du dépôt), README et vidéo par l'étudiant.

### Passation #14 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Bug signalé par l'étudiant en jouant : impossible de passer à l'étape suivante.
  - Cause : la sortie demandait `guide.x > width − 25`, mais `boundaries` (marge 40 px, poids 3) repousse le guide dès `width − 40`.
  - Mesure : souris collée au bord, le guide plafonne à x = 1241,5 sur 1280. L'ancien seuil (1255) était donc inatteignable.
  - Les tests ne l'avaient pas vu, car ils téléportaient le guide au bord.
- Correction :
  - zone de sortie de 70 px (`Game.LARGEUR_SORTIE`), plus large que la marge de boundaries ; bande lumineuse élargie ;
  - nouveau test qui fait MARCHER le guide jusqu'au bord, sans téléportation ;
  - barre du HUD élargie (texte de la formation qui débordait).
- Trace : `traces/tache-14/ratés/sortie-impossible-capture-etudiant.png` (capture de l'étudiant).
- Résultats des tests : `npm run verify -- --tache 14` passe.
- Leçon pour la suite : tester les transitions en jouant (souris), pas seulement en téléportant.

### Passation #15 — 2026-11-30
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Demande de l'étudiant : plus de design, vue « comme un jeu 3D », file qui suit mal à l'étape 2, tempête peu visible de nuit.
- Travail effectué : tâche 15 (voir la spec).
  - Vue 3/4 en fausse 3D : décision documentée, pas de WEBGL la veille du rendu.
  - File L réactive et ordonnée.
  - Tempête en colonne de sable visible de nuit.
- Cause du problème de la file : avec un freinage de 100 px et d = 20, un dromadaire à 40 px de son précédent n'allait qu'à 1/4 de sa vitesse, et le retard s'accumulait. En plus, l'ordre du tableau faisait se croiser la file.
- Fichiers :
  - nouveau : `dust.js` ;
  - modifiés : `dessin.js`, `camel.js`, `guide.js`, `jackal.js`, `rock.js`, `oasis.js`, `merchant.js`, `jerboa.js`, `waterSkin.js`, `bird.js`, `storm.js`, `decor.js`, `stage.js`, `game.js`, `hud.js`, `index.html`, `tools/scenarios.mjs`.
- Résultats des tests : `npm run verify -- --tache 15` passe. Plus grand écart dans la file en marche : 33 px (max 45). Pire cas ≈ 59 FPS en headless.
- Prochaines étapes : publication (en attente de l'URL et de l'accord), README et vidéo par l'étudiant. La question d'équilibrage (durée, eau, chacals) attend sa réponse.

### Passation #16 — 2026-12-01
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Demande de l'étudiant : caravane à la vitesse du guide, pas éloignée ni étirée en V, nouveau guide, travail plus abouti (il a comparé avec les vidéos de ses collègues ; seuls les titres étaient lisibles).
- Travail effectué : tâche 16 (voir la spec).
- Décision de l'étudiant : rappel ×3. Mesures dans `camel.js` (`Camel.RAPPEL`).
- Tests stabilisés :
  - volée : moyenne sur 5 relevés ;
  - gerboise : la plus éloignée des bords ;
  - gorge : temps de passage mesuré en frames.
- Trace : `traces/tache-16/ratés/` (troupeau resté à 273 px du guide après un virage, avant le rappel).
- Résultats des tests : `npm run verify -- --tache 16` passe (tâches 1 à 11 et 14 à 16), pire cas 59.6 FPS en headless.
- Prochaines étapes : URGENT, rendu aujourd'hui. Publication (URL du dépôt et accord), README et vidéo par l'étudiant.

### Passation #17 — 2026-12-01
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Demande de l'étudiant : générer la vidéo YouTube.
- Travail effectué :
  - `tools/video.mjs` (`npm run video`) : partie jouée automatiquement selon le plan de CHECKLIST_RENDU.md, légendes dans le canvas, image filmée par MediaRecorder (canvas.captureStream), sans son.
  - Sortie : `video/la-derniere-caravane.webm`, 48.3 s, 1280×720. Le dossier `video/` est ignoré par Git.
  - Jeu : la tempête n'est plus dessinée sur l'écran de victoire, où elle cachait le mot OASIS.
- Résultats des tests : `npm run verify -- --tache 16` passe.
- Prochaines étapes : l'étudiant met la vidéo sur YouTube, crée le dépôt GitHub (push et Pages avec son accord) et écrit le README.

### Passation #18 — 2026-12-01
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Demande de l'étudiant : explications écrites, musique sans droits, rythme constant un peu rapide, vidéo pas trop longue.
- Travail effectué : `tools/video.mjs` réécrit.
  - Légendes sur deux lignes (titre + explication), lisibles au moins 3.5 s.
  - Rythme constant : la cible du guide avance à 3.8 px/frame dans draw(), guide à 4.6.
  - Musique composée par programme (gamme hijaz sur la, bourdon la–mi, darbouka maqsoum, 100 battements/min), mixée avec les bruitages du jeu. `Sons.sortie` permet de router le son vers l'enregistrement.
  - `video/description-youtube.txt` est généré, avec les moments clés minutés.
- Résultat : `video/la-derniere-caravane.webm`, environ 39 s, image et son (piste audio vérifiée). La durée n'est pas inscrite dans l'en-tête WebM (limite de MediaRecorder), YouTube la recalcule.
- Résultats des tests : `npm run verify -- --tache 16` passe.

### Passation #19 — 2026-12-01
- Assistant sortant : Claude Code (extension VS Code), modèle Claude Opus 5.5 (`claude-opus-5-5`).
- Demande de l'étudiant : un dépôt propre pour le rendu.
- Travail effectué :
  - Déplacés hors du dépôt, dans `../miniproj-mission4-documents/` : `PROMPT_CLAUDE_CODE_la_derniere_caravane.md`, `PROMPT_REPRISE.md`, `CHECKLIST_RENDU.md`, `NOTES_POUR_README.md` et `video/` (vidéo et description YouTube).
  - Gardés, car demandés par le prof ou utiles à l'exécution :
    - fichiers d'instructions IA, `ARCHITECTURE.md`, `P5JS_BEST_PRACTICES.md`, `HANDOFF.md` ;
    - `1-specification.md`, `traces/`, `tools/`, `package.json`, `README.md`.
  - Références mises à jour dans CLAUDE.md, AGENTS.md, GEMINI.md, copilot-instructions.md et tools/video.mjs. Les passations précédentes citent encore ces fichiers : c'est l'historique.
