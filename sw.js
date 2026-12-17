/* GTK-NC v29 — service worker PWA (kit app locale + partage QR).
   IMPORTANT PUBLICATION : ce fichier doit aussi exister à la RACINE du site
   publié (www/sw.js, à côté d'index.html), pas seulement sous assets/.
   Un service worker ne contrôle que son dossier et ses sous-dossiers :
   sous assets/ il ne peut pas rendre le jeu hors ligne. Le jeu tente
   d'abord "sw.js" (racine), puis "assets/sw.js" en repli (aperçu Muse,
   où le périmètre peut refuser : échec propre, offline par export autonome).
   Mise à jour : la page est servie réseau d'abord (toujours la dernière
   version en ligne), le nouveau cache remplace l'ancien à l'activation,
   et la sauvegarde locale (localStorage) n'est jamais touchée. */
"use strict";
var CACHE = "gtk-nc-v29-final";
var CORE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "assets/nc-exact.dat",
  "assets/nc-lieux.json",
  "assets/sons/tir.wav",
  "assets/sons/boom.wav",
  "assets/sons/ok.wav",
  "assets/sons/machette.wav",
  "assets/sons/hache.wav",
  "assets/sons/oiseaux.wav",
  "assets/sons/vagues.wav",
  "assets/sons/moteur_auto.wav",
  "assets/sons/moteur_moto.wav",
  "assets/sons/moteur_bateau.wav",
  "assets/sons/moteur_helico.wav"
];
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () { /* un fichier absent ne bloque pas l'installation */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== new URL(self.registration.scope).origin) return;
  if (req.mode === "navigate") {
    /* page : réseau d'abord (toujours la dernière version), cache si hors ligne */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put("index.html", copy); });
        return res;
      }).catch(function () {
        return caches.match("index.html").then(function (r) {
          return r || caches.match("./");
        });
      })
    );
    return;
  }
  /* données, sons, icônes : cache d'abord (rapide, hors ligne), puis réseau
     mis en cache ; en arrière-plan on rafraîchit pour la visite suivante. */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
