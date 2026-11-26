// Logique de l'application : cycle, recommandation de séance, alertes et statistiques.
import { etat } from "./store.js";
import { PHASES, SEANCES, DOULEURS, SYMPTOMES } from "./contenu.js";
import { aujourdHui, decaler, diffJours, hFmt, moyenne, virgule } from "./util.js";

export const debuts = () => [...etat.regles].sort();
export const longueur = () => etat.profil?.cycle || 28;
export const dureeRegles = () => etat.profil?.regles || 5;

export function phaseDuJour(jour, L, R) {
  const ovu = Math.max(R + 3, L - 14);
  if (jour <= R) return "regles";
  if (jour < ovu - 1) return "folli";
  if (jour <= ovu + 1) return "ovu";
  if (jour <= L) return "luteale";
  return "retard";
}

/** Où en est le cycle à une date donnée. */
export function infoCycle(date) {
  if (etat.profil?.contraception) return { mode: "hormonal" };
  const s = debuts().filter(x => x <= date);
  if (!s.length) return { mode: "inconnu" };
  const debut = s[s.length - 1];
  const jour = diffJours(debut, date) + 1;
  const L = longueur(), R = dureeRegles();
  const id = phaseDuJour(jour, L, R);
  const prochaine = decaler(debut, L);
  return { mode: "naturel", debut, jour, L, R, id, phase: PHASES[id], prochaine,
    dans: diffJours(date, prochaine), retard: Math.max(0, jour - L) };
}

/** Phase réelle (passé) ou prévue (futur) pour le calendrier. */
export function phasePour(date) {
  if (etat.profil?.contraception) return null;
  const s = debuts();
  if (!s.length || date < s[0]) return null;
  const auj = aujourdHui();
  const prevu = date > auj;
  if (prevu && infoCycle(auj).retard > 0) return null;
  const debut = s.filter(x => x <= date).pop();
  const L = longueur(), R = dureeRegles();
  let jour = diffJours(debut, date) + 1;
  if (prevu && jour > L) jour = ((jour - 1) % L) + 1;
  return { id: phaseDuJour(jour, L, R), jour, prevu };
}

export function estEnRegles(date) {
  const R = dureeRegles();
  return debuts().some(d => d <= date && diffJours(d, date) < R);
}

export function cycleMoyen() {
  const s = debuts(), ecarts = [];
  for (let i = 1; i < s.length; i++) {
    const e = diffJours(s[i - 1], s[i]);
    if (e >= 18 && e <= 50) ecarts.push(e);
  }
  return ecarts.length ? { moy: Math.round(moyenne(ecarts)), min: Math.min(...ecarts), max: Math.max(...ecarts), n: ecarts.length } : null;
}

export function basculerRegles(date, actif) {
  const i = etat.regles.indexOf(date);
  if (actif && i < 0) etat.regles.push(date);
  if (!actif && i >= 0) etat.regles.splice(i, 1);
  etat.regles.sort();
  const c = cycleMoyen();
  if (c && c.n >= 2 && etat.profil) etat.profil.cycle = c.moy;
}

/** Choix de la séance du jour selon le ressenti, la charge récente et le sport préféré. */
export function recommandation(date = aujourdHui()) {
  const j = etat.jours[date];
  const ck = !!(j && j.energie != null);
  const c = infoCycle(date);
  const raisons = [];
  let n;
  if (!ck) {
    n = 2;
    raisons.push("Faites votre check-in pour une séance vraiment adaptée à votre forme");
  } else {
    const { energie: e, sommeil: s, douleurs: d = 0, humeur: h = 1 } = j;
    const score = (e - 1) / 9 * 40 + Math.min(Math.max((s - 5) / 3, 0), 1) * 30 + h / 2 * 15 + (3 - d) / 3 * 15;
    n = score >= 80 ? 3 : score >= 58 ? 2 : score >= 38 ? 1 : 0;
    if (d >= 2) { n = Math.min(n, 1); raisons.push(`Douleurs ${DOULEURS[d].toLowerCase()} : on évite les efforts violents`); }
    if (d === 3) n = 0;
    if (s < 6.5) raisons.push(`Nuit courte (${hFmt(s)}) : récupération incomplète`);
    if (e >= 8) raisons.push(`Énergie élevée (${e}/10)`);
    else if (e <= 4) raisons.push(`Énergie basse (${e}/10)`);
    else raisons.push(`Énergie correcte (${e}/10)`);
    if (s >= 7.5) raisons.push(`Bonne nuit de sommeil (${hFmt(s)})`);
    if (h === 0) raisons.push("Moral bas : bouger en douceur aide souvent");
  }
  // Charge d'entraînement récente
  const hier = decaler(date, -1);
  if (etat.seances.some(x => x.date === hier && x.rpe >= 5) && n > 1) {
    n--; raisons.unshift("Séance d'hier jugée épuisante : on lève le pied");
  }
  const intenses = etat.seances.filter(x => x.date < date && diffJours(x.date, date) <= 3 && x.niveau === 3);
  if (intenses.length >= 2 && n === 3) { n = 2; raisons.unshift("Déjà deux séances intenses ces trois derniers jours"); }
  if (c.mode === "naturel" && c.id !== "retard") raisons.push(`Jour ${c.jour}, ${c.phase.court} : prise en compte, mais vos sensations passent avant`);
  if (c.mode === "hormonal") raisons.push("Contraception hormonale : la séance repose sur votre ressenti du jour");

  const decalage = j?.decalage || 0;
  let nf = Math.max(0, Math.min(3, n + decalage));
  if (ck && j.douleurs === 3) nf = Math.min(nf, 1);
  return { n: nf, base: n, decalage, seance: choisirSeance(nf, date), raisons: raisons.slice(0, 4), checkin: ck };
}

export function choisirSeance(n, date) {
  const pref = etat.profil?.sport || "mixte";
  const niveau = SEANCES.filter(s => s.niveau === n);
  let liste = niveau.filter(s => s.type === pref);
  if (!liste.length && pref !== "mixte") liste = SEANCES.filter(s => s.type === pref && s.niveau === n - 1);
  if (!liste.length) {
    liste = niveau;
    const derniere = [...etat.seances].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const typeDernier = SEANCES.find(x => x.id === derniere?.id)?.type;
    const autres = liste.filter(s => s.type !== typeDernier);
    if (autres.length) liste = autres;
  }
  return liste[Math.abs(diffJours("2026-01-05", date)) % liste.length];
}

export function alertes(date = aujourdHui()) {
  const out = [];
  const j = etat.jours[date];
  const c = infoCycle(date);
  if (j?.douleurs === 3) out.push({ type: "alerte", titre: "Douleurs fortes",
    texte: "Si c'est fréquent pendant vos règles, parlez-en à un médecin ou une sage-femme. Des douleurs intenses peuvent avoir une cause qui se soigne, comme l'endométriose." });
  if (c.mode === "naturel") {
    if (c.jour >= 90) out.push({ type: "alerte", titre: "Pas de règles depuis plus de 3 mois",
      texte: "Parlez-en à un professionnel de santé. Chez les sportives, une absence de règles peut signaler un apport d'énergie insuffisant par rapport à l'entraînement (RED-S). Si une grossesse est possible, faites un test." });
    else if (c.retard >= 7) out.push({ type: "info", titre: `Règles en retard de ${c.retard} jours`,
      texte: "Le stress, la fatigue ou une période d'entraînement chargée peuvent décaler le cycle. Si une grossesse est possible, faites un test. Notez vos règles dès qu'elles arrivent." });
  }
  if (j?.symptomes?.includes("Fuites à l'effort")) out.push({ type: "info", titre: "Fuites à l'effort",
    texte: "C'est fréquent chez les sportives et ça se travaille. Le programme « Pilates & périnée » peut aider, et une kinésithérapeute ou une sage-femme peut vous proposer une rééducation." });
  return out;
}

/* ---------- statistiques ---------- */
export function energieParPhase() {
  const acc = {};
  for (const [d, j] of Object.entries(etat.jours)) {
    if (j.energie == null) continue;
    const p = phasePour(d);
    if (!p || p.prevu || p.id === "retard") continue;
    (acc[p.id] ||= []).push(j.energie);
  }
  return ["regles", "folli", "ovu", "luteale"].map(id => ({ id, moy: moyenne(acc[id] || []), n: (acc[id] || []).length }));
}

export function enseignement() {
  const vals = Object.values(etat.jours).filter(j => j.energie != null && j.sommeil != null);
  const court = vals.filter(j => j.sommeil < 6.5).map(j => j.energie);
  const long = vals.filter(j => j.sommeil >= 7).map(j => j.energie);
  if (court.length < 3 || long.length < 3) return null;
  const ecart = moyenne(long) - moyenne(court);
  if (ecart >= 0.8) return `Après une nuit de moins de 6 h 30, votre énergie baisse en moyenne de ${virgule(ecart)} point${ecart >= 2 ? "s" : ""} sur 10. Chez vous, le sommeil pèse lourd.`;
  return "Pour l'instant, la durée de votre sommeil influence peu votre énergie du lendemain.";
}

export function symptomesFrequents(depuis) {
  const compte = Object.fromEntries(SYMPTOMES.map(s => [s, 0]));
  for (const [d, j] of Object.entries(etat.jours)) {
    if (depuis && d < depuis) continue;
    (j.symptomes || []).forEach(s => { if (s in compte) compte[s]++; });
  }
  return Object.entries(compte).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
}

export function serie() {
  let d = aujourdHui(), n = 0;
  const actif = x => etat.jours[x]?.energie != null || etat.seances.some(s => s.date === x);
  if (!actif(d)) d = decaler(d, -1);
  while (actif(d)) { n++; d = decaler(d, -1); }
  return n;
}

export function seancesSemaine() {
  const auj = aujourdHui();
  const jourSemaine = (new Date().getDay() + 6) % 7;
  const lundi = decaler(auj, -jourSemaine);
  return etat.seances.filter(s => s.date >= lundi && s.date <= auj).length;
}

export function minutesMois() {
  const m = aujourdHui().slice(0, 7);
  return Math.round(etat.seances.filter(s => s.date.startsWith(m)).reduce((a, s) => a + (s.duree || 0), 0) / 60);
}
