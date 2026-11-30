// HUD : informations de la partie dessinées sur le canvas (en haut à gauche),
// plus les écrans de menu, de pause, de victoire et de défaite.
// Ce n'est pas un Vehicle : il est fixe à l'écran et ne bouge jamais.
class Hud {
  // Conseils du tutoriel, affichés tour à tour pendant l'étape 1
  static CONSEILS = [
    "Essaie les formations : N troupeau, L file, V formation en V.",
    "Les oasis sont cachées : une volée d'oiseaux tourne au-dessus.",
    "Reste sur l'ancienne piste : la caravane boit moins.",
    "Les outres d'eau se ramassent mieux en troupeau (N).",
    "Sors par la droite de l'écran pour passer à l'étape suivante.",
  ];

  show(game) {
    if (game.etat === Game.ETATS.MENU) {
      this.showMenu();
      return;
    }

    const lignes = [
      `Eau : ${Math.round(game.eau)} %`,
      `Dromadaires : ${game.camels.length} / ${game.nbCamelsDepart}  (égarés : ${game.camels.length - game.suiveurs.length})`,
      `Torche : ${Math.round(game.torche)} %  (clic maintenu)`,
      game.stage.titre,
      `Formation : ${game.nomFormation()}`,
      `   ${game.resumeFormation()}`,
      game.surPiste ? "Sur l'ancienne piste : eau −30 %" : "Hors piste",
      `Chocs : ${game.chocs}   Distancés : ${game.distances}`,
      `Temps : ${this.formatTemps(game.temps)}   Score : ${game.calculerScore().total}`,
    ];
    if (game.bacASable) lignes.push("Bac à sable : glisser = peindre des rochers, B = sortir");
    if (game.guide.facteurVitesse < 1) {
      lignes.push("Virage serré en V : vitesse -20 %");
    }

    push();
    noStroke();
    fill(40, 25, 10, 170);
    rect(10, 10, 330, 20 + lignes.length * 18, 8);
    fill(255, 244, 220);
    textSize(14);
    textAlign(LEFT, TOP);
    for (let i = 0; i < lignes.length; i++) {
      text(lignes[i], 20, 20 + i * 18);
    }
    pop();

    // Tutoriel intégré à l'étape 1 : un conseil toutes les 6 secondes
    if (game.stage.numero === 1 && game.etat === Game.ETATS.PLAYING) {
      const conseil = Hud.CONSEILS[Math.floor(game.temps / 6) % Hud.CONSEILS.length];
      this.cartouche(conseil, height - 40, 15);
    }

    // Bandeau du titre de l'étape
    if (game.bandeau && millis() < game.bandeau.fin) {
      this.cartouche(game.bandeau.texte, height / 2 - 115, 24);
    }

    if (game.etat === Game.ETATS.WON) this.showFin(game, true);
    if (game.etat === Game.ETATS.LOST) this.showFin(game, false);

    if (game.etat === Game.ETATS.PAUSED) {
      push();
      fill(0, 0, 0, 110);
      rect(0, 0, width, height);
      fill(255);
      textAlign(CENTER, CENTER);
      textSize(36);
      text("PAUSE", width / 2, height / 2 - 20);
      textSize(16);
      text("P pour reprendre — R pour recommencer", width / 2, height / 2 + 20);
      pop();
    }
  }

  // Texte centré sur fond sombre arrondi
  cartouche(texte, y, taille) {
    push();
    textSize(taille);
    const l = textWidth(texte) + 40;
    noStroke();
    fill(40, 25, 10, 190);
    rect(width / 2 - l / 2, y - taille, l, taille * 2, 10);
    fill(255, 244, 220);
    textAlign(CENTER, CENTER);
    text(texte, width / 2, y);
    pop();
  }

  formatTemps(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec < 10 ? "0" : ""}${sec}`;
  }

  // Écran d'accueil : le jeu expliqué en moins de 30 secondes de lecture
  showMenu() {
    push();
    fill(40, 25, 10, 200);
    noStroke();
    rect(0, 0, width, height);
    fill(255, 230, 170);
    textAlign(CENTER, CENTER);
    textSize(46);
    text("La Dernière Caravane", width / 2, height * 0.18);
    fill(255, 244, 220);
    textSize(18);
    const lignes = [
      "Guide ta caravane de Marrakech jusqu'à l'oasis, avant de manquer d'eau.",
      "",
      "Souris : le guide va où tu pointes, les dromadaires le suivent.",
      "N troupeau : ramasse large   ·   L file : passe les gorges   ·   V : protège les faibles, boit plus",
      "Les oasis sont cachées : suis la volée d'oiseaux.",
      "Clic maintenu : torche contre les chacals. Va rechercher les égarés (!).",
      "Traverse 3 étapes : jour, crépuscule, puis nuit et tempête.",
    ];
    for (let i = 0; i < lignes.length; i++) text(lignes[i], width / 2, height * 0.32 + i * 30);
    fill(255, 210, 90);
    textSize(24);
    text("Entrée ou clic pour partir", width / 2, height * 0.78);
    fill(255, 244, 220, 180);
    textSize(14);
    text("P pause · R recommencer · D debug · B bac à sable · O rocher · W chacal · Réglages en haut à droite", width / 2, height * 0.86);
    pop();
  }

  // Écran de fin : victoire (le mot OASIS se forme derrière) ou défaite
  showFin(game, victoire) {
    const sc = victoire ? game.scoreFinal : game.calculerScore();
    push();
    if (!victoire) {
      fill(0, 0, 0, 150);
      noStroke();
      rect(0, 0, width, height);
    }
    textAlign(CENTER, CENTER);
    fill(victoire ? color(255, 230, 150) : color(255, 255, 255));
    stroke(40, 25, 10);
    strokeWeight(4);
    textSize(36);
    text(victoire ? "Arrivée à l'oasis !" : "Défaite", width / 2, height * 0.12);
    noStroke();
    textSize(17);
    const y0 = victoire ? height * 0.78 : height * 0.5;
    if (!victoire) text(game.raisonDefaite, width / 2, y0 - 40);
    fill(40, 25, 10, 200);
    rect(width / 2 - 260, y0 - 18, 520, 86, 10);
    fill(255, 244, 220);
    text(`Survivants ${sc.survivants} × 100  +  eau ${sc.eau} × 2  +  bonus temps ${sc.bonusTemps}`, width / 2, y0);
    textSize(24);
    text(`Score : ${sc.total}`, width / 2, y0 + 30);
    textSize(14);
    text("R pour rejouer", width / 2, y0 + 56);
    pop();
  }
}
