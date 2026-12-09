const CACHE_NAME = "cardapio-petry-v8";
const ASSETS = [
  "./manifest.json",
  "./assets/models/prato.glb"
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
  const url = new URL(e.request.url);

  // Documentos HTML (index.html, admin.html, admin-login.html): sempre rede primeiro.
  // Isso evita que o SW sirva versões antigas em cache causando tela preta ou botões sem função.
  if (e.request.destination === "document") {
    e.respondWith(
      fetch(e.request).then((resp) => {
        // Clona e armazena na cache para uso offline futuro, mas serve a rede imediatamente
        const respClone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, respClone));
        return resp;
      }).catch(() => {
        // Falha na rede: tenta servir do cache como fallback
        return caches.match(e.request);
      })
    );
    return;
  }

  // Outros assets (CSS, JS, imagens, fontes): cache-first com rede como fallback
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
      if (e.request.destination === "document") {
        return caches.match(e.request).then((cached) => cached || new Response("", { status: 200, statusText: "offline" }));
      }
    })
  );
});
