const base = new URL("./", self.location.href);
const PREFIXE = "carnet-" + encodeURIComponent(base.pathname) + "-";
const CACHE = PREFIXE + "__VERSION__";
const RESSOURCES = __RESSOURCES__;
self.addEventListener("install", event => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE);
        try {
            await cache.addAll(RESSOURCES.map(nom => new URL(nom, base).href));
        } catch (e) {
            await caches.delete(CACHE);
            throw e;
        }
    })());
});
self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        // Cette étape n’est atteinte qu’après une installation réussie.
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
        if (trouve) return trouve;
        try {
            const reponse = await fetch(requete);
            if (reponse.ok || requete.mode !== "navigate") return reponse;
        } catch {
            if (requete.mode !== "navigate") return Response.error();
        }
        return await cache.match(new URL("hors-ligne.html", base).href) || Response.error();
    })());
});
