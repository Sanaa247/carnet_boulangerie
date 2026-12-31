import { dateDepuisCle, obtenirCleDate } from "./store.js";
import { nomPourDisponibilite, nomBaseVariante } from "./noms-variantes.js?v=saveurs2";

function correspondAuProduit(produit, nom) {
    return nomPourDisponibilite(produit) === nom || produit.nom.trim() === nom;
}

// Une règle datée prime sur une règle hebdomadaire. À priorité égale,
// la dernière règle enregistrée s'applique.
export function reglePourDate(etat, nom, cleDate) {
    if (!cleDate) return null;
    const jour = dateDepuisCle(cleDate).getDay();
    let hebdo = null;
    let datee = null;
    for (const regle of etat.reglesProduits || []) {
        if (regle.nom !== nom) continue;
        if (regle.type === "hebdomadaire") {
            if (regle.joursAutorises) {
                hebdo = regle.jours.includes(jour) ? regle : { ...regle, indisponible: true };
            } else if (regle.jours.includes(jour)) hebdo = regle;
        }
        if (regle.type === "date" && cleDate >= regle.debut && cleDate <= regle.fin) datee = regle;
    }
    return datee || hebdo;
}

export function quantiteReservee(etat, nom, cleDate, exclusion = {}) {
    if (!cleDate) return 0;
    const normales = (etat.commandesParJour[cleDate] || []).filter(
        (_, index) => !(exclusion.mode === "modifier-jour" && exclusion.cleDate === cleDate && exclusion.indexCommande === index)
    );
    const annulees = etat.annulationsHabituelles[cleDate] || [];
    const habituelles = etat.commandesHabituelles.filter(c =>
        c.jourSemaine === dateDepuisCle(cleDate).getDay() && !annulees.includes(c.idHabituelle)
        && !(exclusion.mode === "modifier-habituelle" && exclusion.idHabituelle !== undefined && c.idHabituelle === exclusion.idHabituelle)
    );
    return [...normales, ...habituelles].reduce((total, commande) =>
        total + (commande.produits || []).filter(p => correspondAuProduit(p, nom))
            .reduce((somme, p) => somme + Number(p.quantite || 0), 0), 0);
}

// Nombre d'occurrences d'un jour de semaine dans une période inclusive.
function occurrencesJour(debut, fin, jour) {
    const premier = dateDepuisCle(debut);
    const ecart = (jour - premier.getDay() + 7) % 7;
    const longueur = Math.round((Date.parse(fin) - Date.parse(debut)) / 86400000) + 1;
    return longueur <= ecart ? 0 : 1 + Math.floor((longueur - 1 - ecart) / 7);
}

export function quantiteSurPeriode(etat, nom, debut, fin, exclusion = {}) {
    const totalProduit = commande => (commande.produits || []).reduce(
        (total, p) => total + (correspondAuProduit(p, nom) ? Number(p.quantite || 0) : 0), 0
    );
    let total = 0;
    for (const [cle, commandes] of Object.entries(etat.commandesParJour || {})) {
        if (cle < debut || cle > fin) continue;
        commandes.forEach((commande, index) => {
            if (exclusion.mode === "modifier-jour" && exclusion.cleDate === cle && exclusion.indexCommande === index) return;
            total += totalProduit(commande);
        });
    }
    for (const commande of etat.commandesHabituelles || []) {
        if (exclusion.mode === "modifier-habituelle" && exclusion.idHabituelle !== undefined
            && commande.idHabituelle === exclusion.idHabituelle) continue;
        let nombre = occurrencesJour(debut, fin, commande.jourSemaine);
        for (const [cle, annulees] of Object.entries(etat.annulationsHabituelles || {})) {
            if (cle >= debut && cle <= fin && annulees.includes(commande.idHabituelle)
                && dateDepuisCle(cle).getDay() === commande.jourSemaine) nombre--;
        }
        total += nombre * totalProduit(commande);
    }
    return total;
}

export function disponibilite(etat, nom, cleDate, exclusion = {}) {
    const nomBase = nomBaseVariante(nom);
    const regle = reglePourDate(etat, nom, cleDate)
        || (nomBase !== nom ? reglePourDate(etat, nomBase, cleDate) : null);
    const nomRegle = regle?.nom || nom;
    const surPeriode = regle?.type === "date" && regle.portee === "periode";
    const reserve = surPeriode
        ? quantiteSurPeriode(etat, nomRegle, regle.debut, regle.fin, exclusion)
        : quantiteReservee(etat, nomRegle, cleDate, exclusion);
    const plafond = regle?.indisponible ? 0 : (regle?.maximum ?? null);
    return { reserve, restant: plafond === null ? Infinity : Math.max(0, plafond - reserve), indisponible: Boolean(regle?.indisponible), surPeriode, nomRegle };
}

export function verifierCommande(etat, produits, cleDate, exclusion = {}) {
    const totaux = new Map();
    for (const produit of produits) {
        const variante = nomPourDisponibilite(produit);
        const nom = disponibilite(etat, variante, cleDate, exclusion).nomRegle;
        totaux.set(nom, (totaux.get(nom) || 0) + produit.quantite);
    }
    for (const [nom, quantite] of totaux) {
        const { restant } = disponibilite(etat, nom, cleDate, exclusion);
        if (quantite > restant) return ` ${nom} : ${restant} disponible(s) pour cette date.`.trim();
    }
    return null;
}

// Une commande habituelle se répète. Vérifier les dates déjà réservées,
// les exceptions datées et une semaine après la dernière exception.
export function datesPourHabituelle(etat, jour, aujourdHui = obtenirCleDate(new Date())) {
    const dates = new Set();
    function prochainJour(debut) {
        const d = dateDepuisCle(debut);
        d.setDate(d.getDate() + (jour - d.getDay() + 7) % 7);
        return obtenirCleDate(d);
    }
    dates.add(prochainJour(aujourdHui));
    let derniereDate = aujourdHui;
    for (const cle of Object.keys(etat.commandesParJour || {})) {
        if (cle >= aujourdHui && dateDepuisCle(cle).getDay() === jour) dates.add(cle);
    }
    for (const regle of etat.reglesProduits || []) {
        if (regle.type !== "date" || regle.fin < aujourdHui) continue;
        const cle = prochainJour(regle.debut > aujourdHui ? regle.debut : aujourdHui);
        if (cle <= regle.fin) dates.add(cle);
        if (regle.fin >= derniereDate) {
            const lendemain = dateDepuisCle(regle.fin);
            lendemain.setDate(lendemain.getDate() + 1);
            derniereDate = obtenirCleDate(lendemain);
        }
        const apresFin = dateDepuisCle(regle.fin);
        apresFin.setDate(apresFin.getDate() + 1);
        dates.add(prochainJour(obtenirCleDate(apresFin)));
    }
    dates.add(prochainJour(derniereDate));
    return [...dates].sort();
}

export function restantHabituelle(etat, nom, jour, exclusion = {}) {
    return Math.min(...datesPourHabituelle(etat, jour).map(cle =>
        disponibilite(etat, nom, cle, exclusion).restant
    ));
}

export function verifierHabituelle(etat, produits, jour, exclusion = {}, aujourdHui = obtenirCleDate(new Date())) {
    for (const cle of datesPourHabituelle(etat, jour, aujourdHui)) {
        const erreur = verifierCommande(etat, produits, cle, exclusion);
        if (erreur) return `${erreur} (Commande habituelle, ${cle}.)`;
        for (const nom of new Set(produits.map(nomPourDisponibilite))) {
            const regle = reglePourDate(etat, nom, cle);
            if (regle?.type !== "date" || regle.portee !== "periode" || regle.maximum == null) continue;
            const quantite = produits.filter(p => nomPourDisponibilite(p) === nom).reduce((s, p) => s + p.quantite, 0);
            const reserve = quantiteSurPeriode(etat, nom, regle.debut, regle.fin, exclusion);
            if (reserve + quantite * occurrencesJour(regle.debut, regle.fin, jour) > regle.maximum) {
                return `${nom} : la commande habituelle dépasse la limite totale de la période.`;
            }
        }
    }
    return null;
}
