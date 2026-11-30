const CACHE_NAME = "cardapio-petry-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./manifest.json",
  "./prato.glb",
  "./server.py"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener("fetch", (e) => {
  e.respondWith(
    caches.match(e.request).then((resp) => {
      if (resp) return resp;
      return fetch(e.request).then((resp) => {
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(e.request, resp.clone());
          return resp;
        });
      });
    }).catch(() => {
      // fallback offline para páginas
      if (e.request.destination === "document") {
        return caches.match("./index.html");
      }
    })
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
});
