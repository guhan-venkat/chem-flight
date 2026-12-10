const V = "Dec 10 5:19 AM", NAME = "cf-" + "4de667ff67", FILES = ["index.html", "9a.html", "9b.html", "9c.html", "9d.html", "9mix.html", "1.html", "2.html", "6a.html", "6b.html", "7a.html", "7b.html", "8a.html", "8b.html", "3a.html", "3b.html", "4a.html", "4b.html", "5.html", "mix1.html", "mix2.html", "restart.html", "mock1.html", "mock2.html", "review.html", "data.html", "base.css", "app.js", "pages.js", "icon-180.png", "icon-512.png", "manifest.json"];
async function fill() { const c = await caches.open(NAME);
  for (const f of FILES) { if (await c.match(f)) continue; try { const r = await fetch(new Request(f, { cache: "reload" })); if (r.ok) await c.put(f, r); } catch (e) { } } }
async function count() { const c = await caches.open(NAME); return (await c.keys()).length; }
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(fill()); });
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => { if (e.request.method !== "GET") return; const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(NAME); let key = u.pathname.endsWith("/") ? "index.html" : e.request; const hit = await c.match(key, { ignoreSearch: true }); if (hit) return hit;
    try { const r = await fetch(e.request); return r; } catch (err) { return (await c.match("index.html")) || Response.error(); } })()); });
self.addEventListener("message", e => { if (e.data && e.data.type === "status") e.waitUntil((async () => { let n = await count(); if (n < FILES.length) { await fill(); n = await count(); } e.source && e.source.postMessage({ type: "cache", n: Math.min(n, FILES.length), total: FILES.length, v: V }); })()); });
