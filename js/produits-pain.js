import { catalogue } from "./catalogue.js";

const pains = new Set([...catalogue["Pains"], ...catalogue["Pains spéciaux"]]);

export function exigeDecoupe(nom) {
    return pains.has(nom);
}

export function nomProduitAffiche(produit) {
    const suffixe = exigeDecoupe(produit.nom)
        ? (produit.decoupe === "coupe" ? " · Coupé" : produit.decoupe === "nc" ? " · NC" : "")
        : "";
    return produit.nom.trim() + suffixe;
}
