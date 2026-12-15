// Fonctionnement hors ligne : on garde une copie des fichiers de l'application.
// Changez VERSION à chaque mise en ligne pour forcer la mise à jour chez les utilisatrices.
const VERSION = "vive-v3";
const FICHIERS = ["./", "index.html", "style.css", "app.js", "store.js", "moteur.js", "contenu.js", "demo.js", "util.js", "compte.js", "config.js",
  "icon.svg", "icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Réseau d'abord, copie locale si hors ligne
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // On ne touche qu'aux fichiers du site et aux polices (jamais aux échanges avec Supabase)
  if (url.origin !== location.origin && !url.hostname.startsWith("fonts.g")) return;
  e.respondWith(
    fetch(e.request).then(rep => {
      if (rep.ok && (new URL(e.request.url).origin === location.origin || e.request.url.includes("fonts.g"))) {
        const copie = rep.clone(); caches.open(VERSION).then(c => c.put(e.request, copie));
      }
      return rep;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
