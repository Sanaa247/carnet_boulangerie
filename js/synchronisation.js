// Les envois sont ordonnés pour conserver la dernière version enregistrée.
let envoi = Promise.resolve();
export function synchroniserEtat(etat) {
    if (typeof document === "undefined" || !document.querySelector('meta[name="carnet-serveur"]')) {
        return Promise.resolve(false);
    }
    const copie = JSON.stringify(etat);
    envoi = envoi.catch(() => false).then(async () => {
        try {
            const reponse = await fetch("/etat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: copie,
                cache: "no-store",
                signal: AbortSignal.timeout(5000)
            });
            if (!reponse.ok) throw new Error("Synchronisation indisponible");
            document.getElementById("alerte-synchronisation")?.remove();
            return true;
        } catch {
            const alerte = document.getElementById("alerte-synchronisation") || document.createElement("p");
            alerte.id = "alerte-synchronisation";
            alerte.setAttribute("role", "alert");
            alerte.textContent = "La copie serveur n’a pas été mise à jour. Vérifiez le serveur.";
            document.body.prepend(alerte);
            return false;
        }
    });
    return envoi;
}
