// Panneau « Réglages » : accordéon DOM semi-transparent, en haut à droite,
// replié par défaut. Chaque slider affiche libellé, curseur et valeur.
// Les références DOM sont créées une seule fois et les valeurs sont copiées
// dans l'objet `settings` à chaque changement : draw() ne lit jamais le DOM
// (P5JS_BEST_PRACTICES 2.6).
class SettingsPanel {
  // definitions : [{ groupe, cle, libelle, min, max, pas }]
  // settings    : objet partagé avec le jeu (valeurs courantes)
  // onDebug     : appelé quand la case « Mode Debug » change
  constructor(definitions, settings, onDebug) {
    this.racine = document.createElement("div");
    this.racine.className = "panneau";

    this.bouton = document.createElement("button");
    this.bouton.className = "panneau__titre";
    this.bouton.textContent = "Réglages ▸";
    this.racine.appendChild(this.bouton);

    this.contenu = document.createElement("div");
    this.contenu.className = "panneau__contenu";
    this.contenu.hidden = true; // replié par défaut
    this.racine.appendChild(this.contenu);

    this.bouton.addEventListener("click", () => {
      this.contenu.hidden = !this.contenu.hidden;
      this.bouton.textContent = this.contenu.hidden ? "Réglages ▸" : "Réglages ▾";
    });

    // Case Mode Debug, synchronisée avec la touche D par setDebug()
    const ligneDebug = document.createElement("label");
    ligneDebug.className = "panneau__debug";
    this.caseDebug = document.createElement("input");
    this.caseDebug.type = "checkbox";
    this.caseDebug.addEventListener("change", () => onDebug(this.caseDebug.checked));
    ligneDebug.append(this.caseDebug, " Mode Debug (touche D)");
    this.contenu.appendChild(ligneDebug);

    // Un groupe (fieldset) par thème
    const groupes = {};
    for (const def of definitions) {
      if (!groupes[def.groupe]) {
        const fs = document.createElement("fieldset");
        const legende = document.createElement("legend");
        legende.textContent = def.groupe;
        fs.appendChild(legende);
        this.contenu.appendChild(fs);
        groupes[def.groupe] = fs;
      }
      groupes[def.groupe].appendChild(this.creerSlider(def, settings));
    }

    const aide = document.createElement("p");
    aide.className = "panneau__aide";
    aide.textContent = "Le nombre de dromadaires s'applique à la prochaine partie (R).";
    this.contenu.appendChild(aide);

    document.body.appendChild(this.racine);
  }

  creerSlider(def, settings) {
    const ligne = document.createElement("div");
    ligne.className = "panneau__ligne";

    const libelle = document.createElement("span");
    libelle.textContent = def.libelle;

    const curseur = document.createElement("input");
    curseur.type = "range";
    curseur.min = def.min;
    curseur.max = def.max;
    curseur.step = def.pas;
    curseur.value = settings[def.cle];
    curseur.dataset.cle = def.cle;

    const valeur = document.createElement("output");
    valeur.textContent = settings[def.cle];

    // Mise à jour seulement quand la valeur change (pas à 60 Hz)
    curseur.addEventListener("input", () => {
      settings[def.cle] = Number(curseur.value);
      valeur.textContent = curseur.value;
    });

    ligne.append(libelle, curseur, valeur);
    return ligne;
  }

  // Vrai si l'élément DOM appartient au panneau (pour ignorer les clics de jeu)
  contient(element) {
    return element instanceof Node && this.racine.contains(element);
  }

  setDebug(actif) {
    this.caseDebug.checked = actif;
  }

  get ouvert() {
    return !this.contenu.hidden;
  }
}
