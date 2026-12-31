import { catalogue } from "./catalogue.js?v=beignet1";
import { nomProduitListe } from "./produits-pain.js?v=beignet1";

function categorieProduit(produit) {
    if (Object.hasOwn(catalogue, produit.categorie)) return produit.categorie;
    const nom = produit.nom.trim();
    // Les anciennes commandes ne contiennent pas la catégorie.
    if (/^(Éclair (vanille|chocolat|moka)|Gosette (abricot|pomme|cerise) (levée|feuilleté))$/.test(nom)) {
        return "Aquarium";
    }
    if (/^Mini éclair (vanille|chocolat|moka)$/.test(nom)) return "Mini gâteaux";
    return Object.keys(catalogue).find(categorie =>
        catalogue[categorie].some(element => element.trim() === nom)
    ) || "Autres produits";
}

export function grouperInventaire(commandes) {
    const groupes = new Map(Object.keys(catalogue).map(categorie => [categorie, new Map()]));
    for (const commande of commandes) {
        for (const produit of commande.produits || []) {
            const categorie = categorieProduit(produit);
            if (!groupes.has(categorie)) groupes.set(categorie, new Map());
            const groupe = groupes.get(categorie);
            const nom = nomProduitListe(produit);
            groupe.set(nom, (groupe.get(nom) || 0) + produit.quantite);
        }
    }
    return [...groupes].filter(([, produits]) => produits.size > 0).map(([categorie, produits]) => ({
        categorie,
        produits: [...produits].sort(([a], [b]) => a.localeCompare(b, "fr"))
    }));
}
