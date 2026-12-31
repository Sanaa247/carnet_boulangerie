import { identifiantCommande } from "./archives.js";
import { lireRepartition } from "./split.js";

export function preparerEtiquettes(data, commandesNormales = [], filtre = null) {
    const etiquettes = [];
    const aVerifier = [];
    for (const commande of data.commandes) {
        const index = commandesNormales.findIndex(c => commande.ordre != null
            ? c.ordre === commande.ordre : c.nom === commande.nom && c.heure === commande.heure);
        const id = commande.archiveId || identifiantCommande(commande, index);
        if (commande.annulee || (filtre != null && id !== filtre)) continue;
        const entree = data.repartitions?.[id];
        const repartition = entree ? lireRepartition(
            { repartitionsParJour: { [data.date]: { [id]: entree } } }, data.date, id, commande.produits
        ) : [commande.produits.map(p => p.quantite)];
        if (!repartition) {
            aVerifier.push(commande.nom);
            continue;
        }
        repartition.forEach((quantites, i) => etiquettes.push({
            cle: JSON.stringify([id, i + 1]),
            nom: commande.nom, payee: Boolean(commande.paye),
            numero: i + 1, total: repartition.length,
            produits: commande.produits.map((p, j) => ({ ...p, quantite: quantites[j] })).filter(p => p.quantite > 0)
        }));
    }
    return { etiquettes, aVerifier };
}
