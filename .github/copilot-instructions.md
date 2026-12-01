# Instructions GitHub Copilot

Projet : **La Dernière Caravane**, jeu p5.js de steering behaviors (cours de Michel Buffa).

## Références obligatoires
- Architecture et règles strictes : [ARCHITECTURE.md](../ARCHITECTURE.md)
- Bonnes pratiques p5.js : [P5JS_BEST_PRACTICES.md](../P5JS_BEST_PRACTICES.md)
- Passation entre assistants IA : [HANDOFF.md](../HANDOFF.md)
- Spécification et décisions : [1-specification.md](../1-specification.md)
- Vue d'ensemble : [README.md](../README.md) (lecture seulement)

## RÈGLE ABSOLUE
**`README.md` est écrit par l'étudiant. L'IA ne le modifie jamais.** Aucun script ne le génère.
Les faits bruts utiles au README sont gardés par l'étudiant hors du dépôt (notes personnelles), jamais sous forme de texte prêt à copier.

## Règles de codage
1. **Une classe maximum par fichier**, fichier en `camelCase`.
2. **Tout élément graphique animé ou potentiellement mobile** (obstacles compris) est un `Vehicle` ou une sous-classe de `Vehicle`.
3. **Comportements de base uniquement dans `vehicle.js`**. Les sous-classes combinent dans `applyBehaviors()`. Pas de duplication.
4. Les méthodes de steering (`seek`, `flee`, `arrive`, `pursue`, `evade`, `wander`, `avoid`, `separate`, `cohesion`, `align`, `follow`, `boundaries`) retournent un `p5.Vector` sans modifier `acc`.
5. `push()`/`pop()` dans `show()`, distances au carré dans les boucles critiques, cache DOM dans `setup()`.
6. Toute modification d'un algorithme du prof est commentée `// MODIF (raison)`.

## Mise à jour
Après chaque tâche : `npm run verify -- --tache N`, puis mise à jour de `HANDOFF.md`.
