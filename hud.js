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
    "Un marchand (!) sur la piste partage son eau : va à sa rencontre.",
    "Après l'oasis, les oiseaux s'envolent vers la sortie.",
  ];

  show(game) {
    if (game.etat === Game.ETATS.MENU) {
      this.showMenu();
      return;
    }

    this.showCarteEtape(game);
    this.showBarre(game);
    // Pastilles seulement en cours de partie (sur l'écran de fin elles étaient périmées)
    if (game.etat === Game.ETATS.PLAYING || game.etat === Game.ETATS.PAUSED) this.showPastilles(game);

    // Tutoriel intégré à l'étape 1 : un conseil toutes les 6 secondes
    if (game.stage.numero === 1 && game.etat === Game.ETATS.PLAYING) {
      const conseil = Hud.CONSEILS[Math.floor(game.temps / 6) % Hud.CONSEILS.length];
      this.cartouche(conseil, height - 150, 15);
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

  // Carte en haut à gauche : étape, temps, score
  showCarteEtape(game) {
    push();
    contour(2.5);
    fill(43, 29, 18, 215);
    rect(12, 12, 300, 66, 12);
    noStroke();
    fill("#ffd98a");
    textStyle(BOLD);
    textSize(16);
    textAlign(LEFT, TOP);
    text(game.stage.titre, 26, 22);
    textStyle(NORMAL);
    fill(255, 244, 220);
    textSize(14);
    text(`Temps ${this.formatTemps(game.temps)}     Score ${game.calculerScore().total}`, 26, 48);
    pop();
  }

  // Jauge horizontale contourée avec icône-texte et pourcentage
  jauge(x, y, l, valeur, couleur, libelle) {
    contour(2);
    fill(30, 20, 12);
    rect(x, y, l, 16, 8);
    noStroke();
    fill(couleur);
    rect(x + 2, y + 2, Math.max(0, (l - 4) * valeur / 100), 12, 6);
    fill(255, 255, 255, 70);
    rect(x + 4, y + 3, Math.max(0, (l - 8) * valeur / 100), 4, 2);
    fill(255, 244, 220);
    textStyle(BOLD);
    textSize(12);
    textAlign(LEFT, CENTER);
    text(libelle, x, y - 9);
    textAlign(RIGHT, CENTER);
    text(`${Math.round(valeur)} %`, x + l, y - 9);
  }

  // Barre du bas : eau, torche, caravane, touches de formation
  showBarre(game) {
    const L = 720;
    const H = 74;
    const x0 = width / 2 - L / 2;
    const y0 = height - H - 12;
    push();
    contour(3);
    fill(43, 29, 18, 225);
    rect(x0, y0, L, H, 14);

    // Eau (rouge sous 25 %) et torche
    const eauCritique = game.eau < 25 && Math.floor(frameCount / 15) % 2 === 0;
    this.jauge(x0 + 18, y0 + 24, 170, game.eau, eauCritique ? "#e74c3c" : "#3fa7e0", "EAU");
    this.jauge(x0 + 18, y0 + 52, 170, game.torche, game.torcheActive ? "#ffd23f" : "#f39c12", "TORCHE (clic)");

    // Caravane
    const egares = game.camels.length - game.suiveurs.length;
    noStroke();
    fill("#ffd98a");
    textStyle(BOLD);
    textSize(13);
    textAlign(LEFT, CENTER);
    text("CARAVANE", x0 + 216, y0 + 16);
    fill(255, 244, 220);
    textSize(22);
    text(`${game.camels.length}/${game.nbCamelsDepart}`, x0 + 216, y0 + 40);
    textSize(12);
    textStyle(NORMAL);
    fill(egares > 0 ? "#ff7a6a" : "#cdbfa8");
    text(egares > 0 ? `${egares} égaré(s) !` : "aucun égaré", x0 + 216, y0 + 62);

    // Touches de formation N L V, la formation active en or
    const modes = ["N", "L", "V"];
    for (let i = 0; i < 3; i++) {
      const actif = game.formation.mode === modes[i];
      const kx = x0 + 330 + i * 50;
      contour(2.5);
      fill(actif ? "#ffd23f" : "#5a4632");
      rect(kx, y0 + 10, 40, 34, 8);
      noStroke();
      fill(actif ? CONTOUR : "#e8dcc4");
      textStyle(BOLD);
      textSize(20);
      textAlign(CENTER, CENTER);
      text(modes[i], kx + 20, y0 + 28);
    }
    fill(255, 244, 220);
    textStyle(NORMAL);
    textSize(11);
    textAlign(LEFT, CENTER);
    text(Formation.NOMS[game.formation.mode] + " : " + Formation.RESUMES[game.formation.mode], x0 + 330, y0 + 52, L - 345);
    pop();
  }

  // Pastilles d'état au-dessus de la barre (n'apparaissent que si utiles)
  showPastilles(game) {
    const p = [];
    if (game.tempeteProche) p.push(["Tempête proche : passe en V (V) !", "#d35400"]);
    if (game.surPiste) p.push(["Sur l'ancienne piste : eau −30 %", "#27ae60"]);
    if (game.guide.facteurVitesse < 1) p.push(["Virage serré en V : vitesse −20 %", "#e67e22"]);
    if (game.distances > 0) p.push([`${game.distances} dromadaire(s) distancé(s)`, "#c0392b"]);
    if (game.bacASable) p.push(["Bac à sable : glisser = peindre des rochers, B = sortir", "#8e44ad"]);
    push();
    textSize(13);
    textStyle(BOLD);
    let total = 0;
    for (const [t] of p) total += textWidth(t) + 34;
    let x = width / 2 - total / 2;
    const y = height - 112;
    for (const [t, c] of p) {
      const l = textWidth(t) + 24;
      contour(2);
      fill(c);
      rect(x, y - 13, l, 26, 13);
      noStroke();
      fill(255);
      textAlign(CENTER, CENTER);
      text(t, x + l / 2, y);
      x += l + 10;
    }
    pop();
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
    text("P pause · R recommencer · M son · D debug · B bac à sable · O rocher · W chacal · Réglages en haut à droite", width / 2, height * 0.86);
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
    // Les égarés ne sont pas arrivés avec la caravane : ils ne comptent pas
    const egares = game.camels.length - game.suiveurs.length;
    if (egares > 0) {
      textSize(12);
      fill("#ff9a8a");
      text(`(${egares} égaré(s) resté(s) dans le désert : non compté(s))`, width / 2, y0 - 26);
    }
    textSize(24);
    text(`Score : ${sc.total}`, width / 2, y0 + 30);
    textSize(14);
    text("R pour rejouer", width / 2, y0 + 56);
    pop();
  }
}
