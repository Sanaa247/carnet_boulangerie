import { catalogue } from "./catalogue.js?v=beignet1";
import { libelleAncienneVariante } from "./noms-variantes.js?v=beignet1";

const saveursEclair = ["Vanille", "Chocolat", "Moka"];
const fruits = ["Abricot", "Pomme", "Cerise"];
const anniversaires = new Set(catalogue["Gâteaux d’anniversaire"]);
const sachets = new Set(["Sandwich", "Mini sandwich", "Brioche nature", "Brioche raisin", "Brioche choco"]);
const saveurs = new Map([
    ["Éclair", saveursEclair], ["Mini éclair", saveursEclair],
    ["Beignet", ["Crème", "Pomme", "Chocolat"]],
    ["Éclair géant", saveursEclair],
    ["Massepain alcool", ["Kirsch", "Cointreau", "Grand Marnier"]],
    ["Crumble", ["Pommes Tatin", "Poires", "Myrtille"]],
    ["Gosette levée", fruits], ["Gosette feuilletée", fruits],
    ["Gâteau crème au beurre", ["Praliné", "Chocolat", "Moka", "Vanille"]],
    ["Glace", ["Vanille", "Chocolat", "Fraise", "Spéculoos", "Framboise", "Moka"]]
]);

export function optionsProduit(nom) {
    const propre = nom.trim();
    return {
        gouts: saveurs.get(propre) || [],
        parts: anniversaires.has(propre)
            ? (propre === "Éclair géant" ? [4, 6, 8] : propre === "Glace" ? { minimum: 6 } :
                propre === "Gâteau Saint-Honoré" ? [4, 6, 8] : { minimum: 4 })
            : null,
        sf: sachets.has(propre),
        ha: propre === "Éclair géant"
    };
}

export function optionsManquantes(produit) {
    const options = optionsProduit(produit.nom);
    if (options.gouts.length && !options.gouts.includes(produit.gout)) return "goût";
    if (options.parts) {
        const n = produit.parts;
        if (!Number.isSafeInteger(n) || (Array.isArray(options.parts)
            ? !options.parts.includes(n) : n < options.parts.minimum || n % 2 !== 0)) return "nombre de personnes";
    }
    return null;
}

export function nomAvecOptions(produit, { afficherSF = true } = {}) {
    const options = optionsProduit(produit.nom);
    const ancienne = libelleAncienneVariante(produit.nom);
    const elements = ancienne ? [...ancienne] : [produit.nom.trim()];
    if (produit.gout) elements.push(produit.gout.toLocaleLowerCase("fr"));
    if (produit.parts) elements.push(`${produit.parts} personnes`);
    if (afficherSF && options.sf && produit.sf) elements.push("SF");
    if (options.ha && produit.ha) elements.push("HA");
    return elements.join(" · ");
}
