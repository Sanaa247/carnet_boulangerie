import { commandesDuJour, identifiantCommande } from "./archives.js";
import { dateDepuisCle, obtenirCleDate } from "./store.js";

export function ajouterJours(date, nombre) {
    const d = dateDepuisCle(date);
    d.setDate(d.getDate() + nombre);
    return obtenirCleDate(d);
}

// La fenêtre inclut aujourd’hui et le même jour de la semaine suivante.
export function datesSemaine(date) {
    return Array.from({ length: 8 }, (_, i) => ajouterJours(date, i))
        .filter(d => dateDepuisCle(d).getDay() !== 1);
}

function contenuCommande(c) {
    return {
        nom: c.nom || "",
        heure: c.heure || "",
        telephone: c.telephone || "",
        commentaire: c.commentaire || "",
        paye: Boolean(c.paye),
        produits: (c.produits || []).map(p => ({
            nom: p.nom, quantite: p.quantite, gout: p.gout || null,
            parts: p.parts || null, decoupe: p.decoupe || null,
            sf: Boolean(p.sf), ha: Boolean(p.ha),
            misDeCote: Boolean(p.misDeCote), chezSeb: Boolean(p.chezSeb)
        })).sort((a, b) => JSON.stringify([a.nom, a.gout, a.parts, a.decoupe, a.sf, a.ha])
            .localeCompare(JSON.stringify([b.nom, b.gout, b.parts, b.decoupe, b.sf, b.ha]), "fr"))
    };
}

export function instantaneCarnet(etat, date, precedent = {}) {
    const dates = new Set([
        ...datesSemaine(date),
        ...Object.keys(etat.commandesParJour || {}),
        ...Object.keys(etat.archivesParJour || {}),
        ...Object.keys(etat.annulationsHabituelles || {}),
        ...Object.keys(etat.paiementsHabituelles || {}),
        ...Object.keys(precedent || {})
    ]);
    const resultat = {};
    for (const jour of dates) {
        const normales = etat.commandesParJour[jour] || [];
        let commandes = commandesDuJour(etat, jour);
        // Une habituelle archivée conserve son contenu historique.
        if (jour < date && etat.archivesParJour?.[jour]) {
            const archivees = etat.archivesParJour[jour].commandes.filter(c => c.estHabituelle);
            commandes = [...archivees.map(c => ({
                ...c, annulee: (etat.annulationsHabituelles?.[jour] || []).includes(c.idHabituelle)
            })), ...normales];
        }
        resultat[jour] = {};
        for (const c of commandes) {
            if (c.annulee) continue;
            const id = c.archiveId || identifiantCommande(c, normales.indexOf(c));
            resultat[jour][id] = contenuCommande(c);
        }
    }
    return resultat;
}

export function comparerJour(avant = {}, apres = {}) {
    const changements = [];
    for (const id of new Set([...Object.keys(avant), ...Object.keys(apres)])) {
        const ancien = avant[id] || null;
        const nouveau = apres[id] || null;
        if (JSON.stringify(ancien) === JSON.stringify(nouveau)) continue;
        changements.push({ type: !ancien ? "ajoutee" : !nouveau ? "supprimee" : "modifiee", ancien, nouveau, id });
    }
    return changements;
}

export function instantaneHabituelles(etat) {
    const resultat = {};
    for (const c of etat.commandesHabituelles) {
        const jour = resultat[c.jourSemaine] ||= {};
        jour[identifiantCommande({ ...c, estHabituelle: true }, 0)] = contenuCommande(c);
    }
    return resultat;
}

export function preparerBilan(etat, date, dernierInstantane = null, anciennesHabituelles = {}, envoyees = {}) {
    const instantane = instantaneCarnet(etat, date, dernierInstantane || {});
    const semaine = new Set(datesSemaine(date));
    const dates = new Set([...semaine, ...Object.keys(instantane)]);
    const sections = [];
    for (const jour of [...dates].sort()) {
        const actuel = instantane[jour] || {};
        const avant = dernierInstantane && (dernierInstantane[jour] ??
            anciennesHabituelles[dateDepuisCle(jour).getDay()] ?? {});
        const changements = dernierInstantane ? comparerJour(avant, actuel).flatMap(m => {
            if (m.type !== "supprimee") return [m];
            const dejaEnvoyee = envoyees[jour]?.[m.id];
            return dejaEnvoyee ? [{ ...m, ancien: dejaEnvoyee }] : [];
        }) : [];
        if (semaine.has(jour) || changements.length) {
            sections.push({ date: jour, commandes: Object.values(actuel), changements });
        }
    }
    return { sections, instantane, habituelles: instantaneHabituelles(etat) };
}

// Seules les commandes réellement présentes dans un PDF deviennent des références envoyées.
export function actualiserCommandesEnvoyees(precedentes = {}, sections, instantane) {
    const resultat = structuredClone(precedentes);
    for (const section of sections) resultat[section.date] = structuredClone(instantane[section.date] || {});
    return resultat;
}

export function differencesProduits(avant = [], apres = []) {
    const regrouper = produits => {
        const resultat = new Map();
        for (const p of produits) {
            const { quantite, ...options } = p;
            const cle = JSON.stringify(options);
            const entree = resultat.get(cle) || { produit: options, quantite: 0 };
            entree.quantite += quantite;
            resultat.set(cle, entree);
        }
        return resultat;
    };
    const a = regrouper(avant);
    const b = regrouper(apres);
    return [...new Set([...a.keys(), ...b.keys()])].map(cle => ({
        produit: (b.get(cle) || a.get(cle)).produit,
        avant: a.get(cle)?.quantite || 0,
        apres: b.get(cle)?.quantite || 0
    })).filter(p => p.avant !== p.apres);
}
