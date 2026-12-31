import { catalogue } from "./catalogue.js?v=beignet1";

const categoriesParNom = new Map(
    Object.entries(catalogue).flatMap(([categorie, noms]) =>
        noms.map(nom => [nom.trim(), categorie])
    )
);

// La liste additionne les produits sans tenir compte de la découpe ou de l'emballage.
export function regrouperListeProduits(commandes) {
    const totaux = new Map();
    for (const commande of commandes) {
        for (const produit of commande.produits || []) {
            const nom = produit.nom.trim();
            totaux.set(nom, (totaux.get(nom) || 0) + Number(produit.quantite || 0));
        }
    }

    const categories = new Map(Object.keys(catalogue).map(categorie => [categorie, []]));
    for (const [nom, quantite] of totaux) {
        const categorie = categoriesParNom.get(nom) || "Autres produits";
        if (!categories.has(categorie)) categories.set(categorie, []);
        categories.get(categorie).push({ nom, quantite });
    }

    return [...categories]
        .filter(([, produits]) => produits.length > 0)
        .map(([categorie, produits]) => ({
            categorie,
            produits: produits.sort((a, b) => a.nom.localeCompare(b.nom, "fr"))
        }));
}
