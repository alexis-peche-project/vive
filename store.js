// Stockage des données dans le navigateur (localStorage). Rien n'est envoyé sur un serveur.
const CLE = "vive-donnees-v1";

const defaut = () => ({
  version: 1,
  profil: null,      // { prenom, sport, contraception, cycle, regles, objectif, eau, seancesSemaine, depuis }
  regles: [],        // dates de début des règles, "AAAA-MM-JJ"
  jours: {},         // "AAAA-MM-JJ" -> { energie, sommeil, douleurs, humeur, symptomes[], note, eau, decalage }
  seances: []        // { id, date, duree (s), rpe, niveau, externe? }
});

function charger() {
  try {
    const t = localStorage.getItem(CLE);
    if (t) return Object.assign(defaut(), JSON.parse(t));
  } catch (e) { console.warn("Lecture impossible", e); }
  return defaut();
}

export const etat = charger();

// Fonction appelée après chaque enregistrement (synchronisation en ligne, voir compte.js)
let surSauvegarde = null;
export const definirSynchro = f => { surSauvegarde = f; };

export function sauver(silencieux = false) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); }
  catch (e) { console.warn("Enregistrement impossible", e); }
  if (!silencieux && surSauvegarde) surSauvegarde();
}

export function jour(date) {
  return etat.jours[date] || (etat.jours[date] = {});
}

export function remplacer(d, silencieux = false) {
  Object.keys(etat).forEach(k => delete etat[k]);
  Object.assign(etat, defaut(), d);
  sauver(silencieux);
}

export const reinitialiser = (silencieux = false) => remplacer(defaut(), silencieux);
