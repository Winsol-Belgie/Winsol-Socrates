// SO!Crates Service Worker
// - Pagina, code en data: NETWERK EERST (altijd de nieuwste versie; cache enkel als terugval zonder netwerk)
// - Afbeeldingen/iconen van de app: cache eerst (snel), op de achtergrond bijgewerkt
// - Worker-API (login, chat, foto's, handleidingen, live support): nooit via de service worker
// VERSION ophogen bij wijzigingen aan dit bestand → app toont "Nieuwe versie beschikbaar".
const VERSION = "socrates-2026-12-30";
const CORE = ["./", "./index.html", "./app.js", "./support.js", "./styles.css", "./manifest.json",
              "./app-icon-192.png", "./app-icon-512.png", "./app-favicon-32.png", "./SO-Crates_Icon.png", "./SO-Crates_Logo_mini.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).catch(() => {}));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// De pagina vraagt om de nieuwe versie meteen te activeren (knop "Herladen")
self.addEventListener("message", e => { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                         // POST (foto's, chat …) → gewoon netwerk
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isCdn = url.hostname === "cdnjs.cloudflare.com";
  if (!sameOrigin && !isCdn) return;                        // worker-API en andere sites → gewoon netwerk
  if (sameOrigin && !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  const isImage = /\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname);
  if (isImage || isCdn) {
    // cache eerst, ondertussen bijwerken
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // netwerk eerst (HTML, JS, CSS, JSON) — maar hooguit 3 s wachten: daarna de bewaarde versie tonen.
  // Het netwerkantwoord wordt op de achtergrond toch bewaard, zodat de volgende keer de nieuwe versie klaarstaat.
  // (een navigatie-Request mag niet met extra opties gekopieerd worden → dan via de URL)
  const fresh = (req.mode === "navigate" ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(req, { cache: "no-cache" }))
    .then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(req) || (req.mode === "navigate" ? await caches.match("./index.html") : null);
    if (!cached) return fresh.catch(() => Response.error());
    const timeout = new Promise(r => setTimeout(() => r(null), 3000));
    const res = await Promise.race([fresh.catch(() => null), timeout]);
    return res || cached;
  })());
});
