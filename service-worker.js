const CACHE_NAME = "cardapio-petry-v5";
const ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./admin-login.html",
  "./manifest.json",
  "./prato.glb"
];

// Força o novo SW a ativar imediatamente e tomar controle das páginas
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      ),
      self.clients.claim()
    ])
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
      // fallback offline: só para documentos, serve o próprio arquivo se estiver em cache,
      // senão devolve uma resposta vazia para não misturar index.html com admin.html
      if (e.request.destination === "document") {
        return caches.match(e.request).then((cached) => cached || new Response("", { status: 200, statusText: "offline" }));
      }
    })
  );
});
