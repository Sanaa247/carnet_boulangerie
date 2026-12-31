import { catalogue } from "./catalogue.js?v=saveurs2";
import { nomAvecOptions } from "./options-produits.js?v=saveurs2";

const pains = new Set([...catalogue["Pains"], ...catalogue["Pains spéciaux"]]);

export function exigeDecoupe(nom) {
    return pains.has(nom);
}

export function nomProduitAffiche(produit) {
    const suffixe = exigeDecoupe(produit.nom)
        ? (produit.decoupe === "coupe" ? " · Coupé" : produit.decoupe === "nc" ? " · NC" : "")
        : "";
    return nomAvecOptions(produit) + suffixe;
}

// La liste de préparation ne demande pas la découpe des pains.
export function nomProduitListe(produit) {
    const sandwich = ["Sandwich", "Mini sandwich"].includes(produit.nom.trim());
    return nomAvecOptions(produit, { afficherSF: !sandwich });
}
