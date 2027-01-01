import { obtenirCleDate } from "./store.js";

export function verifierSauvegarde(etat) {
    if (!etat || typeof etat !== "object" || Array.isArray(etat)
        || !etat.commandesParJour || typeof etat.commandesParJour !== "object"
        || Array.isArray(etat.commandesParJour) || !Array.isArray(etat.commandesHabituelles)) {
        throw new Error("Ce fichier n’est pas une sauvegarde complète du carnet.");
    }
    const verifierCommandes = liste => Array.isArray(liste) && liste.every(c =>
        c && typeof c.nom === "string" && Array.isArray(c.produits)
        && c.produits.every(p => p && typeof p.nom === "string"
            && Number.isSafeInteger(p.quantite) && p.quantite > 0));
    for (const [date, commandes] of Object.entries(etat.commandesParJour)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !verifierCommandes(commandes))
            throw new Error("Une journée contient des commandes illisibles.");
    }
    if (!verifierCommandes(etat.commandesHabituelles))
        throw new Error("Les commandes habituelles sont illisibles.");
    for (const cle of ["annulationsHabituelles", "paiementsHabituelles", "emballagesParJour",
        "repartitionsParJour", "archivesParJour"]) {
        if (etat[cle] != null && (typeof etat[cle] !== "object" || Array.isArray(etat[cle])))
            throw new Error("Une partie de la sauvegarde est illisible.");
    }
    if (etat.reglesProduits != null && !Array.isArray(etat.reglesProduits))
        throw new Error("Les règles produits sont illisibles.");
    return etat;
}

export function resumeSauvegarde(etat) {
    verifierSauvegarde(etat);
    return {
        jours: Object.keys(etat.commandesParJour).length,
        commandes: Object.values(etat.commandesParJour).reduce((n, liste) => n + liste.length, 0),
        habituelles: etat.commandesHabituelles.length,
        archives: Object.keys(etat.archivesParJour || {}).length
    };
}

export function fichierSauvegarde(etat) {
    verifierSauvegarde(etat);
    return new File([JSON.stringify(etat, null, 2)], "sauvegarde-" + obtenirCleDate(new Date()) + ".json",
        { type: "application/json" });
}

export function telechargerFichier(fichier) {
    const url = URL.createObjectURL(fichier);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = fichier.name;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function noterExport() {
    try { localStorage.setItem("carnet-dernier-export", obtenirCleDate(new Date())); } catch {}
}

export function dernierExport() {
    try { return localStorage.getItem("carnet-dernier-export"); } catch { return null; }
}
