# La Dernière Caravane 🐪

## Présentation du projet
Ce projet est un mini-jeu réalisé avec **JavaScript et p5.js** dans le cadre du cours sur les *Steering Behaviors*.

Le but est de guider une caravane de dromadaires dans le désert jusqu'à l'oasis finale, tout en évitant les dangers.

**Jouer en ligne** : https://nouhaelbehja.github.io/La-Derniere-Caravane-game/

**Vidéo de démonstration** : https://youtu.be/aRMNtfo2fNs

**Code source** : https://github.com/nouhaelbehja/La-Derniere-Caravane-game

## Fonctionnement du jeu
- Le guide suit les mouvements de la souris.
- Les dromadaires suivent le guide avec différentes formations.
- Il faut éviter les rochers et les attaques des chacals.
- Il faut gérer la quantité d'eau pour survivre.
- Les oiseaux peuvent aider à trouver des oasis cachées.
- Le jeu contient plusieurs étapes, avec une tempête et un passage du jour à la nuit.

## Commandes
- **Entrée** ou **clic** : commencer la partie.
- **Souris** : déplacer le guide.
- **Clic maintenu** : allumer la torche contre les chacals.
- **N** : formation en troupeau.
- **L** : formation en file.
- **V** : formation en V.
- **P** : mettre le jeu en pause.
- **R** : recommencer la partie.
- **M** : couper ou remettre le son.
- **D** : afficher le mode debug.
- **O** : ajouter un rocher.
- **W** : ajouter un chacal.
- **B** : activer le mode bac à sable.

## Technologies utilisées
JavaScript, HTML, CSS et p5.js.

## Exécution
Pour lancer le jeu, ouvrir le dossier avec l'extension Live Server de VS Code, ou lancer `npm run serve` avec Node.js puis aller sur http://localhost:8765/.

## Assistant IA utilisé
Claude Code (modèle Claude Opus 5.5), dans VS Code.

## MON EXPÉRIENCE
C'était amusant de faire ce projet. J'ai pris beaucoup de temps pour régler le problème du suivi des dromadaires : c'est mieux qu'avant, mais je travaille encore sur ce point.

## Conclusion
Ce projet m'a permis de mieux comprendre les Steering Behaviors comme `arrive`, `wander`, `flee`, `separate` et `avoid`, et de les appliquer dans un jeu interactif.
