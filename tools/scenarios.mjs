// Scénarios de test, un par tâche. verify.mjs les exécute TOUS à chaque fois
// (détection des régressions). Chaque scénario vérifie des faits mesurables
// lus dans window.__game, pas seulement le chargement de la page.
//
// Un scénario reçoit (page, outils) et lève une erreur si un critère échoue.

export const scenarios = [
  {
    tache: 1,
    nom: "Squelette : un Vehicle du prof en wander, touche D",
    async run(page, { attendre, verifier }) {
      const n = await page.evaluate(() => window.__game.vehicles.length);
      verifier(n === 1, `1 véhicule attendu, ${n} trouvé`);

      const a = await page.evaluate(() => window.__game.vehicles[0]);
      await attendre(1000);
      const b = await page.evaluate(() => window.__game.vehicles[0]);
      const deplacement = Math.hypot(b.x - a.x, b.y - a.y);
      verifier(deplacement > 5, `le véhicule doit bouger (déplacement ${deplacement.toFixed(1)} px en 1 s)`);

      verifier((await page.evaluate(() => window.__game.debug)) === false, "debug doit être désactivé au départ");
      await page.keyboard.press("d");
      verifier((await page.evaluate(() => window.__game.debug)) === true, "D doit activer le debug");
      await page.keyboard.press("d");
      verifier((await page.evaluate(() => window.__game.debug)) === false, "D doit désactiver le debug");

      // MODIF D1 : flee inverse la vitesse désirée, pas la force.
      // Véhicule en (100,100) qui va vers le bas (vel = (0,2)), cible à sa droite.
      // desired = (-4, 0) ; force = desired - vel = (-4, -2) -> composante y NÉGATIVE
      // (il freine sa vitesse actuelle). L'ancienne version (-seek) donnait y > 0.
      const f = await page.evaluate(() => {
        const v = new Vehicle(100, 100, 4, 0.2);
        v.vel.set(0, 2);
        const force = v.flee(createVector(200, 100));
        return { x: force.x, y: force.y, mag: force.mag() };
      });
      verifier(f.x < 0 && f.y < 0, `flee doit donner x<0 et y<0, obtenu (${f.x.toFixed(3)}, ${f.y.toFixed(3)})`);
      verifier(Math.abs(f.mag - 0.2) < 1e-6, `flee doit être limitée à maxForce (0.2), obtenu ${f.mag.toFixed(3)}`);
    },
  },
];

// Passe le jeu en mode debug (pour la capture « debug.png »)
export async function activerDebug(page) {
  if (!(await page.evaluate(() => window.__game.debug))) await page.keyboard.press("d");
}

export async function desactiverDebug(page) {
  if (await page.evaluate(() => window.__game.debug)) await page.keyboard.press("d");
}
