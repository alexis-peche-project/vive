// Contenus de l'application : phases, séances, nutrition, récupération.
// Ce sont des conseils généraux de sport et de bien-être, à faire valider par des professionnels.

export const PHASES = {
  regles: { id: "regles", nom: "Règles", court: "règles", couleur: "#A63F26",
    titre: "Écoutez vos sensations",
    texte: "Fatigue et crampes sont fréquentes. Si vous vous sentez bien, rien ne vous empêche de vous entraîner normalement." },
  folli: { id: "folli", nom: "Phase folliculaire", court: "phase folliculaire", couleur: "#EFA48D",
    titre: "Énergie souvent en hausse",
    texte: "Beaucoup de sportives se sentent plus en forme. Une bonne période pour les séances exigeantes, si vos sensations suivent." },
  ovu: { id: "ovu", nom: "Ovulation (estimée)", court: "ovulation estimée", couleur: "#E9AE3B",
    titre: "Énergie souvent haute",
    texte: "Soignez l'échauffement avant les efforts explosifs et les changements de direction." },
  luteale: { id: "luteale", nom: "Phase lutéale", court: "phase lutéale", couleur: "#BBA190",
    titre: "Ralentir sans s'arrêter",
    texte: "La température du corps augmente un peu. Le sommeil et l'hydratation comptent davantage, surtout en fin de phase." },
  retard: { id: "retard", nom: "Règles attendues", court: "fin de cycle", couleur: "#BBA190",
    titre: "Vos règles se font attendre",
    texte: "Le stress, la fatigue ou une période d'entraînement chargée peuvent décaler le cycle." }
};

export const DOULEURS = ["Aucune", "Légères", "Modérées", "Fortes"];
export const HUMEURS = ["Basse", "Neutre", "Positive"];
export const NIVEAUX = ["Récupération", "Séance légère", "Séance modérée", "Séance intense"];
export const SYMPTOMES = ["Crampes", "Fatigue", "Ballonnements", "Maux de tête", "Mal de dos", "Seins sensibles",
  "Envies de sucre", "Irritabilité", "Troubles du sommeil", "Fuites à l'effort"];

export const TYPES = {
  course: { nom: "Course à pied", icone: "i-chaussure" },
  renfo: { nom: "Renforcement", icone: "i-haltere" },
  yoga: { nom: "Yoga", icone: "i-lotus" },
  cardio: { nom: "Cardio", icone: "i-coeur" },
  mobilite: { nom: "Mobilité", icone: "i-etire" }
};

const G = {
  feu: "linear-gradient(125deg,#A63F26 10%,#E07B4F 60%,#E9AE3B)",
  terre: "linear-gradient(125deg,#A63F26 10%,#C9694A 55%,#EFA48D)",
  peche: "linear-gradient(125deg,#B6553A 10%,#E39A76 60%,#F3C9AE)",
  sable: "linear-gradient(125deg,#8E6A5A 10%,#BBA190 55%,#E6D3C2)",
  soleil: "linear-gradient(125deg,#C66A2E 10%,#E9AE3B 75%)",
  rose: "linear-gradient(125deg,#9A5A48 10%,#D8957A 60%,#F1D2BF)"
};

// niveau : 0 récupération, 1 légère, 2 modérée, 3 intense. sec = durée de l'étape en secondes.
export const SEANCES = [
  { id: "fractionne", titre: "Fractionné court", sousTitre: "Vitesse & souffle", type: "course", niveau: 3, public: "Avancée", grad: G.feu, etapes: [
    { nom: "Footing d'échauffement", detail: "Allure tranquille, vous devez pouvoir parler.", sec: 600 },
    { nom: "Gammes", detail: "Montées de genoux, talons-fesses, pas chassés.", sec: 180 },
    { nom: "8 × 30 s rapide / 1 min trot", detail: "Allure soutenue mais contrôlée. Le dernier doit ressembler au premier.", sec: 720 },
    { nom: "Retour au calme", detail: "Footing très lent.", sec: 480 },
    { nom: "Étirements", detail: "Mollets, ischios, quadriceps, 30 s chacun.", sec: 240 } ] },
  { id: "footing-lignes", titre: "Footing et lignes droites", sousTitre: "Endurance", type: "course", niveau: 2, public: "Intermédiaire", grad: G.soleil, etapes: [
    { nom: "Footing", detail: "Allure confortable, en aisance respiratoire.", sec: 1500 },
    { nom: "4 lignes droites", detail: "80 m en accélération progressive, retour en marchant.", sec: 240 },
    { nom: "Étirements", detail: "Mollets et ischios.", sec: 300 } ] },
  { id: "footing-doux", titre: "Footing doux", sousTitre: "Bouger sans forcer", type: "course", niveau: 1, public: "Débutante", grad: G.peche, etapes: [
    { nom: "Marche active", detail: "Pour mettre le corps en route.", sec: 300 },
    { nom: "Footing très lent", detail: "Si vous ne pouvez plus parler, ralentissez ou marchez.", sec: 900 },
    { nom: "Marche et mobilité", detail: "Cercles de hanches, bascule du bassin.", sec: 300 } ] },
  { id: "force-bas", titre: "Force bas du corps", sousTitre: "Puissance", type: "renfo", niveau: 3, public: "Avancée", grad: G.feu, etapes: [
    { nom: "Échauffement", detail: "Mobilité des hanches, squats au poids du corps.", sec: 480 },
    { nom: "Squat · 4 × 6", detail: "Charge lourde, 2 min de repos entre les séries.", sec: 600 },
    { nom: "Soulevé de terre jambes tendues · 4 × 8", detail: "Dos plat, mouvement lent à la descente.", sec: 540 },
    { nom: "Fentes marchées · 3 × 10 par jambe", detail: "Genou aligné avec le pied.", sec: 420 },
    { nom: "Gainage · 3 × 45 s", detail: "Respiration continue, sans bloquer.", sec: 300 },
    { nom: "Étirements", detail: "Fessiers, quadriceps, adducteurs.", sec: 360 } ] },
  { id: "renfo-complet", titre: "Renforcement du corps entier", sousTitre: "Force & confiance", type: "renfo", niveau: 2, public: "Intermédiaire", grad: G.terre, etapes: [
    { nom: "Échauffement", detail: "Jumping jacks légers, rotations d'épaules.", sec: 300 },
    { nom: "Goblet squat · 3 × 10", detail: "Avec un haltère, une bouteille ou un sac.", sec: 300 },
    { nom: "Pompes · 3 × 8", detail: "Sur les genoux si besoin.", sec: 300 },
    { nom: "Rowing élastique · 3 × 12", detail: "Omoplates serrées en fin de mouvement.", sec: 300 },
    { nom: "Pont fessier · 3 × 15", detail: "Pause d'une seconde en haut.", sec: 240 },
    { nom: "Gainage · 3 × 30 s", detail: "Bassin neutre.", sec: 240 },
    { nom: "Étirements", detail: "Pectoraux, dos, hanches.", sec: 120 } ] },
  { id: "renfo-doux", titre: "Gainage et renfo doux", sousTitre: "Tonicité", type: "renfo", niveau: 1, public: "Tous niveaux", grad: G.rose, etapes: [
    { nom: "Respiration et périnée", detail: "Contraction douce du périnée à l'expiration, relâchement à l'inspiration.", sec: 120 },
    { nom: "Pont fessier · 3 × 12", detail: "Sans cambrer le bas du dos.", sec: 240 },
    { nom: "Bird-dog · 3 × 10", detail: "À quatre pattes, bras et jambe opposés.", sec: 240 },
    { nom: "Gainage latéral sur les genoux · 3 × 20 s", detail: "De chaque côté.", sec: 240 },
    { nom: "Étirements doux", detail: "Posture de l'enfant, torsion allongée.", sec: 360 } ] },
  { id: "pilates", titre: "Pilates & périnée", sousTitre: "Gainage en profondeur", type: "renfo", niveau: 1, public: "Tous niveaux", grad: G.rose, etapes: [
    { nom: "Respiration latérale", detail: "Les côtes s'ouvrent, le ventre reste engagé.", sec: 180 },
    { nom: "Hundred, genoux pliés", detail: "Petits battements de bras, 5 inspirations, 5 expirations.", sec: 180 },
    { nom: "Enroulé assisté", detail: "Vertèbre par vertèbre, mains derrière les cuisses.", sec: 240 },
    { nom: "Bird-dog", detail: "Lent et contrôlé.", sec: 240 },
    { nom: "Clamshell · 2 × 15", detail: "Allongée sur le côté, genoux pliés.", sec: 240 },
    { nom: "Gainage latéral", detail: "Sur les genoux ou les pieds.", sec: 240 },
    { nom: "Relâchement", detail: "Allongée, respiration libre.", sec: 180 } ] },
  { id: "yoga-dynamique", titre: "Yoga dynamique", sousTitre: "Souffle & mouvement", type: "yoga", niveau: 2, public: "Intermédiaire", grad: G.peche, etapes: [
    { nom: "Respiration", detail: "Assise, respiration ample par le nez.", sec: 120 },
    { nom: "Salutations au soleil × 5", detail: "Un mouvement par respiration.", sec: 480 },
    { nom: "Guerrier I, II et triangle", detail: "45 s par posture et par côté.", sec: 480 },
    { nom: "Équilibres", detail: "Arbre, guerrier III.", sec: 300 },
    { nom: "Torsions et étirements", detail: "Au sol.", sec: 300 },
    { nom: "Relaxation", detail: "Allongée, yeux fermés.", sec: 120 } ] },
  { id: "yoga-doux", titre: "Yoga énergie & mobilité", sousTitre: "Calme & souplesse", type: "yoga", niveau: 1, public: "Débutante", grad: G.peche, etapes: [
    { nom: "Respiration assise", detail: "Inspirez 4 s, expirez 6 s.", sec: 120 },
    { nom: "Chat-vache", detail: "Suivez votre respiration.", sec: 120 },
    { nom: "Salutation lente × 3", detail: "Sans forcer sur les étirements.", sec: 360 },
    { nom: "Pigeon", detail: "Une minute par côté, avec un coussin si besoin.", sec: 240 },
    { nom: "Posture de l'enfant", detail: "Genoux écartés, front au sol.", sec: 180 },
    { nom: "Relaxation", detail: "Allongée.", sec: 180 } ] },
  { id: "hiit", titre: "Cardio fractionné", sousTitre: "Boost d'énergie", type: "cardio", niveau: 3, public: "Avancée", grad: G.feu, etapes: [
    { nom: "Échauffement", detail: "Marche sur place, montées de genoux, rotations.", sec: 300 },
    { nom: "8 tours : 30 s d'effort / 30 s de repos", detail: "Jumping jacks, squats sautés, mountain climbers, burpees.", sec: 960 },
    { nom: "Récupération", detail: "Marche lente.", sec: 120 },
    { nom: "Retour au calme", detail: "Étirements.", sec: 120 } ] },
  { id: "cardio-continu", titre: "Cardio continu", sousTitre: "Vélo, elliptique ou marche rapide", type: "cardio", niveau: 2, public: "Intermédiaire", grad: G.soleil, etapes: [
    { nom: "Échauffement", detail: "Allure facile.", sec: 300 },
    { nom: "Effort continu", detail: "Effort régulier, environ 6 sur 10.", sec: 1200 },
    { nom: "Retour au calme", detail: "Allure facile, puis étirements.", sec: 300 } ] },
  { id: "marche", titre: "Marche active", sousTitre: "Bouger en douceur", type: "cardio", niveau: 1, public: "Tous niveaux", grad: G.sable, etapes: [
    { nom: "Marche active", detail: "Pas rapide, bras qui accompagnent.", sec: 1500 },
    { nom: "Étirements", detail: "Mollets et hanches.", sec: 300 } ] },
  { id: "mobilite", titre: "Mobilité douce", sousTitre: "Récupération & respiration", type: "mobilite", niveau: 0, public: "Tous niveaux", grad: G.sable, etapes: [
    { nom: "Chat-vache", detail: "10 respirations lentes.", sec: 120 },
    { nom: "Bascule du bassin allongée", detail: "Soulage souvent les crampes.", sec: 120 },
    { nom: "Ouverture de hanches", detail: "Une minute et demie par côté.", sec: 180 },
    { nom: "Torsion allongée", detail: "Une minute par côté.", sec: 120 },
    { nom: "Posture de l'enfant", detail: "Respirez dans le dos.", sec: 120 },
    { nom: "Respiration abdominale", detail: "Allongée, une main sur le ventre.", sec: 240 } ] },
  { id: "recup-active", titre: "Récupération active", sousTitre: "Relancer la circulation", type: "mobilite", niveau: 0, public: "Tous niveaux", grad: G.sable, etapes: [
    { nom: "Marche tranquille", detail: "Dehors si possible.", sec: 600 },
    { nom: "Auto-massage", detail: "Rouleau ou balle, mollets et cuisses.", sec: 300 },
    { nom: "Étirements doux", detail: "Sans chercher l'amplitude.", sec: 300 } ] }
];
SEANCES.forEach(s => { s.duree = Math.round(s.etapes.reduce((a, e) => a + e.sec, 0) / 60); s.icone = TYPES[s.type].icone; });

const R = (titre, moment, tags, couleurs, temps, ingredients, etapes) => ({ titre, moment, tags, couleurs, temps, ingredients, etapes });

const recettes = {
  dahl: R("Dahl de lentilles corail et épinards", "Dîner", ["Fer", "Réconfortant"], ["#E9A15F", "#C96B3C"], "30 min",
    ["150 g de lentilles corail", "20 cl de lait de coco", "2 poignées d'épinards", "1 oignon, 1 gousse d'ail", "1 c. à café de curry", "Riz basmati, 1 citron"],
    ["Faire revenir l'oignon et l'ail avec le curry.", "Ajouter les lentilles, le lait de coco et 30 cl d'eau, cuire 20 min.", "Incorporer les épinards en fin de cuisson. Servir avec le riz et un filet de citron."]),
  smoothie: R("Smoothie banane, cacao et avoine", "Avant séance", ["Magnésium"], ["#D9A86C", "#8A5A3B"], "5 min",
    ["1 banane", "25 cl de lait ou de boisson végétale", "2 c. à soupe de flocons d'avoine", "1 c. à café de cacao non sucré"],
    ["Tout mixer.", "À boire 1 h à 1 h 30 avant la séance."]),
  quinoa: R("Bol d'énergie quinoa et légumes rôtis", "Déjeuner", ["Énergie", "Anti-inflammatoire"], ["#E8B55A", "#B9622F"], "35 min",
    ["80 g de quinoa", "1 patate douce", "1 poivron", "100 g de pois chiches", "Feta, huile d'olive, cumin"],
    ["Rôtir la patate douce et le poivron en cubes 25 min à 200 °C avec l'huile et le cumin.", "Cuire le quinoa 12 min.", "Assembler avec les pois chiches et la feta émiettée."]),
  oats: R("Overnight oats aux fruits rouges", "Petit-déjeuner", ["Avant séance"], ["#EFB6B0", "#B24A5A"], "5 min la veille",
    ["50 g de flocons d'avoine", "1 yaourt nature", "10 cl de lait", "1 poignée de fruits rouges", "1 c. à café de miel"],
    ["Mélanger l'avoine, le yaourt et le lait dans un bocal.", "Laisser au frais toute la nuit.", "Ajouter les fruits rouges et le miel le matin."]),
  wrap: R("Wrap poulet, avocat et crudités", "Après séance", ["Protéines"], ["#D9C76A", "#7FA05A"], "15 min",
    ["1 galette de blé complet", "100 g de poulet cuit", "½ avocat", "Carotte râpée, salade", "1 c. à soupe de fromage blanc, citron"],
    ["Écraser l'avocat avec le fromage blanc et le citron.", "Garnir la galette de poulet et de crudités.", "Rouler serré et couper en deux."]),
  yaourt: R("Yaourt grec, miel et noix", "En-cas", ["Récupération"], ["#F3E1A8", "#D6B35A"], "2 min",
    ["1 yaourt grec", "1 c. à café de miel", "1 poignée de noix", "Quelques fruits frais"],
    ["Tout mélanger dans un bol.", "Idéal dans l'heure qui suit une séance."]),
  patate: R("Patate douce rôtie et pois chiches", "Dîner", ["Glucides complexes", "Rassasiant"], ["#F0B870", "#D9823C"], "40 min",
    ["1 grosse patate douce", "1 boîte de pois chiches", "1 c. à café de paprika", "Yaourt, herbes fraîches"],
    ["Couper la patate douce en quartiers, rôtir 30 min à 200 °C.", "Ajouter les pois chiches épicés les 15 dernières minutes.", "Servir avec une sauce yaourt aux herbes."]),
  soupe: R("Soupe de courge et lentilles", "Dîner", ["Fibres", "Réconfortant"], ["#F4D295", "#E0A040"], "35 min",
    ["500 g de courge", "80 g de lentilles corail", "1 oignon", "1 litre de bouillon", "Graines de courge"],
    ["Faire revenir l'oignon, ajouter la courge en cubes et les lentilles.", "Couvrir de bouillon et cuire 25 min.", "Mixer et parsemer de graines."])
};

export const NUTRITION = {
  regles: { intro: "Pendant les règles, on mise sur le fer, le magnésium et des plats réconfortants.",
    conseils: ["Associez les aliments riches en fer (lentilles, épinards, viande rouge) à une source de vitamine C pour mieux l'absorber.",
      "Une boisson chaude et une bouillotte aident souvent contre les crampes.",
      "Mangez suffisamment, même si l'appétit baisse : votre corps a besoin d'énergie pour s'entraîner."],
    recettes: [recettes.dahl, recettes.smoothie] },
  folli: { intro: "L'énergie remonte souvent : c'est le moment de bien alimenter les séances exigeantes.",
    conseils: ["Prévoyez des glucides avant les séances intenses : pain complet, riz, fruits.",
      "Une source de protéines à chaque repas aide la récupération.",
      "Les légumes et les aliments fermentés limitent les ballonnements."],
    recettes: [recettes.quinoa, recettes.oats] },
  ovu: { intro: "Énergie souvent au plus haut : pensez surtout à la récupération après l'effort.",
    conseils: ["Mangez dans l'heure qui suit une séance intense : protéines et glucides.",
      "Buvez davantage par temps chaud ou lors des longues séances.",
      "Les fruits et légumes colorés soutiennent la récupération."],
    recettes: [recettes.wrap, recettes.yaourt] },
  luteale: { intro: "Envies de sucre et fatigue peuvent augmenter en fin de cycle : on stabilise avec des glucides complexes.",
    conseils: ["Les glucides complexes (patate douce, légumineuses, céréales complètes) limitent les fringales.",
      "Pour le magnésium : chocolat noir, amandes, bananes.",
      "Buvez un peu plus : la température du corps est légèrement plus élevée."],
    recettes: [recettes.patate, recettes.soupe] },
  neutre: { intro: "Des repères simples pour bien alimenter vos séances.",
    conseils: ["Des glucides avant les séances longues ou intenses.",
      "Protéines et glucides dans l'heure qui suit l'effort.",
      "Buvez régulièrement dans la journée, pas seulement pendant la séance."],
    recettes: [recettes.quinoa, recettes.wrap] }
};

export const RECUP = [
  { id: "bassin", titre: "Mobilité du bassin", duree: "10 min", texte: "Soulage souvent les crampes et le bas du dos.",
    etapes: ["Bascule du bassin allongée, 1 min", "Genoux contre la poitrine, 1 min", "Torsion allongée, 1 min par côté", "Posture de l'enfant, 2 min", "Respiration abdominale, 3 min"] },
  { id: "jambes", titre: "Étirements après la course", duree: "12 min", texte: "Mollets, ischios, psoas et fessiers.",
    etapes: ["Mollets contre un mur, 45 s par jambe", "Ischios, jambe tendue sur une marche, 45 s", "Fente basse pour le psoas, 45 s par côté", "Fessiers en position du pigeon, 1 min par côté", "Quadriceps debout, 45 s par jambe"] },
  { id: "soir", titre: "Routine du soir", duree: "8 min", texte: "Pour mieux s'endormir après une nuit courte.",
    etapes: ["Coupez les écrans 30 min avant le coucher", "Respiration 4-6 pendant 3 min", "Étirements doux au sol", "Chambre fraîche, autour de 18 °C", "Heure de coucher régulière"] },
  { id: "rouleau", titre: "Auto-massage au rouleau", duree: "8 min", texte: "Après une séance intense ou des jambes lourdes.",
    etapes: ["Mollets, 1 min par jambe", "Ischios, 1 min par jambe", "Quadriceps, 1 min par jambe", "Fessiers, 1 min par côté"] }
];
