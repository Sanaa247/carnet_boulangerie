import { dernierExport, fichierSauvegarde, telechargerFichier, noterExport } from "./sauvegarde.js";
import { relireEtatLocal, obtenirCleDate } from "./store.js";

function afficherRappel() {
    const aujourdHui = obtenirCleDate(new Date());
    let ignore = null;
    try { ignore = localStorage.getItem("carnet-rappel-ignore"); } catch {}
    if (dernierExport() === aujourdHui || ignore === aujourdHui || document.getElementById("rappel-sauvegarde")) return;
    const bloc = document.createElement("aside");
    bloc.id = "rappel-sauvegarde";
    bloc.className = "rappel-sauvegarde";
    const texte = document.createElement("span");
    texte.textContent = "Pense à conserver une sauvegarde du carnet sur un autre appareil.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.textContent = "Télécharger la sauvegarde";
    const fermer = document.createElement("button");
    fermer.type = "button";
    fermer.textContent = "Plus tard";
    const statut = document.createElement("span");
    statut.setAttribute("role", "status");
    bouton.onclick = async () => {
        try {
            telechargerFichier(fichierSauvegarde(await relireEtatLocal()));
            noterExport();
            texte.textContent = "Export demandé. Envoie le JSON par e-mail ou copie-le ailleurs.";
            bouton.hidden = true;
        } catch (e) { statut.textContent = e.message; }
    };
    fermer.onclick = () => {
        try { localStorage.setItem("carnet-rappel-ignore", aujourdHui); } catch {}
        bloc.remove();
    };
    bloc.append(texte, bouton, fermer, statut);
    document.body.prepend(bloc);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", afficherRappel, { once: true });
else afficherRappel();
