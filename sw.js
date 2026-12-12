/* ========================================================================
   sw.js — Service Worker Cardápio Petry 3D
   Estratégia de cache (conforme CLAUDE.md):
     - HTML / CSS / JS:  Network-First (sempre busca versão nova; fallback cache)
     - .glb / imagens:    Cache-First (cache durável, rede como fallback)
   ======================================================================== */

const CACHE_NAME = "petry3d-v1";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./assets/css/design-tokens.css",
  "./assets/css/main.css",
  "./assets/js/core.js?v=2",
  "./assets/js/viewer.js?v=2",
  "./assets/js/ui.js?v=7",
  "./assets/js/supabase-client.js",
  "./assets/js/favoritos.js",
  "./assets/js/cupons.js",
  "./assets/js/pix.js",
  "./assets/js/carrinho.js",
  "./assets/js/comanda.js",
  "./assets/js/pedidos.js?v=2",
  "./assets/js/reservas.js",
  "./assets/js/analytics.js",
  "./assets/js/avaliacoes.js",
  "./assets/vendor/qrcode.min.js",
  "./manifest.json"
];

const GLB_PATTERN = /\.(glb|gltf)(\?.*)?$/;
const IMAGE_PATTERN = /\.(jpg|jpeg|png|webp|svg|ico)(\?.*)?$/;
const ASSET_PATTERN = /\.(css|js)(\?.*)?$/;

/* ── Install: precache estático ──────────────────────────────────────── */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("[SW] falha ao precachear alguns assets:", err);
      });
    })
  );
  self.skipWaiting();
});

/* ── Activate: limpe caches antigos ──────────────────────────────────── */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

/* ── Fetch: estratégia por tipo de recurso ───────────────────────────── */
self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  // Ignora requisições não-GET e Supabase (sempre ao vivo)
  if (event.request.method !== "GET") return;
  if (url.includes("supabase.co")) return;

  // HTML: Network-First (cardápio sempre atualizado)
  if (event.request.mode === "navigate" || url.endsWith(".html")) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // CSS / JS: Network-First com cache de fallback
  if (ASSET_PATTERN.test(url)) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request).then((cached) => cached || fetch(event.request)))
    );
    return;
  }

  // .glb / imagens: Cache-First (3D e fotos carregam rápido off-line)
  if (GLB_PATTERN.test(url) || IMAGE_PATTERN.test(url)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          return res;
        });
      })
    );
    return;
  }

  // Demais requisições: tenta rede, depois cache
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
