const CACHE_NAME = "cardapio-petry-v10";

self.addEventListener("install", (e) => {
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

function putCache(req, resp){
  if(!resp || resp.status !== 200 || req.method !== "GET") return;
  caches.open(CACHE_NAME).then((c) => c.put(req, resp.clone())).catch(()=>{});
}

// Rede primeiro, cache como fallback off-line (HTML, CSS, JS).
function redePrimeiro(req){
  return fetch(req).then((resp) => {
    putCache(req, resp);
    return resp;
  }).catch(() => caches.match(req).then((cached) => cached || new Response("", { status: 200, statusText: "offline" })));
}

// Cache primeiro, rede como preenchimento (.glb e imagens pesadas).
function cachePrimeiro(req){
  return caches.match(req).then((cached) => {
    if (cached) return cached;
    return fetch(req).then((resp) => {
      putCache(req, resp);
      return resp;
    });
  }).catch(() => fetch(req));
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Ignora esquemas que nao são http(s) (ex.: chrome-extension).
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  const isHTML = e.request.destination === "document";
  const isCSS  = e.request.destination === "style";
  const isJS   = e.request.destination === "script";
  const isGlb  = url.pathname.endsWith(".glb");
  const isImagem = /\.(jpg|jpeg|png|webp|gif|svg|ico|avif)$/i.test(url.pathname);

  // HTML / CSS / JS: network-first (sempre tenta a rede, cai no cache off-line).
  if (isHTML || isCSS || isJS) {
    e.respondWith(redePrimeiro(e.request));
    return;
  }

  // .glb: cache-first (modelos 3D pesados, nao mudam).
  // Imagens: rede primeiro em modo demo/piloto para nao servir versao antiga em cache;
  // cai no cache apenas quando a rede falha (off-line).
  if (isGlb) {
    e.respondWith(cachePrimeiro(e.request));
    return;
  }
  if (isImagem) {
    e.respondWith(redePrimeiro(e.request));
    return;
  }

  // Demais requisicoes (manifest, fontes, API): rede primeiro com fallback no cache.
  e.respondWith(redePrimeiro(e.request));
});
