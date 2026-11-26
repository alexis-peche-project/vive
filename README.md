# VIVE · Bouger, équilibrer, rayonner

Application web pour les sportives : la séance du jour s'adapte au cycle menstruel **et surtout au ressenti du jour** (énergie, sommeil, douleurs, humeur), avec un suivi du cycle, de la récupération, de la nutrition et du bien-être.

Site statique (HTML, CSS, JavaScript), sans serveur ni dépendance : il se déploie gratuitement sur GitHub Pages.

## Fonctionnalités

| Rubrique | Ce que fait l'application |
|---|---|
| **Profil** | Création en 2 minutes : prénom, sport principal, contraception hormonale ou non, dernières règles, durée du cycle. Mode démonstration avec 3 mois de données. |
| **Check-in du jour** | Énergie, sommeil, douleurs, humeur, symptômes (dont fuites à l'effort). |
| **Séance du jour** | Recommandation calculée à partir du ressenti, de la charge des jours précédents (séance épuisante la veille, séances intenses rapprochées) et du sport préféré. La phase du cycle est indiquée sans primer sur les sensations. L'explication du choix est affichée et l'utilisatrice peut choisir une version plus douce ou plus intense. |
| **Séances** | 14 séances (course, renforcement, yoga, cardio, mobilité, Pilates et périnée), séance guidée avec minuteur par étape, ressenti après l'effort, journal d'entraînement et ajout d'activités faites ailleurs. |
| **Cycle** | Anneau du cycle, calendrier avec règles notées et prévisions, détail et notes de chaque jour, cycle moyen recalculé automatiquement, historique. Avec une contraception hormonale, pas de phases : tout repose sur le ressenti. |
| **Statistiques** | Énergie moyenne par phase, symptômes fréquents, et un enseignement personnel (par exemple l'effet des nuits courtes sur l'énergie). |
| **Alertes santé** | Douleurs fortes (orientation vers un professionnel, endométriose), retard de règles, absence de règles depuis plus de 3 mois (signal possible de RED-S). |
| **Bien-être** | Hydratation (objectif réglable, historique sur 7 jours), nutrition et recettes selon la phase, respiration guidée 4-6, journal d'humeur, routines de récupération conseillées selon la journée. |
| **Coach** | Copie d'un statut du jour (vert, orange ou rouge) à envoyer à sa coach, sans aucun détail sur le cycle. |
| **Données** | Export et import (fichier JSON), résumé imprimable pour le médecin, suppression totale. |
| **Application installable** | Ajout à l'écran d'accueil du téléphone et fonctionnement hors ligne (une fois en ligne en https). |

## Confidentialité

Toutes les données sont enregistrées **dans le navigateur de l'utilisatrice** (`localStorage`). Rien n'est envoyé sur un serveur. Conséquence : si elle change de téléphone ou vide son navigateur, elle doit passer par **Profil → Exporter / Importer**.

## Mettre le site en ligne avec GitHub Pages

1. Créez un dépôt sur GitHub (par exemple `vive`), public.
2. Envoyez-y **le contenu de ce dossier** (le fichier `index.html` doit être à la racine du dépôt) :
   - sans ligne de commande : bouton **Add file → Upload files**, glissez tous les fichiers et dossiers, puis **Commit changes** ;
   - avec git :
     ```bash
     git init
     git add .
     git commit -m "Première version de VIVE"
     git branch -M main
     git remote add origin https://github.com/VOTRE-COMPTE/vive.git
     git push -u origin main
     ```
3. Dans le dépôt : **Settings → Pages → Build and deployment**, choisissez **Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.
4. Après une à deux minutes, le site est en ligne à l'adresse `https://VOTRE-COMPTE.github.io/vive/`.

À chaque nouvelle version, pensez à changer `VERSION` dans `sw.js` (par exemple `vive-v2`) pour que les téléphones récupèrent les nouveaux fichiers.

## Tester sur son ordinateur

Les modules JavaScript ne se chargent pas en ouvrant `index.html` par double-clic. Lancez un petit serveur dans le dossier :

```bash
python3 -m http.server 8000
```

puis ouvrez `http://localhost:8000`.

## Organisation du code

```
index.html            structure de la page et icônes
css/style.css         charte graphique VIVE et mise en page (ordinateur et téléphone)
js/app.js             écrans, navigation et actions
js/moteur.js          logique : phases du cycle, recommandation de séance, alertes, statistiques
js/contenu.js         séances, recettes, conseils, routines de récupération (textes à modifier ici)
js/store.js           enregistrement des données dans le navigateur
js/demo.js            données de démonstration
js/util.js            fonctions de dates et de texte
sw.js                 fonctionnement hors ligne
manifest.webmanifest  installation sur l'écran d'accueil
assets/               icônes
```

Pour ajouter une séance, ajoutez un objet dans `SEANCES` (fichier `js/contenu.js`) : `niveau` va de 0 (récupération) à 3 (intense), et chaque étape a une durée `sec` en secondes.

## Limites et prochaines étapes

- **Pas de comptes ni de synchronisation** entre appareils : il faudrait un serveur, et des données de santé imposent en France un hébergement certifié **HDS** et une conformité RGPD renforcée.
- **Contenus à faire valider** par des professionnels : médecin du sport, sage-femme ou kinésithérapeute, diététicienne.
- **Pas de lien avec les montres** (Apple Santé, Garmin, etc.) : cela demande une application mobile native ou un serveur.
- **Statut dans les stores** : pour l'App Store et Google Play, il faudra ensuite emballer l'application (par exemple avec Capacitor).

VIVE n'est pas un dispositif médical. Les phases du cycle sont des estimations et ne doivent pas servir de contraception.
