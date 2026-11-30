// Outils de dessin partagés : style « cartoon vu de dessus » (contour sombre
// épais, couleurs franches, ombre portée). Ce ne sont que des fonctions de
// rendu, sans classe ni comportement : chaque show() les appelle entre push() et pop().

// Couleur de contour commune à tous les personnages et objets
const CONTOUR = "#3b2414";

// Ombre portée douce sous un objet (à appeler après translate, avant rotate)
function ombrePortee(largeur, hauteur, dx = 3, dy = 5) {
  noStroke();
  fill(60, 35, 15, 55);
  ellipse(dx, dy, largeur, hauteur);
}

// Contour cartoon : trait sombre d'épaisseur donnée
function contour(epaisseur = 2.5) {
  stroke(CONTOUR);
  strokeWeight(epaisseur);
}

// Trait épais avec contour (bâton, cou, queue...) : un trait sombre large,
// puis le même trait plus fin dans la couleur voulue
function traitContoure(x1, y1, x2, y2, epaisseur, couleur) {
  stroke(CONTOUR);
  strokeWeight(epaisseur + 3);
  line(x1, y1, x2, y2);
  stroke(couleur);
  strokeWeight(epaisseur);
  line(x1, y1, x2, y2);
}

// Vue 3/4 (fausse 3D) : chaque personnage a ses pieds au sol (sa position
// pos, utilisée par tous les algorithmes) et son corps dessiné h pixels
// plus haut. Le dessin change, les positions et les forces ne changent pas.

// Pattes : relie au sol des points du corps (repère du personnage, tourné
// selon son cap) au corps situé h pixels plus haut. Petit balancement si
// le personnage avance (phase = distance parcourue).
function pattes(points, cap, h, couleur, epaisseur = 3, phase = 0) {
  const c = Math.cos(cap);
  const s = Math.sin(cap);
  for (let i = 0; i < points.length; i++) {
    const [lx, ly] = points[i];
    const balance = Math.sin(phase + i * Math.PI) * 2.5;
    const px = (lx + balance) * c - ly * s;
    const py = (lx + balance) * s + ly * c;
    traitContoure(px, py, px, py - h, epaisseur, couleur);
  }
}

// Bulle ronde avec un symbole (« ! », « ? »...) au-dessus d'un personnage
function bulle(x, y, symbole, fond) {
  push();
  contour(2);
  fill(fond);
  circle(x, y, 18);
  noStroke();
  fill(CONTOUR);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(13);
  text(symbole, x, y + 1);
  pop();
}
