// Service worker: deixa o app instalável e abrindo mesmo sem internet.
// Arquivos do app: tenta a rede primeiro (pega atualizações) e usa a cópia guardada se estiver sem sinal.
// Bibliotecas externas (mapa, leitor de fotos): usa a cópia guardada, que não muda.
// Cálculo de rotas (OSRM) não é guardado aqui: o app já guarda as distâncias no aparelho.
const CACHE = "rotas-v1";
const APP = ["./", "index.html", "bairros-mapa.js", "manifest.webmanifest", "icones/icone-192.png", "icones/icone-512.png", "icones/favicon-32.png", "icones/apple-touch-icon.png"];
const LIBS = ["https://unpkg.com/leaflet@1.9.4/dist/leaflet.css", "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([...APP, ...LIBS])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req).then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return r;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
    );
  } else if (/^(unpkg\.com|cdn\.jsdelivr\.net)$/.test(url.host)) {
    // bibliotecas (mapa e leitor de fotos): guarda na primeira vez e reaproveita; o leitor guarda o próprio idioma
    e.respondWith(
      caches.match(req).then((guardado) => guardado || fetch(req).then((r) => {
        if (r.ok || r.type === "opaque") { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
        return r;
      }))
    );
  }
});
