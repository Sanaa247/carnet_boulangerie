import { repartitionValide, signatureProduits } from "./archives.js";

export function lireRepartition(etat, date, id, produits) {
    const entree = etat.repartitionsParJour?.[date]?.[id];
    return entree?.signature === signatureProduits(produits)
        && repartitionValide(produits, entree.emballages) ? entree.emballages : null;
}

export function enregistrerRepartition(etat, date, id, produits, emballages) {
    if (!repartitionValide(produits, emballages)) throw new Error("Répartition invalide.");
    const jour = ((etat.repartitionsParJour ||= {})[date] ||= {});
    jour[id] = { signature: signatureProduits(produits), emballages };
}
