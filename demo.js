// Données de démonstration : deux cycles et demi d'historique pour présenter l'application.
import { remplacer } from "./store.js";
import { SEANCES } from "./contenu.js";
import { aujourdHui, decaler, diffJours } from "./util.js";
import { phaseDuJour } from "./moteur.js";

function aleatoire(graine) {
  return () => { graine |= 0; graine = (graine + 0x6D2B79F5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function chargerDemo() {
  const rnd = aleatoire(42);
  const auj = aujourdHui();
  const d3 = decaler(auj, -5);           // aujourd'hui = jour 6 du cycle
  const d2 = decaler(d3, -29);
  const d1 = decaler(d2, -27);
  const regles = [d1, d2, d3];
  const jours = {}, seances = [];
  const base = { regles: 5, folli: 7.4, ovu: 8, luteale: 6.2 };

  for (let k = diffJours(d1, auj); k >= 1; k--) {
    const date = decaler(auj, -k);
    const debut = regles.filter(r => r <= date).pop();
    const jour = diffJours(debut, date) + 1;
    const ph = phaseDuJour(jour, 28, 5);
    if (rnd() < 0.15) continue;                       // quelques jours sans check-in
    const sommeil = Math.round((5.5 + rnd() * 3) * 2) / 2;
    let energie = (base[ph] ?? 6) + (sommeil - 7) * 1.1 + (rnd() - 0.5) * 2;
    energie = Math.max(1, Math.min(10, Math.round(energie)));
    const douleurs = ph === "regles" ? (jour <= 2 ? 2 : jour === 3 ? 1 : 0) : 0;
    const symptomes = [];
    if (ph === "regles" && jour <= 2) symptomes.push("Crampes");
    if (ph === "regles" && rnd() < 0.5) symptomes.push("Fatigue");
    if (ph === "luteale" && jour > 22 && rnd() < 0.5) symptomes.push("Envies de sucre");
    if (ph === "luteale" && jour > 24 && rnd() < 0.4) symptomes.push("Ballonnements");
    if (sommeil < 6 && rnd() < 0.5) symptomes.push("Fatigue");
    jours[date] = { energie, sommeil, douleurs, humeur: energie >= 7 ? 2 : energie >= 4 ? 1 : 0,
      symptomes: [...new Set(symptomes)], eau: 4 + Math.floor(rnd() * 5) };
    if (rnd() < 0.45) {
      const niveau = energie >= 8 ? 3 : energie >= 6 ? 2 : energie >= 4 ? 1 : 0;
      const choix = SEANCES.filter(s => s.niveau === niveau);
      const s = choix[Math.floor(rnd() * choix.length)];
      seances.push({ id: s.id, date, duree: s.duree * 60, rpe: Math.min(5, Math.max(1, niveau + 1 + Math.round(rnd() - 0.3))), niveau });
    }
  }
  jours[decaler(auj, -3)].note = "Crampes fortes le matin, mieux après la séance de mobilité.";

  remplacer({
    profil: { prenom: "Emma", sport: "mixte", contraception: false, cycle: 28, regles: 5,
      objectif: "Courir 10 km au printemps", eau: 2000, seancesSemaine: 3, depuis: d1, demo: true },
    regles, jours, seances
  });
}
