# CLAUDE.md — Instructions pour Claude Code

Projet : **La Dernière Caravane**, jeu p5.js de steering behaviors (Craig Reynolds, GDC 1999),
cours M2 MIAGE IA2 de Michel Buffa.

## Lectures obligatoires au démarrage
1. [ARCHITECTURE.md](./ARCHITECTURE.md)
2. [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md)
3. [HANDOFF.md](./HANDOFF.md)
4. [1-specification.md](./1-specification.md) (tâches, statuts, décisions D1 à D7)
5. [README.md](./README.md) (lecture seulement)

## RÈGLE ABSOLUE SUR LE README
**`README.md` est écrit par l'étudiant. L'IA ne le modifie jamais.** Aucun script ne le génère ni ne le met à jour.
Cette règle remplace la consigne du dépôt du prof qui demandait de mettre à jour le README ou de lancer `update-readme.sh`.
Les faits utiles au README vont dans [NOTES_POUR_README.md](./NOTES_POUR_README.md), sous forme de faits bruts, jamais de texte prêt à copier.

## Règles impératives de code
- **Une classe maximum par fichier**, nom du fichier en `camelCase` (`jackal.js` → `class Jackal`).
- **Tout élément graphique animé ou susceptible de bouger est un `Vehicle`** ou une sous-classe. Un élément immobile a `vel (0,0)` et `maxSpeed 0`.
- **Tous les comportements de base sont dans `Vehicle`** ([vehicle.js](./vehicle.js), copie du `common/vehicle.js` du prof). Les sous-classes ne contiennent que les comportements combinés (`applyBehaviors`). Zéro duplication.
- Un comportement **retourne** un `p5.Vector` limité à `maxForce` et n'appelle jamais `applyForce()`.
- Pipeline : `applyBehaviors()` → `applyForce()` → `update()` → `edges()` → `show()`. `show()` toujours entre `push()` et `pop()`.
- `pos` n'est modifiée à la main qu'à l'initialisation, dans `edges()` ou pour une téléportation.
- Distances au carré dans les boucles, pas de `createVector()` évitable dans les boucles internes, cache DOM dans `setup()`.
- Toute modification d'un algorithme du prof est commentée `// MODIF (raison)`. Chaque poids est expliqué en commentaire.
- Pas de `console.log` dans la version finale.

## Fin de chaque tâche
- `npm run verify -- --tache N` (node --check, navigateur automatisé, scénarios, FPS, captures dans `traces/tache-NN/`).
- Mettre à jour `HANDOFF.md`, `NOTES_POUR_README.md` et le statut dans `1-specification.md`, puis faire un commit local. Aucun push sans accord.
