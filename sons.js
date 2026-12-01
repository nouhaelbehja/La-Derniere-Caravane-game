// Sons : petits effets sonores synthétisés avec la Web Audio API du navigateur
// (oscillateurs). Aucun fichier audio : pas de problème de droits d'auteur.
// Ce n'est pas un Vehicle : rien n'est dessiné, rien ne bouge.
// Le navigateur n'autorise le son qu'après un geste du joueur : demarrer()
// est appelé au premier clic ou à la première touche. Touche M : couper le son.
class Sons {
  constructor() {
    this.ctx = null;
    this.actif = true;
    // Sortie audio : les haut-parleurs par défaut. L'outil tools/video.mjs la
    // remplace par un mélangeur pour enregistrer les bruitages dans la vidéo.
    this.sortie = null;
  }

  demarrer() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx && AC) this.ctx = new AC();
    else if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  basculer() {
    this.actif = !this.actif;
  }

  // Une note : fréquence (Hz), durée (s), forme d'onde, volume, glissement de
  // fréquence (1 = aucun), départ différé (s)
  note(freq, duree, type = "sine", volume = 0.12, glisse = 1, retard = 0) {
    if (!this.ctx || !this.actif) return;
    const t = this.ctx.currentTime + retard;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glisse !== 1) o.frequency.exponentialRampToValueAtTime(freq * glisse, t + duree);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g);
    g.connect(this.sortie || this.ctx.destination);
    o.start(t);
    o.stop(t + duree);
  }

  // Petite mélodie : liste de fréquences jouées l'une après l'autre
  arpege(frequences, pas = 0.09, type = "triangle") {
    frequences.forEach((f, i) => this.note(f, 0.3, type, 0.1, 1, i * pas));
  }

  eau() {
    this.note(520, 0.15, "sine", 0.12, 1.7);
  }
  oasis() {
    this.arpege([523, 659, 784, 1046]);
  }
  marchand() {
    this.arpege([659, 784], 0.08, "sine");
  }
  attaque() {
    this.note(170, 0.35, "sawtooth", 0.08, 0.5);
  }
  perdu() {
    this.note(260, 0.7, "triangle", 0.12, 0.45);
  }
  retrouve() {
    this.note(587, 0.18, "triangle", 0.1, 1.35);
  }
  choc() {
    this.note(110, 0.12, "square", 0.05, 0.7);
  }
  etape() {
    this.arpege([392, 523, 659, 784], 0.12);
  }
  victoire() {
    this.arpege([523, 659, 784, 1046, 784, 1046, 1318], 0.14);
  }
  defaite() {
    this.arpege([392, 330, 262, 196], 0.2, "sawtooth");
  }
}
