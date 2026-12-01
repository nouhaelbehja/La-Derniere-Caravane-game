# GEMINI.md — Instructions pour Gemini

Projet : **La Dernière Caravane**, jeu p5.js fondé sur les steering behaviors de Craig Reynolds (cours de Michel Buffa).

## Fichiers de référence à consulter en priorité
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md)
- [HANDOFF.md](./HANDOFF.md)
- [1-specification.md](./1-specification.md)
- [README.md](./README.md) (lecture seulement)

## RÈGLE ABSOLUE
**`README.md` est écrit par l'étudiant. L'IA ne le modifie jamais.** Aucun script ne le génère.
Les faits bruts utiles au README sont gardés par l'étudiant hors du dépôt (notes personnelles), jamais sous forme de texte prêt à copier.

## Directives d'implémentation
- **Une classe maximum par fichier**, fichier en `camelCase`.
- **Modèle unique `Vehicle`** : tout élément animé, et même un élément fixe pouvant bouger, est un `Vehicle` ou hérite de `Vehicle`.
- **Comportements de base uniquement dans [vehicle.js](./vehicle.js)**. Les sous-classes combinent dans `applyBehaviors()`. Zéro duplication.
- **Pipeline Steering** : comportement (retour `p5.Vector`) → `applyBehaviors()` → `applyForce()` → `update()` → `edges()` → `show()` (avec `push()`/`pop()`).
- Toute modification d'un algorithme du prof est commentée `// MODIF (raison)`.
- **Bonnes pratiques p5.js** : suivre [P5JS_BEST_PRACTICES.md](./P5JS_BEST_PRACTICES.md).

## Règle de continuité
Consigner l'état final dans [HANDOFF.md](./HANDOFF.md) après chaque tâche, avec `npm run verify -- --tache N` réussi.
