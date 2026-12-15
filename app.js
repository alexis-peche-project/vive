// VIVE : application monopage (routage par #/), sans serveur ni dépendance.
import { etat, sauver, jour, remplacer, reinitialiser } from "./store.js";
import { PHASES, SEANCES, TYPES, NUTRITION, RECUP, SYMPTOMES, DOULEURS, HUMEURS, NIVEAUX } from "./contenu.js";
import * as M from "./moteur.js";
import { chargerDemo } from "./demo.js";
import * as Compte from "./compte.js";
import { aujourdHui, decaler, diffJours, parseIso, iso, fmtLong, fmtCourt, fmtComplet, hFmt, mmss, esc, moyenne, virgule, pad } from "./util.js";

const vue = document.getElementById("vue");
const ui = { cyc: "suivi", mois: null, jourSel: null, filtre: "tout", confirmer: false };
let lecteur = null, respiration = null;

const SALUT = ["Journée récupération, prenez soin de vous", "On y va en douceur aujourd'hui", "Une bonne journée pour bouger", "Belle énergie aujourd'hui !"];
const STATUT = ["Rouge : repos ou récupération", "Orange : séance allégée", "Vert : séance normale", "Vert : prête pour une séance exigeante"];
const SPORTS = { mixte: "Un peu de tout", course: "Course à pied", renfo: "Renforcement", yoga: "Yoga", cardio: "Cardio" };
const PUBLIQUES = ["bienvenue", "connexion", "mot-de-passe", "nouveau-mdp"];
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const ico = (id, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const seanceParId = id => SEANCES.find(s => s.id === id);

/* ================= routage ================= */
function route(garderScroll = false) {
  const [page = "", param] = location.hash.replace(/^#\/?/, "").split("/");
  const publique = PUBLIQUES.includes(page);
  if (!etat.profil && !publique) { location.replace("#/bienvenue"); return; }
  if (etat.profil && (page === "bienvenue" || (page === "connexion" && Compte.utilisateur()))) { location.replace("#/"); return; }
  if (lecteur && page !== "seance") arreterLecteur();
  if (respiration) arreterRespiration();
  const vues = { "": accueil, bienvenue, connexion, "mot-de-passe": motDePasse, "nouveau-mdp": nouveauMdp, compte: creerCompte, cycle, seances, seance: () => seance(param), "bien-etre": () => bienEtre(param || "hydratation"), profil, resume };
  const y = window.scrollY;
  document.body.dataset.page = publique ? "bienvenue" : (page || "accueil");
  vue.innerHTML = (vues[page] || accueil)();
  document.querySelectorAll(".nav a[data-page]").forEach(a => a.setAttribute("aria-current", a.dataset.page === ({ seance: "seances", resume: "profil" }[page] || page || "accueil") ? "page" : "false"));
  document.title = { "": "VIVE", cycle: "Mon cycle · VIVE", seances: "Séances · VIVE", seance: "Séance · VIVE", "bien-etre": "Bien-être · VIVE", profil: "Profil · VIVE", resume: "Résumé médical · VIVE", bienvenue: "Bienvenue · VIVE" }[page] || "VIVE";
  if (garderScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); vue.focus({ preventScroll: true }); }
}
const rendre = () => route(true);
window.addEventListener("hashchange", () => route());

/* ================= composants ================= */
function carteSeance(s, badge, href) {
  const tag = href ? "a" : "div";
  return `<${tag} class="seance-carte" ${href ? `href="${href}"` : ""} style="background:${s.grad}">
    <svg class="deco" aria-hidden="true"><use href="#${s.icone}"/></svg>
    ${badge ? `<span class="badge">${ico("i-goutte-p", "ico mini")}${esc(badge)}</span>` : ""}
    <h3>${s.titre}</h3><span class="st">${s.sousTitre}</span>
    <span class="meta"><span>${ico("i-horloge", "ico mini")} ${s.duree} min</span><span>${s.public}</span><span>${TYPES[s.type].nom}</span></span>
    ${href ? `<span class="fleche">${ico("i-chev")}</span>` : ""}
  </${tag}>`;
}

function alerteHtml(a) {
  return `<div class="alerte ${a.type}" role="note"><b>${a.titre}.</b> ${a.texte}</div>`;
}

function carteCycle(c) {
  if (c.mode === "hormonal") return `<a class="carte carte-cycle" href="#/cycle"><span class="goutte">${ico("i-goutte-p")}</span><span class="txt"><small>Votre cycle</small><b>Contraception hormonale</b><small>Vos séances reposent sur votre ressenti du jour</small></span>${ico("i-chev")}</a>`;
  if (c.mode === "inconnu") return `<a class="carte carte-cycle" href="#/cycle"><span class="goutte">${ico("i-goutte-p")}</span><span class="txt"><small>Votre cycle</small><b>Ajoutez vos dernières règles</b><small>Pour suivre vos phases et vos prévisions</small></span>${ico("i-chev")}</a>`;
  const droite = c.id === "retard" ? `Attendues depuis ${c.retard} j` : c.dans === 1 ? "Règles demain" : `Règles dans ${c.dans} j`;
  return `<a class="carte carte-cycle" href="#/cycle"><span class="goutte">${ico("i-goutte-p")}</span><span class="txt"><small>Votre cycle</small><b>${c.phase.nom}</b><small>Jour ${c.jour} sur ${c.L}</small></span><span class="voir">${droite} ${ico("i-chev", "ico mini")}</span></a>`;
}

function tuile(icone, libelle, valeur, pct, couleur) {
  return `<button class="tuile" type="button" data-action="checkin">${ico(icone)}<small>${libelle}</small><b>${valeur}</b><span class="jauge"><i style="width:${pct}%;background:${couleur}"></i></span></button>`;
}

function eauVerres(date) { return etat.jours[date]?.eau || 0; }
function objectifVerres() { return Math.round((etat.profil?.eau || 2000) / 250); }
const litres = v => virgule(v * 0.25, 2) + " L";

/* ================= bienvenue ================= */
function bienvenue() {
  const auj = aujourdHui();
  const avecCompte = Compte.actif() && !Compte.utilisateur();
  return `<section class="bienvenue">
    <div class="intro">
      ${logoSvg("logo-grand")}
      <div class="mot">VIVE</div>
      <p class="devise">BOUGER · ÉQUILIBRER · RAYONNER</p>
      <h1>Une vie plus alignée avec votre cycle.</h1>
      <p>Sport, nutrition et bien-être s'adaptent à votre cycle et surtout à ce que vous ressentez chaque jour.</p>
      ${illustration()}
    </div>
    <form class="carte formulaire" id="f-bienvenue">
      <h2>Créons votre profil</h2>
      <p class="sous">${Compte.actif() ? "Deux minutes. Vos données sont sauvegardées dans votre compte et restent privées." : "Deux minutes. Vos données restent sur cet appareil."}</p>
      ${avecCompte ? `<p class="sous">Déjà un compte ? <a class="lien" href="#/connexion">Se connecter</a></p>
      <label class="champ">Adresse e-mail<input type="email" name="email" required autocomplete="email"></label>
      <label class="champ">Mot de passe<input type="password" name="mdp" required minlength="8" autocomplete="new-password"><small>8 caractères minimum</small></label>` : ""}
      <label class="champ">Votre prénom<input name="prenom" required maxlength="30" autocomplete="given-name"></label>
      <label class="champ">Votre sport principal
        <select name="sport">${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <fieldset class="champ"><legend>Prenez-vous une contraception hormonale ?</legend>
        <div class="choix c2"><label class="opt"><input type="radio" name="contraception" value="non" checked><span>Non</span></label><label class="opt"><input type="radio" name="contraception" value="oui"><span>Oui</span></label></div>
        <small>Pilule, implant, DIU hormonal, anneau ou patch : pas de phases naturelles, VIVE se base sur votre ressenti.</small></fieldset>
      <div class="si-naturel">
        <label class="champ">Date du début de vos dernières règles<input type="date" name="derniere" max="${auj}"></label>
        <div class="deux">
          <label class="champ">Durée du cycle (jours)<input type="number" name="cycle" min="21" max="45" value="28" required></label>
          <label class="champ">Durée des règles (jours)<input type="number" name="regles" min="2" max="9" value="5" required></label>
        </div>
      </div>
      <p class="msg-form" id="msg" role="alert" hidden></p>
      <button class="btn plein" type="submit">${avecCompte ? "Créer mon compte" : "Commencer"} ${ico("i-chev", "ico mini")}</button>
      <button class="btn clair plein" type="button" data-action="demo">Explorer sans compte, avec des données de démonstration</button>
      <p class="mention">VIVE donne des conseils de sport et de bien-être. Elle ne remplace pas l'avis d'un professionnel de santé.</p>
    </form>
  </section>`;
}

/* ================= pages de compte ================= */
function pageCompte(titre, sous, form) {
  return `<section class="page-compte">
    <a href="#/" class="marque-compte" aria-label="VIVE">${logoSvg("logo-petit")}<span>VIVE</span></a>
    <div class="carte formulaire">
      <h1>${titre}</h1>
      ${sous ? `<p class="sous">${sous}</p>` : ""}
      ${Compte.actif() ? form : `<p class="alerte info">Les comptes ne sont pas encore activés sur ce site. <a class="lien" href="#/bienvenue">Continuer sans compte</a></p>`}
    </div>
  </section>`;
}
const champsCompte = (nouveau) => `<label class="champ">Adresse e-mail<input type="email" name="email" required autocomplete="email"></label>
  <label class="champ">Mot de passe<input type="password" name="mdp" required ${nouveau ? 'minlength="8" autocomplete="new-password"' : 'autocomplete="current-password"'}>${nouveau ? "<small>8 caractères minimum</small>" : ""}</label>
  <p class="msg-form" id="msg" role="alert" hidden></p>`;

function connexion() {
  return pageCompte("Se connecter", "Retrouvez votre profil et votre historique sur cet appareil.", `<form id="f-connexion" class="formulaire">
    ${champsCompte(false)}
    <button class="btn plein" type="submit">Se connecter</button>
    <a class="lien" href="#/mot-de-passe">Mot de passe oublié ?</a>
    <p class="sous">Pas encore de compte ? <a class="lien" href="#/${etat.profil ? "compte" : "bienvenue"}">Créer un compte</a></p>
  </form>`);
}
function motDePasse() {
  return pageCompte("Mot de passe oublié", "Indiquez votre e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.", `<form id="f-oubli" class="formulaire">
    <label class="champ">Adresse e-mail<input type="email" name="email" required autocomplete="email"></label>
    <p class="msg-form" id="msg" role="alert" hidden></p>
    <button class="btn plein" type="submit">Recevoir le lien</button>
    <a class="lien" href="#/connexion">Retour à la connexion</a>
  </form>`);
}
function nouveauMdp() {
  return pageCompte("Nouveau mot de passe", Compte.utilisateur() ? "Choisissez votre nouveau mot de passe." : "Ce lien n'est plus valable. Ouvrez-le dans le navigateur où vous avez fait la demande, ou demandez-en un nouveau.", Compte.utilisateur() ? `<form id="f-nouveau-mdp" class="formulaire">
    <label class="champ">Nouveau mot de passe<input type="password" name="mdp" required minlength="8" autocomplete="new-password"><small>8 caractères minimum</small></label>
    <p class="msg-form" id="msg" role="alert" hidden></p>
    <button class="btn plein" type="submit">Enregistrer</button>
  </form>` : `<a class="btn plein" href="#/mot-de-passe">Recevoir un nouveau lien</a>`);
}
function creerCompte() {
  return pageCompte("Sauvegarder mon profil", "Créez un compte pour retrouver vos données sur tous vos appareils. Votre historique actuel sera conservé.", Compte.utilisateur() ? `<p class="sous">Vous êtes déjà connectée.</p><a class="btn plein" href="#/profil">Retour au profil</a>` : `<form id="f-compte" class="formulaire">
    ${champsCompte(true)}
    <button class="btn plein" type="submit">Créer mon compte</button>
    <p class="sous">Déjà un compte ? <a class="lien" href="#/connexion">Se connecter</a> (les données du compte remplaceront celles de cet appareil)</p>
  </form>`);
}

function message(texte, type = "erreur") {
  const el = document.getElementById("msg"); if (!el) return;
  el.hidden = !texte; el.textContent = texte || ""; el.className = "msg-form " + type;
}
function occupe(form, oui) { form.querySelectorAll("button[type=submit]").forEach(b => { b.disabled = oui; }); }

const LIBELLE_SYNCHRO = { local: "Non connectée", attente: "Enregistrement en cours…", ok: "Données sauvegardées", erreur: "Sauvegarde en ligne impossible pour le moment, vos données restent sur l'appareil" };
window.addEventListener("vive-synchro", e => { const el = document.getElementById("statut-synchro"); if (el) el.textContent = LIBELLE_SYNCHRO[e.detail] || ""; });

/* ================= accueil ================= */
function accueil() {
  const auj = aujourdHui(), p = etat.profil, j = etat.jours[auj] || {};
  const c = M.infoCycle(auj), r = M.recommandation(auj), al = M.alertes(auj);
  const verres = eauVerres(auj), obj = objectifVerres();
  const maxPlus = r.n === 3 || j.douleurs === 3;
  return `
  ${p.demo ? bandeauDemo() : ""}
  <header class="salut">
    <a class="avatar" href="#/profil" aria-label="Mon profil">${esc((p.prenom || "V")[0].toUpperCase())}</a>
    <div class="txt"><h1>Bonjour ${esc(p.prenom)}</h1><p class="sous">${cap(fmtLong(auj))} · ${SALUT[r.n]}</p></div>
  </header>
  <div class="grille">
    <div class="col">
      ${carteCycle(c)}
      ${r.checkin ? `
        <div class="section-tete"><h2>Mon ressenti</h2><button class="lien" type="button" data-action="checkin">Modifier</button></div>
        <div class="tuiles">
          ${tuile("i-soleil", "Énergie", j.energie + "/10", j.energie * 10, "var(--energie)")}
          ${tuile("i-sourire", "Humeur", HUMEURS[j.humeur ?? 1], [25, 60, 95][j.humeur ?? 1], "#F2BC4C")}
          ${tuile("i-lune", "Sommeil", hFmt(j.sommeil), Math.min(100, j.sommeil / 8 * 100), "#7C8FD6")}
        </div>
        ${j.douleurs || j.symptomes?.length ? `<p class="sous">${[j.douleurs ? "Douleurs " + DOULEURS[j.douleurs].toLowerCase() : "", ...(j.symptomes || [])].filter(Boolean).join(" · ")}</p>` : ""}`
      : `<div class="carte checkin-vide">
          ${ico("i-soleil", "ico grand")}
          <div><h2>Comment vous sentez-vous ce matin ?</h2><p class="sous">Énergie, sommeil, douleurs, humeur : 20 secondes pour une séance adaptée.</p></div>
          <button class="btn" type="button" data-action="checkin">Faire mon check-in</button>
        </div>`}
      ${al.map(alerteHtml).join("")}
      <div class="carte eau-mini">
        <div><small class="sous">Hydratation du jour</small><b>${litres(verres)} <span class="sous">sur ${litres(obj)}</span></b>
          <span class="jauge large"><i style="width:${Math.min(100, verres / obj * 100)}%;background:var(--eau)"></i></span></div>
        <button class="btn-rond plein-eau" type="button" data-action="eau" data-v="1" aria-label="Ajouter un verre d'eau">+</button>
      </div>
    </div>
    <div class="col">
      <div class="section-tete"><h2>Séance du jour</h2><a class="lien" href="#/seances">Toutes les séances</a></div>
      ${carteSeance(r.seance, NIVEAUX[r.n] + (r.decalage ? " · ajustée par vous" : ""), `#/seance/${r.seance.id}`)}
      <div class="carte">
        <h3 class="petit-titre">Pourquoi cette séance</h3>
        <ul class="pourquoi">${r.raisons.map(t => `<li>${t}</li>`).join("")}</ul>
      </div>
      <div class="duo">
        <button class="btn clair" type="button" data-action="decaler" data-v="-1" ${r.n === 0 ? "disabled" : ""}>Plus douce</button>
        <button class="btn clair" type="button" data-action="decaler" data-v="1" ${maxPlus ? "disabled" : ""}>Plus intense</button>
      </div>
      ${r.decalage ? `<button class="lien centre" type="button" data-action="decaler" data-v="0">Revenir à la proposition de VIVE</button>` : ""}
    </div>
  </div>
  <h2 class="titre-section">Vos outils rapides</h2>
  <div class="outils">
    <a class="outil" href="#/seances">${ico("i-chaussure")}Séances</a>
    <a class="outil" href="#/bien-etre/nutrition">${ico("i-pomme")}Nutrition</a>
    <a class="outil" href="#/bien-etre/mental">${ico("i-lotus")}Respiration</a>
    <a class="outil" href="#/bien-etre/recuperation">${ico("i-lune")}Récupération</a>
  </div>`;
}

function bandeauDemo() {
  return `<div class="bandeau-demo">Vous explorez des données de démonstration. <button class="lien" type="button" data-action="quitter-demo">Créer mon propre profil</button></div>`;
}

/* ================= check-in (fenêtre) ================= */
function ouvrirCheckin(date = aujourdHui()) {
  const j = etat.jours[date] || {};
  const v = { energie: j.energie ?? 6, sommeil: j.sommeil ?? 7, douleurs: j.douleurs ?? 0, humeur: j.humeur ?? 1, symptomes: j.symptomes || [] };
  const dlg = document.getElementById("dlg");
  const regles = etat.regles.includes(date);
  dlg.innerHTML = `<form id="f-checkin" data-date="${date}">
    <span class="poignee" aria-hidden="true"></span>
    <h2>Comment vous sentez-vous ?</h2>
    <p class="sous">${date === aujourdHui() ? "Aujourd'hui" : cap(fmtLong(date))}</p>
    <div class="champ"><div class="champ-tete"><label for="ck-e">Énergie</label><output id="o-e">${v.energie}/10</output></div>
      <input type="range" id="ck-e" name="energie" min="1" max="10" value="${v.energie}"></div>
    <div class="champ"><div class="champ-tete"><label for="ck-s">Sommeil cette nuit</label><output id="o-s">${hFmt(v.sommeil)}</output></div>
      <input type="range" id="ck-s" name="sommeil" min="3" max="11" step="0.5" value="${v.sommeil}"></div>
    <fieldset class="champ"><legend>Douleurs</legend><div class="choix c4">${DOULEURS.map((d, i) => `<label class="opt"><input type="radio" name="douleurs" value="${i}" ${v.douleurs === i ? "checked" : ""}><span>${d}</span></label>`).join("")}</div></fieldset>
    <fieldset class="champ"><legend>Humeur</legend><div class="choix c3">${HUMEURS.map((d, i) => `<label class="opt"><input type="radio" name="humeur" value="${i}" ${v.humeur === i ? "checked" : ""}><span>${d}</span></label>`).join("")}</div></fieldset>
    <fieldset class="champ"><legend>Symptômes</legend><div class="puces">${SYMPTOMES.map(s => `<label class="puce"><input type="checkbox" name="symptomes" value="${esc(s)}" ${v.symptomes.includes(s) ? "checked" : ""}><span>${s}</span></label>`).join("")}</div></fieldset>
    ${etat.profil.contraception ? "" : `<label class="case"><input type="checkbox" name="regles" ${regles ? "checked" : ""}> Mes règles ont commencé ce jour-là</label>`}
    <div class="duo"><button class="btn clair" type="button" data-action="fermer-dlg">Annuler</button><button class="btn" type="submit">Enregistrer</button></div>
  </form>`;
  dlg.showModal();
}

function enregistrerCheckin(form) {
  const f = new FormData(form), date = form.dataset.date;
  const j = jour(date);
  j.energie = +f.get("energie"); j.sommeil = +f.get("sommeil");
  j.douleurs = +f.get("douleurs"); j.humeur = +f.get("humeur");
  j.symptomes = f.getAll("symptomes"); j.decalage = 0;
  if (!etat.profil.contraception) M.basculerRegles(date, f.get("regles") === "on");
  sauver();
  document.getElementById("dlg").close();
  toast(date === aujourdHui() ? "Check-in enregistré, séance du jour mise à jour" : "Journée enregistrée");
  rendre();
}

/* ================= cycle ================= */
function cycle() {
  const auj = aujourdHui(), c = M.infoCycle(auj);
  ui.mois ||= auj.slice(0, 7);
  ui.jourSel ||= auj;
  return `
  <h1 class="titre-page">Mon cycle</h1>
  <div class="segment" role="group" aria-label="Affichage">
    <button type="button" data-action="cyc" data-v="suivi" aria-pressed="${ui.cyc === "suivi"}">Suivi</button>
    <button type="button" data-action="cyc" data-v="stats" aria-pressed="${ui.cyc === "stats"}">Statistiques</button>
  </div>
  ${ui.cyc === "suivi" ? cycleSuivi(c, auj) : cycleStats()}`;
}

function cycleSuivi(c, auj) {
  let haut;
  if (c.mode === "hormonal") haut = `<div class="carte info-cycle">${ico("i-info", "ico grand")}<div><h2>Contraception hormonale</h2><p class="sous">Sans cycle naturel, VIVE n'affiche pas de phases. Vos séances et conseils reposent sur votre check-in quotidien. Vous pouvez changer ce réglage dans votre profil.</p></div></div>`;
  else if (c.mode === "inconnu") haut = `<div class="carte info-cycle"><div><h2>Quand ont commencé vos dernières règles ?</h2><p class="sous">VIVE pourra estimer vos phases et prévoir vos prochaines règles.</p>
    <div class="ligne-form"><input type="date" id="date-regles" max="${auj}" value="${auj}" aria-label="Date de début des règles"><button class="btn" type="button" data-action="regles-date">Ajouter</button></div></div></div>`;
  else haut = `
    <div class="cycle-haut">
      <div class="anneau">${anneau(c)}
        <div class="centre"><small>${c.phase.nom}</small><div class="jour-num">Jour ${c.jour} <span>sur ${c.L}</span></div>${ico("i-feuille", "ico or")}<b>${c.phase.titre}</b><p>${c.phase.texte}</p></div>
      </div>
      <div class="cycle-actions">
        <div class="legende"><span><i style="background:${PHASES.regles.couleur}"></i>Règles</span><span><i style="background:${PHASES.folli.couleur}"></i>Folliculaire</span><span><i style="background:${PHASES.ovu.couleur}"></i>Ovulation estimée</span><span><i style="background:${PHASES.luteale.couleur}"></i>Lutéale</span></div>
        ${M.estEnRegles(auj) ? `<p class="sous centre">Règles en cours depuis le ${fmtCourt(c.debut)}.</p>` : `<button class="btn plein" type="button" data-action="regles-auj">${ico("i-goutte-p", "ico mini")} Mes règles ont commencé aujourd'hui</button>`}
        <p class="sous centre">${c.id === "retard" ? `Règles attendues le ${fmtCourt(c.prochaine)}` : `Prochaines règles estimées le ${fmtCourt(c.prochaine)}`}</p>
      </div>
    </div>`;
  return `${haut}
  <div class="grille">
    <div class="col">${calendrier(auj)}</div>
    <div class="col">${detailJour(ui.jourSel, auj)}</div>
  </div>`;
}

function anneau(c) {
  const L = Math.max(c.L, c.jour);
  let h = "";
  for (let k = 1; k <= L; k++) {
    const a = (k - 1) / L * 2 * Math.PI - Math.PI / 2, x = (50 + 43 * Math.cos(a)).toFixed(2), y = (50 + 43 * Math.sin(a)).toFixed(2);
    const coul = PHASES[M.phaseDuJour(k, c.L, c.R)].couleur;
    if (k === c.jour) h += `<circle cx="${x}" cy="${y}" r="5.6" fill="${coul}" stroke="#FFFCF8" stroke-width="1.6"/><text x="${x}" y="${(+y + 1.6).toFixed(2)}" text-anchor="middle" font-size="4.4" font-weight="700" fill="#FFFCF8">${k}</text>`;
    else h += `<circle cx="${x}" cy="${y}" r="${k % 7 === 1 ? 2.4 : 1.9}" fill="${coul}" opacity="${k < c.jour ? 1 : 0.4}"/>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${h}<circle cx="50" cy="50" r="35" fill="none" stroke="#EEDFD1" stroke-width=".6" stroke-dasharray="1 2"/></svg>`;
}

function calendrier(auj) {
  const [a, m] = ui.mois.split("-").map(Number);
  const premier = new Date(a, m - 1, 1), nb = new Date(a, m, 0).getDate();
  const vide = (premier.getDay() + 6) % 7;
  let cases = ["L", "M", "M", "J", "V", "S", "D"].map(j => `<span class="cal-tete">${j}</span>`).join("");
  for (let i = 0; i < vide; i++) cases += "<span></span>";
  for (let d = 1; d <= nb; d++) {
    const date = `${a}-${pad(m)}-${pad(d)}`;
    const ph = M.phasePour(date);
    const reel = M.estEnRegles(date) && date <= auj;
    let style = "", cls = "cal-jour";
    if (reel) style = `background:${PHASES.regles.couleur};color:#FFF6EE`;
    else if (ph && ph.id !== "retard") {
      const alpha = { regles: "AA", ovu: "66", folli: "40", luteale: "38" }[ph.id];
      style = `background:${PHASES[ph.id].couleur}${alpha}`;
      if (ph.prevu) cls += " prevu";
    }
    if (date === auj) cls += " auj";
    if (date === ui.jourSel) cls += " sel";
    const point = etat.jours[date]?.energie != null || etat.seances.some(s => s.date === date);
    cases += `<button type="button" class="${cls}" style="${style}" data-action="jour" data-date="${date}" aria-label="${fmtLong(date)}">${d}${point ? '<i class="point"></i>' : ""}</button>`;
  }
  const nom = premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return `<div class="carte">
    <div class="cal-nav"><button class="btn-rond" type="button" data-action="mois" data-v="-1" aria-label="Mois précédent">${ico("i-retour")}</button><h2>${cap(nom)}</h2><button class="btn-rond" type="button" data-action="mois" data-v="1" aria-label="Mois suivant">${ico("i-chev")}</button></div>
    <div class="calendrier">${cases}</div>
    <p class="sous legende-cal"><span class="ex reel"></span>Règles notées <span class="ex prevu"></span>Prévisions <span class="ex pt"></span>Check-in ou séance</p>
  </div>`;
}

function detailJour(date, auj) {
  const j = etat.jours[date] || {}, ph = M.phasePour(date);
  const passe = date <= auj;
  const seancesJour = etat.seances.filter(s => s.date === date);
  return `<div class="carte detail-jour">
    <h2>${cap(fmtLong(date))}</h2>
    ${ph && ph.id !== "retard" ? `<p class="sous">${ph.prevu ? "Prévision : " : ""}${PHASES[ph.id].nom} · jour ${ph.jour}</p>` : ""}
    ${j.energie != null ? `<div class="mini-stats"><span>Énergie <b>${j.energie}/10</b></span><span>Sommeil <b>${hFmt(j.sommeil)}</b></span><span>Douleurs <b>${DOULEURS[j.douleurs || 0]}</b></span><span>Humeur <b>${HUMEURS[j.humeur ?? 1]}</b></span></div>
      ${j.symptomes?.length ? `<p class="sous">Symptômes : ${j.symptomes.join(", ")}</p>` : ""}` : passe ? `<p class="sous">Pas de check-in ce jour-là.</p>` : `<p class="sous">Jour à venir.</p>`}
    ${seancesJour.map(s => `<p class="sous">${ico("i-haltere", "ico mini")} ${esc(titreSeance(s))} · ${Math.round(s.duree / 60)} min · ressenti ${s.rpe}/5</p>`).join("")}
    ${passe ? `<button class="btn clair plein" type="button" data-action="checkin" data-date="${date}">${j.energie != null ? "Modifier ce jour" : "Remplir ce jour"}</button>` : ""}
    ${passe && !etat.profil.contraception ? (etat.regles.includes(date)
      ? `<button class="lien" type="button" data-action="regles-suppr" data-date="${date}">Retirer le début des règles ce jour</button>`
      : `<button class="lien" type="button" data-action="regles-ajout" data-date="${date}">Noter un début de règles ce jour</button>`) : ""}
    ${passe ? `<label class="champ">Notes<textarea id="note-jour" data-date="${date}" rows="3" placeholder="Sensations, contexte, compétition…">${esc(j.note || "")}</textarea></label>` : ""}
  </div>`;
}

function titreSeance(s) { return s.titre || seanceParId(s.id)?.titre || "Activité"; }

function cycleStats() {
  const cm = M.cycleMoyen(), ep = M.energieParPhase(), ens = M.enseignement();
  const sy = M.symptomesFrequents(decaler(aujourdHui(), -90)).slice(0, 5);
  const maxSy = sy[0]?.[1] || 1;
  const assez = ep.filter(x => x.n >= 2).length >= 3;
  const hist = M.debuts().reverse();
  return `<div class="grille">
    <div class="col">
      <div class="carte">
        <h2 class="petit-titre">Votre énergie selon la phase</h2>
        ${assez ? `<div class="barres">${ep.map(x => `<div class="b"><em>${x.moy != null ? virgule(x.moy) : "–"}</em><i style="height:${(x.moy || 0) * 10}%;background:${PHASES[x.id].couleur}"></i><span>${{ regles: "Règles", folli: "Folliculaire", ovu: "Ovulation", luteale: "Lutéale" }[x.id]}</span></div>`).join("")}</div>
          <p class="sous">Moyenne de vos check-ins, sur 10.</p>`
          : `<p class="sous">Disponible après environ un cycle de check-ins. Plus vous en faites, plus VIVE vous connaît.</p>`}
      </div>
      ${ens ? `<div class="appris"><b>Ce que VIVE a appris sur vous :</b> ${ens}</div>` : ""}
      <div class="carte">
        <h2 class="petit-titre">Symptômes les plus fréquents</h2>
        <p class="sous">Sur les 90 derniers jours</p>
        ${sy.length ? sy.map(([s, n]) => `<div class="barre-h"><span>${s}</span><i style="width:${n / maxSy * 100}%"></i><em>${n} j</em></div>`).join("") : `<p class="sous">Aucun symptôme noté pour l'instant.</p>`}
      </div>
    </div>
    <div class="col">
      <div class="carte lignes">
        <div class="ligne">Durée moyenne du cycle<b>${cm ? cm.moy + " jours" : (etat.profil.cycle || 28) + " jours (déclarée)"}</b></div>
        ${cm ? `<div class="ligne">Cycle le plus court / le plus long<b>${cm.min} / ${cm.max} jours</b></div>` : ""}
        <div class="ligne">Durée des règles<b>${etat.profil.regles || 5} jours</b></div>
        <div class="ligne">Cycles enregistrés<b>${etat.regles.length}</b></div>
      </div>
      <div class="carte">
        <h2 class="petit-titre">Historique des règles</h2>
        ${hist.length ? `<ul class="historique">${hist.map((d, i) => `<li><span>${fmtComplet(d)}</span>${hist[i + 1] ? `<small>${diffJours(hist[i + 1], d)} jours</small>` : ""}<button class="lien" type="button" data-action="regles-suppr" data-date="${d}" aria-label="Supprimer le ${fmtComplet(d)}">Supprimer</button></li>`).join("")}</ul>` : `<p class="sous">Aucune date enregistrée.</p>`}
        ${etat.profil.contraception ? "" : `<div class="ligne-form"><input type="date" id="date-regles" max="${aujourdHui()}" aria-label="Date de début des règles"><button class="btn clair" type="button" data-action="regles-date">Ajouter une date</button></div>`}
      </div>
      <a class="btn clair plein" href="#/resume">${ico("i-doc", "ico mini")} Résumé à montrer à mon médecin</a>
    </div>
  </div>`;
}

/* ================= séances ================= */
function seances() {
  const r = M.recommandation();
  const filtres = { tout: "Toutes", ...Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.nom])) };
  const liste = SEANCES.filter(s => ui.filtre === "tout" || s.type === ui.filtre).sort((a, b) => b.niveau - a.niveau);
  return `<h1 class="titre-page">Séances</h1>
  <div class="grille">
    <div class="col">
      <h2>Conseillée pour vous aujourd'hui</h2>
      ${carteSeance(r.seance, NIVEAUX[r.n], `#/seance/${r.seance.id}`)}
      ${!r.checkin ? `<button class="lien" type="button" data-action="checkin">Faire mon check-in pour l'affiner</button>` : ""}
    </div>
    <div class="col">
      <h2>Explorer par catégorie</h2>
      <div class="categories">
        ${["yoga", "cardio", "renfo", "mobilite"].map((t, i) => `<button class="cat" type="button" data-action="filtre" data-v="${t}" style="background:${["#F6E3D6", "#FBEBD2", "#F3E0D9", "#EFE6D8"][i]}"><b>${TYPES[t].nom}</b><small>${["Calme & souplesse", "Boost d'énergie", "Force & confiance", "Équilibre & posture"][i]}</small>${ico(TYPES[t].icone)}</button>`).join("")}
      </div>
    </div>
  </div>
  <div class="pilules" role="group" aria-label="Filtrer les séances">${Object.entries(filtres).map(([k, v]) => `<button type="button" data-action="filtre" data-v="${k}" aria-pressed="${ui.filtre === k}">${v}</button>`).join("")}</div>
  <div class="liste-seances">
    ${liste.map(s => `<a class="programme" href="#/seance/${s.id}"><span class="vign" style="background:${s.grad}">${ico(s.icone)}</span><span class="txt"><b>${s.titre}</b><small>${s.duree} min · ${s.public} · ${NIVEAUX[s.niveau]}${s.id === r.seance.id ? " · <strong>conseillée aujourd'hui</strong>" : ""}</small></span>${ico("i-chev", "ico gris")}</a>`).join("")}
  </div>`;
}

function seance(id) {
  const s = seanceParId(id);
  if (!s) return `<p>Séance introuvable. <a class="lien" href="#/seances">Voir toutes les séances</a></p>`;
  const r = M.recommandation();
  const estReco = r.seance.id === s.id;
  return `<a class="retour" href="#/seances">${ico("i-retour", "ico mini")} Séances</a>
  <div class="grille">
    <div class="col">
      ${carteSeance(s, estReco ? "Conseillée aujourd'hui" : NIVEAUX[s.niveau], null)}
      ${estReco ? `<div class="carte"><h2 class="petit-titre">Pourquoi cette séance</h2><ul class="pourquoi">${r.raisons.map(t => `<li>${t}</li>`).join("")}</ul></div>` : ""}
      <div class="carte"><h2 class="petit-titre">Déroulé</h2>
        <ol class="etapes">${s.etapes.map((e, i) => `<li><span class="num">${i + 1}</span><div><b>${e.nom}</b><small>${e.detail}</small></div><em>${Math.round(e.sec / 60)} min</em></li>`).join("")}</ol>
      </div>
    </div>
    <div class="col"><div class="carte lecteur" id="lecteur">${lecteurAccueil(s)}</div></div>
  </div>`;
}

function lecteurAccueil(s) {
  return `<h2 class="petit-titre">Séance guidée</h2>
    <p class="sous">Le minuteur enchaîne les étapes. Vous pouvez faire une pause ou passer une étape à tout moment.</p>
    <div class="chrono">${mmss(s.duree * 60)}</div>
    <button class="btn plein" type="button" data-action="demarrer" data-id="${s.id}">Démarrer la séance</button>
    <button class="lien centre" type="button" data-action="terminer-direct" data-id="${s.id}">Je l'ai déjà faite, noter mon ressenti</button>`;
}

/* ---------- lecteur de séance ---------- */
function demarrer(id) {
  const s = seanceParId(id);
  lecteur = { s, i: 0, restant: s.etapes[0].sec, ecoule: 0, pause: false, timer: null, verrou: null };
  try { navigator.wakeLock?.request("screen").then(l => { if (lecteur) lecteur.verrou = l; }).catch(() => {}); } catch (e) {}
  lecteur.timer = setInterval(tic, 1000);
  dessinerLecteur();
}
function tic() {
  if (!lecteur || lecteur.pause) return;
  lecteur.ecoule++; lecteur.restant--;
  if (lecteur.restant <= 0) { etapeSuivante(); return; }
  const t = document.getElementById("l-temps"), b = document.getElementById("l-barre");
  if (t) t.textContent = mmss(lecteur.restant);
  if (b) b.style.width = progression() + "%";
}
function progression() {
  const tot = lecteur.s.etapes.reduce((a, e) => a + e.sec, 0);
  const fait = lecteur.s.etapes.slice(0, lecteur.i).reduce((a, e) => a + e.sec, 0) + (lecteur.s.etapes[lecteur.i]?.sec - lecteur.restant || 0);
  return Math.min(100, fait / tot * 100);
}
function etapeSuivante() {
  lecteur.i++;
  try { navigator.vibrate?.(300); } catch (e) {}
  if (lecteur.i >= lecteur.s.etapes.length) { finirLecteur(); return; }
  lecteur.restant = lecteur.s.etapes[lecteur.i].sec;
  dessinerLecteur();
}
function dessinerLecteur() {
  const el = document.getElementById("lecteur"); if (!el || !lecteur) return;
  const e = lecteur.s.etapes[lecteur.i], suiv = lecteur.s.etapes[lecteur.i + 1];
  el.innerHTML = `<p class="sous">Étape ${lecteur.i + 1} sur ${lecteur.s.etapes.length}</p>
    <h2 class="etape-nom">${e.nom}</h2><p>${e.detail}</p>
    <div class="chrono" id="l-temps" aria-live="off">${mmss(lecteur.restant)}</div>
    <span class="jauge large"><i id="l-barre" style="width:${progression()}%;background:var(--sante)"></i></span>
    ${suiv ? `<p class="sous">Ensuite : ${suiv.nom}</p>` : `<p class="sous">Dernière étape</p>`}
    <div class="duo"><button class="btn clair" type="button" data-action="pause">${lecteur.pause ? "Reprendre" : "Pause"}</button><button class="btn clair" type="button" data-action="suivant">Étape suivante</button></div>
    <button class="btn plein" type="button" data-action="finir">Terminer la séance</button>`;
}
function finirLecteur(direct, id) {
  const s = direct ? seanceParId(id) : lecteur.s;
  const duree = direct ? s.duree * 60 : Math.max(60, lecteur.ecoule);
  arreterLecteur();
  const el = document.getElementById("lecteur");
  el.innerHTML = `<h2 class="petit-titre">${direct ? "Comment s'est passée la séance ?" : "Bravo, séance terminée !"}</h2>
    <p class="sous">${s.titre} · ${Math.round(duree / 60)} min</p>
    <fieldset class="champ"><legend>Votre ressenti</legend>
      <div class="rpe">${["Facile", "Confort", "Correct", "Dur", "Épuisant"].map((t, i) => `<label class="opt"><input type="radio" name="rpe" value="${i + 1}" ${i === 2 ? "checked" : ""}><span><b>${i + 1}</b>${t}</span></label>`).join("")}</div></fieldset>
    <p class="sous">Votre ressenti affine les prochaines recommandations.</p>
    <button class="btn plein" type="button" data-action="enregistrer" data-id="${s.id}" data-duree="${duree}">Enregistrer la séance</button>`;
}
function arreterLecteur() {
  if (!lecteur) return;
  clearInterval(lecteur.timer);
  try { lecteur.verrou?.release(); } catch (e) {}
  lecteur = null;
}

/* ================= bien-être ================= */
function bienEtre(onglet) {
  const onglets = { hydratation: "Hydratation", nutrition: "Nutrition", mental: "Mental", recuperation: "Récupération" };
  if (!onglets[onglet]) onglet = "hydratation";
  const contenu = { hydratation: hydratation, nutrition, mental, recuperation }[onglet]();
  return `<h1 class="titre-page">Bien-être</h1>
  <nav class="pilules" aria-label="Rubriques">${Object.entries(onglets).map(([k, v]) => `<a href="#/bien-etre/${k}" aria-current="${k === onglet ? "page" : "false"}">${v}</a>`).join("")}</nav>
  ${contenu}`;
}

function hydratation() {
  const auj = aujourdHui(), v = eauVerres(auj), obj = objectifVerres();
  const c = M.infoCycle(auj), j = etat.jours[auj] || {};
  const seanceAuj = etat.seances.some(s => s.date === auj);
  const conseil = v >= obj ? "Objectif atteint, bravo." : seanceAuj ? "Jour de séance : buvez un verre de plus par demi-heure d'effort." : c.id === "luteale" ? "En phase lutéale, pensez à boire un peu plus." : `Encore ${obj - v} verre${obj - v > 1 ? "s" : ""} pour atteindre votre objectif.`;
  const sept = Array.from({ length: 7 }, (_, k) => decaler(auj, k - 6));
  return `<div class="grille">
    <div class="col"><div class="carte centre-col">
      <div class="eau">
        <button class="btn-rond bord" type="button" data-action="eau" data-v="-1" aria-label="Retirer un verre">−</button>
        <div class="cadran">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="#E9E1D8" stroke-width="7" pathLength="100" stroke-dasharray="75 100" stroke-linecap="round" transform="rotate(135 50 50)"/><circle cx="50" cy="50" r="40" fill="none" stroke="#6E9FD8" stroke-width="7" pathLength="100" stroke-dasharray="${Math.min(75, 75 * v / obj)} 100" stroke-linecap="round" transform="rotate(135 50 50)"/><path d="M50 18s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="#6E9FD8"/></svg>
          <div class="val"><b>${litres(v)}</b><small>sur ${litres(obj)}</small></div>
        </div>
        <button class="btn-rond bord" type="button" data-action="eau" data-v="1" aria-label="Ajouter un verre">+</button>
      </div>
      <div class="verres" aria-hidden="true">${Array.from({ length: Math.max(obj, v) }, (_, i) => `<i class="${i < v ? "plein" : ""}"></i>`).join("")}</div>
      <p class="sous">Un verre = 25 cl. ${conseil}</p>
    </div></div>
    <div class="col"><div class="carte">
      <h2 class="petit-titre">Ces 7 derniers jours</h2>
      <div class="barres petites">${sept.map(d => { const n = eauVerres(d); return `<div class="b"><em>${n ? virgule(n * 0.25, 2) : "–"}</em><i style="height:${Math.min(100, n / obj * 100)}%;background:var(--eau)"></i><span>${parseIso(d).toLocaleDateString("fr-FR", { weekday: "short" })}</span></div>`; }).join("")}</div>
      <p class="sous">En litres. Objectif modifiable dans votre profil.</p>
    </div></div>
  </div>`;
}

function nutrition() {
  const c = M.infoCycle(aujourdHui());
  const cle = c.mode === "naturel" ? (c.id === "retard" ? "luteale" : c.id) : "neutre";
  const n = NUTRITION[cle];
  return `<div class="carte intro-nutri"><small class="sous">${c.mode === "naturel" ? c.phase.nom : "Conseils généraux"}</small><p>${n.intro}</p></div>
  <h2 class="titre-section">Conseils du moment</h2>
  <div class="conseils">${n.conseils.map((t, i) => `<div class="conseil">${ico(["i-avocat", "i-feuille", "i-goutte"][i])}<span>${t}</span></div>`).join("")}</div>
  <h2 class="titre-section">Recettes pour vous</h2>
  <div class="recettes">${n.recettes.map(r => `<details class="recette"><summary><span class="vign" style="background:radial-gradient(circle at 30% 35%, ${r.couleurs[0]}, ${r.couleurs[1]})"></span><span class="txt"><b>${r.titre}</b><small>${r.moment} · ${r.temps}</small><span class="tags">${r.tags.map(t => `<span class="tag">${t}</span>`).join("")}</span></span></summary>
    <div class="recette-corps"><h3>Ingrédients</h3><ul>${r.ingredients.map(x => `<li>${x}</li>`).join("")}</ul><h3>Préparation</h3><ol>${r.etapes.map(x => `<li>${x}</li>`).join("")}</ol></div></details>`).join("")}</div>
  <p class="mention">Conseils généraux, sans objectif de poids ni de calories. Ils ne remplacent pas l'avis d'un médecin ou d'une diététicienne.</p>`;
}

function mental() {
  const auj = aujourdHui(), j = etat.jours[auj] || {};
  return `<div class="grille">
    <div class="col"><div class="carte respire">
      <h2>Respiration 4-6</h2>
      <div class="bulle" id="bulle">Prête ?</div>
      <button class="btn" type="button" data-action="respirer" id="btn-respirer">Commencer 2 minutes</button>
      <p class="sous">Inspirez 4 secondes, expirez 6 secondes. Utile avant une compétition ou le soir pour s'endormir.</p>
    </div></div>
    <div class="col">
      <div class="carte"><h2 class="petit-titre">Votre humeur aujourd'hui</h2>
        <div class="choix c3">${HUMEURS.map((h, i) => `<button type="button" class="opt-btn" data-action="humeur" data-v="${i}" aria-pressed="${j.humeur === i}">${h}</button>`).join("")}</div></div>
      <div class="carte"><label class="champ"><span class="petit-titre">Mon journal du jour</span>
        <textarea id="note-jour" data-date="${auj}" rows="5" placeholder="Comment s'est passée la journée ? Qu'est-ce qui vous a fait du bien ?">${esc(j.note || "")}</textarea></label>
        <p class="sous">Enregistré automatiquement, visible dans le calendrier.</p></div>
    </div>
  </div>`;
}

function recuperation() {
  const auj = aujourdHui(), j = etat.jours[auj] || {}, c = M.infoCycle(auj);
  const hier = etat.seances.filter(s => s.date === decaler(auj, -1));
  const conseille = {
    bassin: c.id === "regles" || j.symptomes?.includes("Crampes") || j.douleurs >= 1,
    jambes: hier.some(s => seanceParId(s.id)?.type === "course"),
    soir: j.sommeil != null && j.sommeil < 6.5,
    rouleau: hier.some(s => s.niveau === 3 || s.rpe >= 4)
  };
  return `<div class="grille">
    <div class="col"><div class="carte">
      <h2 class="petit-titre">Nuit dernière</h2>
      ${j.sommeil != null ? `<div class="gros-chiffre">${hFmt(j.sommeil)}</div><p class="sous">${j.sommeil < 6.5 ? "Nuit courte : couchez-vous 30 min plus tôt ce soir et évitez la séance intense." : c.id === "luteale" ? "En phase lutéale, une chambre plus fraîche aide souvent à mieux dormir." : "Bonne base. Gardez des horaires réguliers, même le week-end."}</p>`
        : `<p class="sous">Faites votre check-in pour suivre votre sommeil.</p><button class="btn clair" type="button" data-action="checkin">Faire mon check-in</button>`}
    </div></div>
    <div class="col liste">
      ${RECUP.map(r => `<details class="recette"${conseille[r.id] ? " open" : ""}><summary><span class="vign" style="background:${conseille[r.id] ? "linear-gradient(135deg,#C9694A,#EFA48D)" : "linear-gradient(135deg,#BBA190,#E6D3C2)"}">${ico("i-etire")}</span><span class="txt"><b>${r.titre}</b><small>${r.duree} · ${r.texte}</small>${conseille[r.id] ? `<span class="tags"><span class="tag or">Conseillé aujourd'hui</span></span>` : ""}</span></summary>
        <div class="recette-corps"><ol>${r.etapes.map(x => `<li>${x}</li>`).join("")}</ol></div></details>`).join("")}
    </div>
  </div>`;
}

function demarrerRespiration() {
  const b = document.getElementById("bulle"), btn = document.getElementById("btn-respirer");
  if (respiration) { arreterRespiration(); return; }
  btn.textContent = "Arrêter";
  const fin = Date.now() + 120000;
  const cycle = () => {
    if (Date.now() > fin) { arreterRespiration(); toast("Deux minutes de respiration, bien joué"); return; }
    b.classList.add("grand"); b.textContent = "Inspirez";
    respiration = setTimeout(() => { b.classList.remove("grand"); b.textContent = "Expirez"; respiration = setTimeout(cycle, 6000); }, 4000);
  };
  cycle();
}
function arreterRespiration() {
  clearTimeout(respiration); respiration = null;
  const b = document.getElementById("bulle"), btn = document.getElementById("btn-respirer");
  if (b) { b.classList.remove("grand"); b.textContent = "Prête ?"; }
  if (btn) btn.textContent = "Commencer 2 minutes";
}

/* ================= profil ================= */
function profil() {
  const p = etat.profil, auj = aujourdHui();
  const r = M.recommandation(auj);
  const sem = M.seancesSemaine(), objSem = p.seancesSemaine || 3;
  const journal = [...etat.seances].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
  return `<h1 class="titre-page">Profil</h1>
  <div class="grille">
    <div class="col">
      <div class="carte">
        <div class="salut"><span class="avatar" aria-hidden="true">${esc((p.prenom || "V")[0].toUpperCase())}</span><div class="txt"><h2>${esc(p.prenom)}</h2><p class="sous">Membre depuis ${parseIso(p.depuis || auj).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} · ${SPORTS[p.sport] || ""}</p></div></div>
        <div class="stats"><div><b>${etat.seances.length}</b><small>Séances</small></div><div><b>${M.minutesMois()}</b><small>Min ce mois</small></div><div><b>${M.serie()}</b><small>Jours d'affilée</small></div><div><b>${etat.regles.length}</b><small>Cycles suivis</small></div></div>
      </div>
      <div class="carte">
        <h2 class="petit-titre">Mes objectifs</h2>
        <div class="objectif">${ico("i-eclair", "ico or")}<div class="txt">${sem} séance${sem > 1 ? "s" : ""} sur ${objSem} cette semaine<span class="jauge large"><i style="width:${Math.min(100, sem / objSem * 100)}%;background:var(--sante)"></i></span></div></div>
        ${p.objectif ? `<div class="objectif">${ico("i-chaussure", "ico or")}<div class="txt">${esc(p.objectif)}</div></div>` : ""}
      </div>
      <div class="carte">
        <h2 class="petit-titre">Énergie ces 14 derniers jours</h2>
        ${tendances(auj)}
      </div>
      <div class="carte">
        <div class="section-tete"><h2 class="petit-titre">Journal d'entraînement</h2></div>
        ${journal.length ? `<ul class="historique">${journal.map(s => `<li><span>${fmtCourt(s.date)} · ${esc(titreSeance(s))}</span><small>${Math.round(s.duree / 60)} min · ${s.rpe}/5</small></li>`).join("")}</ul>` : `<p class="sous">Aucune séance enregistrée pour l'instant.</p>`}
        <details class="ajout"><summary class="lien">Ajouter une activité faite ailleurs</summary>
          <form id="f-activite" class="formulaire compact">
            <label class="champ">Activité<input name="titre" required maxlength="40" placeholder="Match de hand, natation…"></label>
            <div class="deux"><label class="champ">Date<input type="date" name="date" value="${auj}" max="${auj}" required></label><label class="champ">Durée (min)<input type="number" name="duree" min="5" max="400" value="45" required></label></div>
            <label class="champ">Ressenti (1 facile à 5 épuisant)<input type="range" name="rpe" min="1" max="5" value="3"></label>
            <button class="btn clair plein" type="submit">Ajouter</button>
          </form></details>
      </div>
    </div>
    <div class="col">
      <div class="carte">
        <h2 class="petit-titre">Partager avec ma coach</h2>
        <div class="statut-coach"><span class="feu" style="background:${["var(--sante)", "var(--energie)", "#7FA05A", "#4F8A5B"][r.n]}"></span><span>${r.checkin ? STATUT[r.n] : "Faites votre check-in pour obtenir votre statut du jour"}</span></div>
        <p class="sous">Votre coach reçoit seulement ce statut. Aucun détail sur votre cycle ou vos symptômes.</p>
        <button class="btn clair plein" type="button" data-action="copier-statut" ${r.checkin ? "" : "disabled"}>Copier mon statut du jour</button>
      </div>
      <form class="carte formulaire" id="f-reglages">
        <h2 class="petit-titre">Mes réglages</h2>
        <label class="champ">Prénom<input name="prenom" value="${esc(p.prenom)}" required maxlength="30"></label>
        <label class="champ">Sport principal<select name="sport">${Object.entries(SPORTS).map(([k, v]) => `<option value="${k}" ${p.sport === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label class="case"><input type="checkbox" name="contraception" ${p.contraception ? "checked" : ""}> Je prends une contraception hormonale</label>
        <div class="deux"><label class="champ">Durée du cycle (j)<input type="number" name="cycle" min="21" max="45" value="${p.cycle || 28}"></label><label class="champ">Durée des règles (j)<input type="number" name="regles" min="2" max="9" value="${p.regles || 5}"></label></div>
        <div class="deux"><label class="champ">Eau par jour (L)<input type="number" name="eau" min="1" max="4" step="0.25" value="${(p.eau || 2000) / 1000}"></label><label class="champ">Séances par semaine<input type="number" name="seancesSemaine" min="1" max="14" value="${objSem}"></label></div>
        <label class="champ">Mon objectif<input name="objectif" value="${esc(p.objectif || "")}" maxlength="60" placeholder="Courir 10 km, reprendre après une blessure…"></label>
        <button class="btn plein" type="submit">Enregistrer</button>
      </form>
      <div class="carte">
        <h2 class="petit-titre">${ico("i-cadenas", "ico mini")} Mes données</h2>
        ${Compte.utilisateur() ? `<p class="sous">Connectée avec <b>${esc(Compte.utilisateur().email)}</b>.<br><span id="statut-synchro">${LIBELLE_SYNCHRO[Compte.etatSynchro()]}</span></p>
          <button class="btn clair plein" type="button" data-action="deconnecter">Se déconnecter</button>`
        : Compte.actif() && !p.demo ? `<p class="sous">Vos données sont pour l'instant seulement sur cet appareil. Créez un compte pour les sauvegarder et les retrouver partout.</p>
          <div class="duo"><a class="btn" href="#/compte">Créer un compte</a><a class="btn clair" href="#/connexion">Se connecter</a></div>`
        : `<p class="sous">Vos données restent dans ce navigateur, sur cet appareil. Elles ne sont envoyées à personne. Pensez à les exporter pour les sauvegarder ou changer d'appareil.</p>`}
        <div class="duo"><button class="btn clair" type="button" data-action="exporter">Exporter</button><button class="btn clair" type="button" data-action="importer">Importer</button></div>
        <input type="file" id="fichier-import" accept="application/json,.json" hidden>
        <a class="btn clair plein" href="#/resume">${ico("i-doc", "ico mini")} Résumé pour mon médecin</a>
        ${ui.confirmer ? `<div class="alerte alerte-forte"><b>Tout effacer ?</b> Profil, cycles, check-ins et séances seront supprimés de cet appareil${Compte.utilisateur() ? " et de votre compte" : ""}.<div class="duo"><button class="btn clair" type="button" data-action="effacer-non">Annuler</button><button class="btn" type="button" data-action="effacer-oui">Effacer</button></div></div>`
          : `<button class="lien rouge" type="button" data-action="effacer">Effacer toutes mes données</button>`}
      </div>
      <p class="mention">VIVE n'est pas un dispositif médical. Les phases du cycle sont des estimations et ne doivent pas servir de contraception.</p>
    </div>
  </div>`;
}

function tendances(auj) {
  const jours = Array.from({ length: 14 }, (_, k) => decaler(auj, k - 13));
  const w = 300, h = 130, bw = w / 14;
  let barres = "";
  jours.forEach((d, i) => {
    const j = etat.jours[d], ph = M.phasePour(d);
    const x = i * bw + 3, coul = ph && ph.id !== "retard" ? PHASES[ph.id].couleur : "#C9B3A3";
    if (j?.energie != null) {
      const hh = j.energie / 10 * 96;
      barres += `<rect x="${x}" y="${104 - hh}" width="${bw - 6}" height="${hh}" rx="3" fill="${coul}"><title>${fmtCourt(d)} : énergie ${j.energie}/10</title></rect>`;
    } else barres += `<rect x="${x}" y="101" width="${bw - 6}" height="3" rx="1.5" fill="#E6D3C2"/>`;
    barres += `<text x="${x + (bw - 6) / 2}" y="120" text-anchor="middle" font-size="9" fill="#7A6358">${parseIso(d).getDate()}</text>`;
  });
  const grille = [0, 5, 10].map(v => `<line x1="0" x2="${w}" y1="${104 - v * 9.6}" y2="${104 - v * 9.6}" stroke="#EEDFD1" stroke-width="1"/>`).join("");
  return `<div class="graphe"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Énergie des 14 derniers jours, colorée selon la phase du cycle">${grille}${barres}</svg></div><p class="sous">Sur 10, couleur selon la phase du cycle.</p>`;
}

/* ================= résumé médical ================= */
function resume() {
  const p = etat.profil, auj = aujourdHui();
  const depuis = decaler(auj, -120);
  const cm = M.cycleMoyen();
  const hist = M.debuts().reverse().slice(0, 8);
  const sy = M.symptomesFrequents(depuis);
  const douleurs = Object.entries(etat.jours).filter(([d, j]) => d >= depuis && j.douleurs >= 2).sort();
  const notes = Object.entries(etat.jours).filter(([d, j]) => d >= depuis && j.note).sort().reverse().slice(0, 10);
  const c = M.infoCycle(auj);
  return `<div class="resume">
    <div class="resume-actions"><a class="retour" href="#/profil">${ico("i-retour", "ico mini")} Retour</a><button class="btn" type="button" data-action="imprimer">Imprimer ou enregistrer en PDF</button></div>
    <header><div class="resume-logo">${logoSvg("logo-petit")}<b>VIVE</b></div><h1>Résumé de suivi du cycle</h1><p>${esc(p.prenom)} · généré le ${fmtComplet(auj)} · 4 derniers mois</p></header>
    <section><h2>Cycle</h2><table><tbody>
      <tr><th>Contraception hormonale</th><td>${p.contraception ? "Oui" : "Non"}</td></tr>
      ${p.contraception ? "" : `<tr><th>Durée moyenne du cycle</th><td>${cm ? `${cm.moy} jours (de ${cm.min} à ${cm.max}, sur ${cm.n} cycle${cm.n > 1 ? "s" : ""})` : `${p.cycle} jours (déclarée)`}</td></tr>
      <tr><th>Durée des règles</th><td>${p.regles} jours</td></tr>
      <tr><th>Dernières règles</th><td>${c.mode === "naturel" ? `${fmtComplet(c.debut)} (jour ${c.jour} aujourd'hui)` : "Non renseignées"}</td></tr>
      <tr><th>Débuts de règles notés</th><td>${hist.map(fmtComplet).join(", ") || "Aucun"}</td></tr>`}
    </tbody></table></section>
    <section><h2>Douleurs modérées ou fortes</h2>${douleurs.length ? `<p>${douleurs.length} jour${douleurs.length > 1 ? "s" : ""} : ${douleurs.map(([d, j]) => `${fmtCourt(d)} (${DOULEURS[j.douleurs].toLowerCase()})`).join(", ")}</p>` : "<p>Aucune.</p>"}</section>
    <section><h2>Symptômes notés</h2>${sy.length ? `<table><tbody>${sy.map(([s, n]) => `<tr><th>${s}</th><td>${n} jour${n > 1 ? "s" : ""}</td></tr>`).join("")}</tbody></table>` : "<p>Aucun.</p>"}</section>
    <section><h2>Activité physique</h2><p>${etat.seances.filter(s => s.date >= depuis).length} séances sur la période, ${Math.round(etat.seances.filter(s => s.date >= depuis).reduce((a, s) => a + s.duree, 0) / 3600)} h au total.</p></section>
    ${notes.length ? `<section><h2>Notes de l'utilisatrice</h2><ul>${notes.map(([d, j]) => `<li><b>${fmtCourt(d)}</b> : ${esc(j.note)}</li>`).join("")}</ul></section>` : ""}
    <p class="mention">Document établi à partir des informations saisies dans l'application VIVE. Les phases sont des estimations. Ce résumé n'est pas un diagnostic.</p>
  </div>`;
}

/* ================= éléments visuels ================= */
function logoSvg(cls) {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="26" fill="#A63F26"/><circle cx="50" cy="27" r="6.5" fill="#E9AE3B"/><path d="M37 42 L50 74 L63 42" fill="none" stroke="#FCF2E6" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function illustration() {
  return `<svg class="illus" viewBox="0 0 340 190" aria-hidden="true">
    <circle cx="236" cy="62" r="34" fill="#E9AE3B"/>
    <path d="M0 132 C60 86 120 98 180 124 S290 104 340 86 V190 H0z" fill="#EFC6AE"/>
    <path d="M0 156 C80 118 160 132 220 152 S310 142 340 134 V190 H0z" fill="#E3A584"/>
    <path d="M0 176 C90 152 200 164 340 158 V190 H0z" fill="#C9694A"/>
    <g fill="#B8BA82" stroke="#A3A56F" stroke-width="2" stroke-linecap="round"><path d="M40 176 C44 146 50 126 62 104" fill="none"/><path d="M47 152 c-10-4-16-12-17-22 10 2 16 10 17 22z"/><path d="M52 136 c8-6 12-15 11-25-8 4-12 14-11 25z"/><path d="M300 178 C298 154 290 138 280 124" fill="none"/><path d="M296 156 c9-3 14-10 15-19-9 2-14 9-15 19z"/></g>
  </svg>`;
}

/* ================= notifications ================= */
let tId;
function toast(t) {
  const el = document.getElementById("toast");
  el.textContent = t; el.classList.add("on");
  clearTimeout(tId); tId = setTimeout(() => el.classList.remove("on"), 2600);
}

/* ================= actions ================= */
const actions = {
  checkin: b => ouvrirCheckin(b.dataset.date),
  "fermer-dlg": () => document.getElementById("dlg").close(),
  decaler: b => {
    const j = jour(aujourdHui()), r = M.recommandation();
    const v = +b.dataset.v;
    j.decalage = v === 0 ? 0 : Math.max(-r.base, Math.min(3 - r.base, (j.decalage || 0) + v));
    sauver(); rendre();
    if (v) toast(v > 0 ? "Séance plus intense proposée" : "Séance plus douce proposée");
  },
  eau: b => { const j = jour(aujourdHui()); j.eau = Math.max(0, Math.min(20, (j.eau || 0) + +b.dataset.v)); sauver(); rendre(); },
  "regles-auj": () => { M.basculerRegles(aujourdHui(), true); sauver(); toast("Nouveau cycle commencé aujourd'hui"); rendre(); },
  "regles-date": () => {
    const v = document.getElementById("date-regles")?.value;
    if (!v) { toast("Choisissez une date"); return; }
    if (v > aujourdHui()) { toast("La date ne peut pas être dans le futur"); return; }
    M.basculerRegles(v, true); sauver(); toast("Date ajoutée"); rendre();
  },
  "regles-ajout": b => { M.basculerRegles(b.dataset.date, true); sauver(); toast("Début des règles noté"); rendre(); },
  "regles-suppr": b => { M.basculerRegles(b.dataset.date, false); sauver(); toast("Date retirée"); rendre(); },
  cyc: b => { ui.cyc = b.dataset.v; rendre(); },
  mois: b => { const [a, m] = ui.mois.split("-").map(Number); const d = new Date(a, m - 1 + +b.dataset.v, 1); ui.mois = iso(d).slice(0, 7); rendre(); },
  jour: b => { ui.jourSel = b.dataset.date; rendre(); },
  filtre: b => { ui.filtre = ui.filtre === b.dataset.v && b.classList.contains("cat") ? "tout" : b.dataset.v; rendre(); if (b.classList.contains("cat")) document.querySelector(".liste-seances")?.scrollIntoView({ behavior: "smooth", block: "start" }); },
  demarrer: b => demarrer(b.dataset.id),
  pause: () => { lecteur.pause = !lecteur.pause; dessinerLecteur(); },
  suivant: () => etapeSuivante(),
  finir: () => finirLecteur(false),
  "terminer-direct": b => finirLecteur(true, b.dataset.id),
  enregistrer: b => {
    const s = seanceParId(b.dataset.id);
    const rpe = +(document.querySelector('input[name="rpe"]:checked')?.value || 3);
    etat.seances.push({ id: s.id, date: aujourdHui(), duree: +b.dataset.duree, rpe, niveau: s.niveau });
    sauver();
    document.getElementById("lecteur").innerHTML = `<h2 class="petit-titre">Séance enregistrée</h2><p class="sous">Merci ! Votre ressenti (${rpe}/5) sera pris en compte demain.</p><a class="btn plein" href="#/">Retour à l'accueil</a><a class="btn clair plein" href="#/bien-etre/recuperation">Voir la récupération</a>`;
    toast("Séance enregistrée");
  },
  respirer: () => demarrerRespiration(),
  humeur: b => { const j = jour(aujourdHui()); j.humeur = +b.dataset.v; sauver(); rendre(); toast("Humeur enregistrée"); },
  "copier-statut": () => {
    const r = M.recommandation();
    const texte = `VIVE · ${etat.profil.prenom} · ${fmtCourt(aujourdHui())} : ${STATUT[r.n]}.`;
    navigator.clipboard?.writeText(texte).then(() => toast("Statut copié, collez-le dans votre message"), () => prompt("Copiez ce texte :", texte));
  },
  exporter: () => {
    const blob = new Blob([JSON.stringify(etat, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `vive-donnees-${aujourdHui()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast("Fichier de sauvegarde téléchargé");
  },
  importer: () => document.getElementById("fichier-import").click(),
  effacer: () => { ui.confirmer = true; rendre(); },
  "effacer-non": () => { ui.confirmer = false; rendre(); },
  "effacer-oui": async () => {
    ui.confirmer = false;
    const r = await Compte.supprimerDonneesEnLigne();
    if (r.erreur) { toast(r.erreur); rendre(); return; }
    reinitialiser(true); location.hash = "#/bienvenue"; toast("Données effacées");
  },
  deconnecter: async () => { await Compte.deconnecter(); location.hash = "#/bienvenue"; toast("Vous êtes déconnectée"); },
  demo: () => { chargerDemo(); location.hash = "#/"; toast("Données de démonstration chargées"); },
  "quitter-demo": () => { reinitialiser(); location.hash = "#/bienvenue"; },
  imprimer: () => window.print()
};

document.addEventListener("click", e => {
  const b = e.target.closest("[data-action]");
  if (!b || b.disabled) return;
  const f = actions[b.dataset.action];
  if (f) { e.preventDefault(); f(b); }
});

document.addEventListener("submit", async e => {
  const f = e.target;
  if (f.id === "f-checkin") { e.preventDefault(); enregistrerCheckin(f); }
  if (f.id === "f-bienvenue") {
    e.preventDefault();
    const d = new FormData(f), auj = aujourdHui();
    const contraception = d.get("contraception") === "oui";
    let confirmation = false;
    if (d.get("email")) {
      occupe(f, true); message("");
      const r = await Compte.inscrire(d.get("email").trim(), d.get("mdp"));
      occupe(f, false);
      if (r.erreur) { message(r.erreur); return; }
      confirmation = r.confirmation;
    }
    remplacer({
      profil: { prenom: d.get("prenom").trim(), sport: d.get("sport"), contraception,
        cycle: +d.get("cycle") || 28, regles: +d.get("regles") || 5, objectif: "", eau: 2000, seancesSemaine: 3, depuis: auj },
      regles: !contraception && d.get("derniere") ? [d.get("derniere")] : []
    });
    location.hash = "#/";
    toast(confirmation ? "Compte créé : confirmez votre e-mail, puis connectez-vous pour sauvegarder en ligne" : `Bienvenue ${etat.profil.prenom} !`);
  }
  if (f.id === "f-connexion") {
    e.preventDefault();
    const d = new FormData(f);
    occupe(f, true); message("");
    const r = await Compte.connecter(d.get("email").trim(), d.get("mdp"));
    occupe(f, false);
    if (r.erreur) { message(r.erreur); return; }
    location.hash = etat.profil ? "#/" : "#/bienvenue";
    toast(etat.profil ? `Bon retour ${etat.profil.prenom} !` : "Connectée. Créons votre profil.");
    rendre();
  }
  if (f.id === "f-compte") {
    e.preventDefault();
    const d = new FormData(f);
    occupe(f, true); message("");
    const r = await Compte.inscrire(d.get("email").trim(), d.get("mdp"));
    occupe(f, false);
    if (r.erreur) { message(r.erreur); return; }
    if (r.confirmation) { message("Compte créé. Cliquez sur le lien reçu par e-mail, puis connectez-vous : votre historique sera sauvegardé.", "ok"); return; }
    await Compte.envoyer();
    location.hash = "#/profil"; toast("Compte créé, données sauvegardées");
  }
  if (f.id === "f-oubli") {
    e.preventDefault();
    occupe(f, true);
    const r = await Compte.motDePasseOublie(new FormData(f).get("email").trim());
    occupe(f, false);
    message(r.erreur || "Si un compte existe avec cette adresse, un e-mail vient d'être envoyé.", r.erreur ? "erreur" : "ok");
  }
  if (f.id === "f-nouveau-mdp") {
    e.preventDefault();
    occupe(f, true);
    const r = await Compte.changerMotDePasse(new FormData(f).get("mdp"));
    occupe(f, false);
    if (r.erreur) { message(r.erreur); return; }
    location.hash = etat.profil ? "#/" : "#/bienvenue"; toast("Mot de passe modifié");
  }
  if (f.id === "f-reglages") {
    e.preventDefault();
    const d = new FormData(f), p = etat.profil;
    p.prenom = d.get("prenom").trim() || p.prenom; p.sport = d.get("sport");
    p.contraception = d.get("contraception") === "on";
    p.cycle = Math.min(45, Math.max(21, +d.get("cycle") || 28)); p.regles = Math.min(9, Math.max(2, +d.get("regles") || 5));
    p.eau = Math.round((+d.get("eau") || 2) * 1000); p.seancesSemaine = +d.get("seancesSemaine") || 3;
    p.objectif = d.get("objectif").trim();
    sauver(); rendre(); toast("Réglages enregistrés");
  }
  if (f.id === "f-activite") {
    e.preventDefault();
    const d = new FormData(f), rpe = +d.get("rpe");
    etat.seances.push({ id: "externe", titre: d.get("titre").trim(), date: d.get("date"), duree: (+d.get("duree") || 30) * 60, rpe, niveau: rpe >= 4 ? 3 : rpe >= 3 ? 2 : 1 });
    sauver(); rendre(); toast("Activité ajoutée");
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "ck-e") document.getElementById("o-e").textContent = t.value + "/10";
  if (t.id === "ck-s") document.getElementById("o-s").textContent = hFmt(+t.value);
  if (t.id === "note-jour") { jour(t.dataset.date).note = t.value; sauver(); }
});

document.addEventListener("change", e => {
  const t = e.target;
  if (t.name === "contraception" && t.closest("#f-bienvenue")) {
    document.querySelector(".si-naturel").hidden = t.value === "oui";
  }
  if (t.id === "fichier-import" && t.files[0]) {
    const lect = new FileReader();
    lect.onload = () => {
      try {
        const d = JSON.parse(lect.result);
        if (!d.profil || !Array.isArray(d.regles)) throw new Error("format");
        remplacer(d); location.hash = "#/"; rendre(); toast("Données importées");
      } catch (err) { toast("Ce fichier n'est pas une sauvegarde VIVE valide"); }
    };
    lect.readAsText(t.files[0]);
  }
});

document.getElementById("dlg").addEventListener("click", e => { if (e.target.id === "dlg") e.target.close(); });

// Hors ligne et installation sur l'écran d'accueil (uniquement en https)
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

(async () => {
  vue.innerHTML = `<p class="sous centre" style="padding-top:40px">Chargement…</p>`;
  let evenement = null;
  try {
    // On n'attend jamais plus de 8 secondes la connexion au compte : l'appli s'affiche quoi qu'il arrive
    evenement = await Promise.race([Compte.initialiser(), new Promise(r => setTimeout(() => r(null), 8000))]);
  } catch (e) { console.warn(e); }
  if (evenement === "recuperation") { location.hash = "#/nouveau-mdp"; }
  route();
})();
