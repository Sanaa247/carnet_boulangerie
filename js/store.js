import { synchroniserEtat } from "./synchronisation.js";
import { archiverJour } from "./archives.js";

// État partagé entre les pages HTML du carnet

const CLE_ETAT = "carnet_boulangerie_etat_v1";
const CLE_CONTEXTE_CAISSE = "carnet_boulangerie_caisse_v1";

// IndexedDB conserve le carnet au-delà de la petite limite de localStorage.
let baseLocale = null;
let brutMemoire = null;
const canal = typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("carnet-boulangerie-modifications") : null;

if (canal) canal.onmessage = async () => {
    if (baseLocale) brutMemoire = await lireBase() || brutMemoire;
    else brutMemoire = localStorage.getItem(CLE_ETAT) || brutMemoire;
    window.dispatchEvent(new Event("carnet:modifie"));
};

async function ouvrirBase() {
    if (typeof indexedDB === "undefined") return null;
    return new Promise((resolve, reject) => {
        const demande = indexedDB.open("carnet-boulangerie", 1);
        demande.onupgradeneeded = () => demande.result.createObjectStore("carnet");
        demande.onsuccess = () => resolve(demande.result);
        demande.onerror = () => reject(demande.error);
    });
}

function lireBase() {
    return new Promise((resolve, reject) => {
        const demande = baseLocale.transaction("carnet").objectStore("carnet").get(CLE_ETAT);
        demande.onsuccess = () => resolve(demande.result || null);
        demande.onerror = () => reject(demande.error);
    });
}

function ecrireBrut(brut) {
    brutMemoire = brut;
    if (!baseLocale) {
        try {
            localStorage.setItem(CLE_ETAT, brut);
            return Promise.resolve(true);
        } catch {
            return Promise.resolve(false);
        }
    }
    return new Promise(resolve => {
        const transaction = baseLocale.transaction("carnet", "readwrite");
        transaction.objectStore("carnet").put(brut, CLE_ETAT);
        transaction.oncomplete = () => {
            localStorage.removeItem(CLE_ETAT);
            resolve(true);
        };
        transaction.onabort = transaction.onerror = () => {
            const alerte = document.getElementById("alerte-stockage") || document.createElement("p");
            alerte.id = "alerte-stockage";
            alerte.setAttribute("role", "alert");
            alerte.textContent = "La sauvegarde locale a échoué. Vérifiez l’espace disponible avant de continuer.";
            document.body.prepend(alerte);
            resolve(false);
        };
    });
}

if (typeof document !== "undefined") {
    try {
        baseLocale = await ouvrirBase();
        if (baseLocale) brutMemoire = await lireBase();
    } catch { baseLocale = null; }
    brutMemoire ||= localStorage.getItem(CLE_ETAT);

    // Récupérer la copie serveur sur un navigateur neuf et les archives manquantes.
    if (document.querySelector('meta[name="carnet-serveur"]')) {
        try {
            const reponse = await fetch("/etat");
            if (reponse.ok) {
                const copie = await reponse.json();
                if (copie?.commandesParJour && Array.isArray(copie.commandesHabituelles)) {
                    const local = brutMemoire ? JSON.parse(brutMemoire) : copie;
                    local.archivesParJour = { ...(copie.archivesParJour || {}), ...(local.archivesParJour || {}) };
                    ecrireBrut(JSON.stringify(local));
                }
            }
        } catch {
            // Le carnet local reste disponible si le serveur ne répond pas.
        }
    }
    if (baseLocale && brutMemoire) ecrireBrut(brutMemoire);
}

export const nomsJours = [
    "Dimanche",
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
    "Vendredi",
    "Samedi"
];

export const formatDate = new Intl.DateTimeFormat("fr-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

export function obtenirCleDate(date) {
    const d = new Date(date);
    const annee = d.getFullYear();
    const mois = String(d.getMonth() + 1).padStart(2, "0");
    const jour = String(d.getDate()).padStart(2, "0");
    return `${annee}-${mois}-${jour}`;
}

export function dateDepuisCle(cleDate) {
    const [annee, mois, jour] = cleDate.split("-").map(Number);
    const d = new Date(annee, (mois || 1) - 1, jour || 1);
    d.setHours(12, 0, 0, 0);
    return d;
}

// Une période inclut son dernier jour. Les règles répétitives restent en place.
export function retirerRestrictionsExpirees(regles, aujourdHui = obtenirCleDate(new Date())) {
    return regles.filter(regle => !(regle.type === "date" && regle.fin && regle.fin < aujourdHui));
}

export function chargerEtat() {
    const defaut = {
        dateCle: obtenirCleDate(new Date()),
        commandesParJour: {},
        commandesHabituelles: [],
        annulationsHabituelles: {},
        paiementsHabituelles: {},
        emballagesParJour: {},
        repartitionsParJour: {},
        archivesParJour: {},
        reglesProduits: [],
        compteurIdHabituel: 1
    };

    try {
        let brut = brutMemoire || localStorage.getItem(CLE_ETAT);
        if (!brut) {
            // Récupérer les commandes des anciennes sessions encore ouvertes.
            brut = sessionStorage.getItem(CLE_ETAT);
            if (brut) ecrireBrut(brut);
        }
        if (!brut) return defaut;
        const parsed = JSON.parse(brut);
        const regles = Array.isArray(parsed.reglesProduits) ? parsed.reglesProduits : [];
        const reglesActives = retirerRestrictionsExpirees(regles);
        if (reglesActives.length !== regles.length) {
            parsed.reglesProduits = reglesActives;
            ecrireBrut(JSON.stringify(parsed));
        }
        return {
            dateCle: parsed.dateCle || defaut.dateCle,
            commandesParJour: parsed.commandesParJour || {},
            commandesHabituelles: parsed.commandesHabituelles || [],
            annulationsHabituelles: parsed.annulationsHabituelles || {},
            paiementsHabituelles: parsed.paiementsHabituelles || {},
            emballagesParJour: parsed.emballagesParJour || {},
            repartitionsParJour: parsed.repartitionsParJour || {},
            archivesParJour: parsed.archivesParJour || {},
            reglesProduits: reglesActives,
            compteurIdHabituel: parsed.compteurIdHabituel || 1
        };
    } catch {
        return defaut;
    }
}

// Relire IndexedDB permet de voir aussi les changements effectués dans un autre onglet.
export async function relireEtatLocal() {
    if (baseLocale) {
        const brut = await lireBase();
        if (brut) brutMemoire = brut;
    } else {
        brutMemoire = localStorage.getItem(CLE_ETAT) || brutMemoire;
    }
    return chargerEtat();
}

export function sauvegarderEtat(etat) {
    archiverJour(etat, obtenirCleDate(new Date()));
    const brut = JSON.stringify(etat);
    return ecrireBrut(brut).then(async ok => {
        if (!ok) return false;
        canal?.postMessage("modification");
        window.dispatchEvent(new Event("carnet:modifie"));
        await synchroniserEtat(JSON.parse(brut));
        return true;
    });
}

export function definirContexteCaisse(contexte) {
    sessionStorage.setItem(CLE_CONTEXTE_CAISSE, JSON.stringify(contexte));
}

export function lireContexteCaisse() {
    try {
        const brut = sessionStorage.getItem(CLE_CONTEXTE_CAISSE);
        return brut ? JSON.parse(brut) : null;
    } catch {
        return null;
    }
}

export function effacerContexteCaisse() {
    sessionStorage.removeItem(CLE_CONTEXTE_CAISSE);
}

// Remplacement explicite après validation et export préalable de l’état courant.
export async function remplacerEtatLocal(etat) {
    const brut = JSON.stringify(etat);
    const precedent = brutMemoire;
    const ok = await ecrireBrut(brut);
    if (!ok) {
        brutMemoire = precedent;
        throw new Error("Le stockage local n’a pas pu être mis à jour.");
    }
    canal?.postMessage("modification");
    window.dispatchEvent(new Event("carnet:modifie"));
    const synchronise = await synchroniserEtat(etat);
    return synchronise;
}
