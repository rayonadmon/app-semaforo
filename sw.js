/* Service worker: guarda la app en el teléfono para que funcione sin internet.
 * Si cambias cualquier archivo de la app, sube el número de CACHE (v1 → v2) para que los teléfonos tomen la versión nueva. */
var CACHE = "app-semaforo-v3";
var ARCHIVOS = [
  "./", "index.html", "estilos.css", "config.js", "data.js", "ideas.js", "app.js", "manifest.webmanifest",
  "iconos/icono-192.png", "iconos/icono-512.png", "iconos/icono-maskable-512.png", "iconos/apple-touch-icon.png"
];
self.addEventListener("install", function (e) {
  // cache: "reload" = pide cada archivo al servidor y no a la memoria del navegador, para no guardar una versión vieja.
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ARCHIVOS.map(function (u) { return new Request(u, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).catch(function () {
        if (req.mode === "navigate") return caches.match("index.html");
      });
    })
  );
});
