// État partagé entre les pages HTML du carnet

const CLE_ETAT = "carnet_boulangerie_etat_v1";
const CLE_CONTEXTE_CAISSE = "carnet_boulangerie_caisse_v1";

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
        reglesProduits: [],
        compteurIdHabituel: 1
    };

    try {
        let brut = localStorage.getItem(CLE_ETAT);
        if (!brut) {
            // Récupérer les commandes des anciennes sessions encore ouvertes.
            brut = sessionStorage.getItem(CLE_ETAT);
            if (brut) localStorage.setItem(CLE_ETAT, brut);
        }
        if (!brut) return defaut;
        const parsed = JSON.parse(brut);
        const regles = Array.isArray(parsed.reglesProduits) ? parsed.reglesProduits : [];
        const reglesActives = retirerRestrictionsExpirees(regles);
        if (reglesActives.length !== regles.length) {
            parsed.reglesProduits = reglesActives;
            localStorage.setItem(CLE_ETAT, JSON.stringify(parsed));
        }
        return {
            dateCle: parsed.dateCle || defaut.dateCle,
            commandesParJour: parsed.commandesParJour || {},
            commandesHabituelles: parsed.commandesHabituelles || [],
            annulationsHabituelles: parsed.annulationsHabituelles || {},
            paiementsHabituelles: parsed.paiementsHabituelles || {},
            emballagesParJour: parsed.emballagesParJour || {},
            reglesProduits: reglesActives,
            compteurIdHabituel: parsed.compteurIdHabituel || 1
        };
    } catch {
        return defaut;
    }
}

export function sauvegarderEtat(etat) {
    localStorage.setItem(CLE_ETAT, JSON.stringify(etat));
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
