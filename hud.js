// HUD : informations de la partie dessinées sur le canvas, en haut à gauche.
// Ce n'est pas un Vehicle : il est fixe à l'écran et ne bouge jamais.
class Hud {
  show(game) {
    const lignes = [
      `Eau : ${Math.round(game.eau)} %`,
      `Dromadaires : ${game.camels.length} / ${game.nbCamelsDepart}  (égarés : ${game.camels.length - game.suiveurs.length})`,
      `Torche : ${Math.round(game.torche)} %  (clic maintenu)`,
      game.stage.titre,
      `Formation : ${game.nomFormation()}`,
      `   ${game.resumeFormation()}`,
      game.surPiste ? "Sur l'ancienne piste : eau −30 %" : "Hors piste",
      `Chocs contre les rochers : ${game.chocs}`,
      `Dromadaires distancés : ${game.distances}`,
      `Score : ${game.score}`,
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

    // Bandeau du titre de l'étape
    if (game.bandeau && millis() < game.bandeau.fin) {
      push();
      noStroke();
      fill(40, 25, 10, 190);
      rect(width / 2 - 260, height / 2 - 140, 520, 50, 10);
      fill(255, 244, 220);
      textAlign(CENTER, CENTER);
      textSize(24);
      text(game.bandeau.texte, width / 2, height / 2 - 115);
      pop();
    }

    if (game.etat === Game.ETATS.WON) {
      push();
      fill(255, 244, 220);
      stroke(40, 25, 10);
      strokeWeight(4);
      textAlign(CENTER, CENTER);
      textSize(32);
      text("Arrivée à l'oasis !", width / 2, 60);
      pop();
    }

    if (game.etat === Game.ETATS.LOST) {
      push();
      fill(0, 0, 0, 150);
      rect(0, 0, width, height);
      fill(255);
      textAlign(CENTER, CENTER);
      textSize(32);
      text("Défaite", width / 2, height / 2 - 20);
      textSize(16);
      text(game.raisonDefaite + " — R pour recommencer", width / 2, height / 2 + 20);
      pop();
    }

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
}
