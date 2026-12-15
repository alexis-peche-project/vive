// Comptes utilisatrices et sauvegarde en ligne avec Supabase.
// Les données restent aussi dans le navigateur : l'appli fonctionne même hors connexion.
import { SUPABASE_URL, SUPABASE_CLE } from "./config.js";
import { etat, remplacer, reinitialiser, definirSynchro } from "./store.js";

const TABLE = "vive_donnees";
let sb = null, session = null, minuterie = null;
let statut = "local"; // local | attente | ok | erreur

export const actif = () => !!(SUPABASE_URL && SUPABASE_CLE && sb);
export const configure = () => !!(SUPABASE_URL && SUPABASE_CLE);
export const utilisateur = () => session?.user || null;
export const etatSynchro = () => statut;
const urlRetour = () => location.origin + location.pathname;

function signaler(s) {
  statut = s;
  window.dispatchEvent(new CustomEvent("vive-synchro", { detail: s }));
}

/** Charge la bibliothèque Supabase et récupère la session en cours. Renvoie "recuperation" après un lien de mot de passe oublié. */
export async function initialiser() {
  if (!configure()) return null;
  const recuperation = new URLSearchParams(location.search).has("reinit");
  try {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm");
    sb = createClient(SUPABASE_URL, SUPABASE_CLE, { auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    let evenement = null;
    sb.auth.onAuthStateChange((ev, s) => { session = s; if (ev === "PASSWORD_RECOVERY") evenement = "recuperation"; });
    const { data } = await sb.auth.getSession();
    session = data.session;
    if (location.search) history.replaceState(null, "", location.pathname + location.hash);
    definirSynchro(planifier);
    if (session) await chargerDistant();
    return recuperation || evenement === "recuperation" ? "recuperation" : null;
  } catch (e) {
    console.warn("Connexion à Supabase impossible", e);
    sb = null; signaler("erreur");
    return null;
  }
}

async function chargerDistant() {
  const { data, error } = await sb.from(TABLE).select("donnees").eq("user_id", session.user.id).maybeSingle();
  if (error) { console.warn(error); signaler("erreur"); return; }
  if (data?.donnees?.profil) { remplacer(data.donnees, true); signaler("ok"); }
  else if (etat.profil && !etat.profil.demo) await envoyer();
  else signaler("ok");
}

function planifier() {
  if (!sb || !session || !etat.profil || etat.profil.demo) return;
  signaler("attente");
  clearTimeout(minuterie);
  minuterie = setTimeout(envoyer, 800);
}

export async function envoyer() {
  if (!sb || !session || !etat.profil || etat.profil.demo) return;
  const { error } = await sb.from(TABLE).upsert({ user_id: session.user.id, donnees: etat, mis_a_jour: new Date().toISOString() });
  if (error) { console.warn(error); signaler("erreur"); } else signaler("ok");
}

const MESSAGES = [
  [/invalid login credentials/i, "E-mail ou mot de passe incorrect."],
  [/already registered|already been registered|already exists/i, "Un compte existe déjà avec cet e-mail. Connectez-vous."],
  [/email not confirmed/i, "Confirmez d'abord votre adresse avec le lien reçu par e-mail."],
  [/password.*(at least|characters)|weak password/i, "Mot de passe trop court ou trop simple : 8 caractères minimum."],
  [/rate limit|too many|security purposes/i, "Trop de tentatives. Réessayez dans quelques minutes."],
  [/not authorized|email address .* is invalid/i, "L'envoi d'e-mails n'est pas encore activé pour cette adresse. Contactez l'équipe VIVE."],
  [/invalid.*email|unable to validate email/i, "Adresse e-mail invalide."],
  [/failed to fetch|network/i, "Connexion impossible. Vérifiez votre réseau."]
];
const traduire = e => (MESSAGES.find(([r]) => r.test(e?.message || "")) || [null, "Une erreur est survenue : " + (e?.message || "inconnue")])[1];

const MDP_COURT = { erreur: "Mot de passe trop court : 8 caractères minimum." };

export async function inscrire(email, motDePasse) {
  if ((motDePasse || "").length < 8) return MDP_COURT;
  const { data, error } = await sb.auth.signUp({ email, password: motDePasse, options: { emailRedirectTo: urlRetour() } });
  if (error) return { erreur: traduire(error) };
  // Supabase renvoie un compte sans identités si l'e-mail est déjà utilisé (protection anti-énumération)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { erreur: traduire({ message: "already registered" }) };
  session = data.session;
  return { confirmation: !data.session };
}

export async function connecter(email, motDePasse) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: motDePasse });
  if (error) return { erreur: traduire(error) };
  session = data.session;
  await chargerDistant();
  return {};
}

export async function deconnecter() {
  if (sb) await sb.auth.signOut();
  session = null;
  reinitialiser(true);
  signaler("local");
}

export async function motDePasseOublie(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: urlRetour() + "?reinit=1" });
  return error ? { erreur: traduire(error) } : {};
}

export async function changerMotDePasse(motDePasse) {
  if ((motDePasse || "").length < 8) return MDP_COURT;
  const { error } = await sb.auth.updateUser({ password: motDePasse });
  return error ? { erreur: traduire(error) } : {};
}

export async function supprimerDonneesEnLigne() {
  if (!sb || !session) return {};
  const { error } = await sb.from(TABLE).delete().eq("user_id", session.user.id);
  return error ? { erreur: traduire(error) } : {};
}
