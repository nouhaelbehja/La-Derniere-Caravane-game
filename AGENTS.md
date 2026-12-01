# AGENTS.md — Instructions pour agents IA (Codex et agents autonomes)

Projet : **La Dernière Caravane**, jeu p5.js de steering behaviors (cours de Michel Buffa).

## Contexte obligatoire
Avant d'écrire ou de modifier du code, lire :
- [ARCHITECTURE.md](./ARCHITECTURE.md) — règles d'architecture et catalogue des steering behaviors
- [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md) — optimisation et conventions p5.js
- [HANDOFF.md](./HANDOFF.md) — état courant et historique de passation
- [1-specification.md](./1-specification.md) — tâches et décisions
- [README.md](./README.md) — lecture seulement

## RÈGLE ABSOLUE
**`README.md` est écrit par l'étudiant. L'IA ne le modifie jamais.** Aucun script ne le génère.
Les faits bruts utiles au README sont gardés par l'étudiant hors du dépôt (notes personnelles), jamais sous forme de texte prêt à copier.

## Règles non négociables
1. **1 classe maximum par fichier**, fichier en `camelCase`.
2. **Tout élément graphique animé ou potentiellement mobile** (obstacles compris) est un `Vehicle` ou une sous-classe de `Vehicle`.
3. **Comportements de base uniquement dans `Vehicle`** ([vehicle.js](./vehicle.js)). Les sous-classes ne font que combiner (`applyBehaviors`). Pas de duplication.
4. **Comportements purs** : chaque comportement retourne une force `p5.Vector` bornée par `maxForce`. L'application passe par `applyBehaviors()` → `applyForce()` → `update()`.
5. **Performance p5.js** : `push()`/`pop()` dans `show()`, distances au carré dans les boucles O(n²), cache DOM dans `setup()`.
6. Toute modification d'un algorithme du prof est commentée `// MODIF (raison)`.

## Fin de tâche
`npm run verify -- --tache N`, puis mise à jour de `HANDOFF.md`, puis commit local (pas de push sans accord).
