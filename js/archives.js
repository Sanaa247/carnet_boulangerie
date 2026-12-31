import { dateDepuisCle } from "./store.js";

export function identifiantCommande(commande, index) {
    return JSON.stringify(commande.estHabituelle
        ? ["habituelle", commande.idHabituelle]
        : ["jour", commande.ordre ?? index]);
}

export function commandesDuJour(etat, date) {
    const jour = dateDepuisCle(date).getDay();
    const habituelles = etat.commandesHabituelles
        .filter(c => c.jourSemaine === jour)
        .map(c => ({
            ...c,
            annulee: (etat.annulationsHabituelles[date] || []).includes(c.idHabituelle),
            paye: Boolean(c.paye || (etat.paiementsHabituelles[date] || []).includes(c.idHabituelle))
        }));
    return [...habituelles, ...(etat.commandesParJour[date] || [])];
}

export function archiverJour(etat, date) {
    const normales = etat.commandesParJour[date] || [];
    const commandes = commandesDuJour(etat, date).map(c => ({
        ...c,
        archiveId: identifiantCommande(c, normales.indexOf(c))
    }));
    const archive = {
        date,
        archiveLe: new Date().toISOString(),
        commandes: JSON.parse(JSON.stringify(commandes)),
        repartitions: JSON.parse(JSON.stringify(etat.repartitionsParJour?.[date] || {}))
    };
    (etat.archivesParJour ||= {})[date] = archive;
    return archive;
}

export function repartitionValide(produits, emballages) {
    return Array.isArray(emballages) && emballages.length > 0
        && emballages.every(lignes => Array.isArray(lignes)
            && lignes.length === produits.length
            && lignes.every(n => Number.isSafeInteger(n) && n >= 0)
            && lignes.some(n => n > 0))
        && produits.every((p, i) => emballages.reduce((s, l) => s + l[i], 0) === p.quantite);
}

export function signatureProduits(produits) {
    return JSON.stringify(produits.map(p => [
        p.nom, p.quantite, p.gout, p.parts, p.decoupe, Boolean(p.sf), Boolean(p.ha)
    ]));
}
