// Fonctionnement hors ligne : on garde une copie des fichiers de l'application.
// Changez VERSION à chaque mise en ligne pour forcer la mise à jour chez les utilisatrices.
const VERSION = "vive-v1";
const FICHIERS = ["./", "index.html", "css/style.css", "js/app.js", "js/store.js", "js/moteur.js", "js/contenu.js", "js/demo.js", "js/util.js",
  "assets/icon.svg", "assets/icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord, copie locale si hors ligne
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(rep => {
      if (rep.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes("fonts.g"))) {
        const copie = rep.clone(); caches.open(VERSION).then(c => c.put(e.request, copie));
      }
      return rep;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
