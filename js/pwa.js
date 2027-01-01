// Ce module est ajouté aux pages lors de la construction pour la tablette.
if ("serviceWorker" in navigator && window.isSecureContext) {
    const url = new URL("../sw.js", import.meta.url);
    const portee = new URL("../", import.meta.url);
    navigator.serviceWorker.register(url, { scope: portee.pathname, updateViaCache: "none" })
        .then(registration => {
            function proposerMiseAJour() {
                if (!registration.waiting || !navigator.serviceWorker.controller || document.getElementById("mise-a-jour-carnet")) return;
                const bouton = document.createElement("button");
                bouton.id = "mise-a-jour-carnet";
                bouton.textContent = "Mettre à jour le carnet";
                bouton.type = "button";
                bouton.style.cssText = "position:fixed;bottom:12px;right:12px;z-index:10000";
                bouton.addEventListener("click", () => {
                    bouton.disabled = true;
                    registration.waiting?.postMessage("ACTIVER");
                });
                document.body.append(bouton);
            }
            proposerMiseAJour();
            if (navigator.onLine) registration.update().catch(() => {});
            registration.addEventListener("updatefound", () => {
                const installation = registration.installing;
                installation?.addEventListener("statechange", () => {
                    proposerMiseAJour();
                    if (installation.state === "redundant" && navigator.serviceWorker.controller) {
                        const message = document.createElement("p");
                        message.setAttribute("role", "status");
                        message.textContent = "La mise à jour n’a pas pu être préparée. La version actuelle reste disponible.";
                        document.body.prepend(message);
                    }
                });
            });
            let controle = Boolean(navigator.serviceWorker.controller);
            navigator.serviceWorker.addEventListener("controllerchange", () => {
                if (controle) location.reload();
                controle = true;
            });
            window.addEventListener("online", () => registration.update().catch(() => {}));
        })
        .catch(() => {
            const message = document.createElement("p");
            message.textContent = "Le mode hors ligne n’a pas pu être préparé. Vérifiez la connexion puis rechargez.";
            message.setAttribute("role", "alert");
            document.body.prepend(message);
        });
}
