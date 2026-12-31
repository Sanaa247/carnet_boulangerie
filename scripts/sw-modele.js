const base = new URL("./", self.location.href);
const PREFIXE = "carnet-" + encodeURIComponent(base.pathname) + "-";
const CACHE = PREFIXE + "__VERSION__";
const RESSOURCES = __RESSOURCES__;
self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE).then(cache =>
        cache.addAll(RESSOURCES.map(nom => new URL(nom, base).href))));
});
self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        for (const nom of await caches.keys()) {
            if (nom.startsWith(PREFIXE) && nom !== CACHE) await caches.delete(nom);
        }
        await self.clients.claim();
    })());
});
self.addEventListener("message", event => {
    if (event.data === "ACTIVER") self.skipWaiting();
});
self.addEventListener("fetch", event => {
    const requete = event.request;
    const url = new URL(requete.url);
    if (requete.method !== "GET" || url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return;
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const cible = url.pathname === base.pathname ? new URL("index.html", base).href : requete;
        const trouve = await cache.match(cible, { ignoreSearch: true });
        return trouve || fetch(requete);
    })());
});
