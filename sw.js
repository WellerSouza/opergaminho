// Service worker: deixa o app abrir rápido e funcionar sem internet (mostra as últimas notícias baixadas).
const VERSAO = "pergaminho-v1";
const ARQUIVOS = ["./", "index.html", "styles.css", "app.js", "config.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/pena.svg", "privacidade.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Firebase, fontes, anúncios: direto da rede

  // Notícias: tenta a rede primeiro, cai no cache se estiver offline
  if (url.pathname.endsWith("/data/noticias.json")) {
    e.respondWith(fetch(e.request).then((r) => {
      const copia = r.clone();
      caches.open(VERSAO).then((c) => c.put("data/noticias.json", copia));
      return r;
    }).catch(() => caches.match("data/noticias.json")));
    return;
  }

  // Resto do app: rede primeiro (para pegar atualizações), cache se offline
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match("index.html"))));
});
