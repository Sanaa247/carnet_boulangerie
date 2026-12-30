// Les anciennes règles de disponibilité utilisent ces noms du catalogue.
const variantes = new Map([
    ["Éclair", { Vanille: "Éclair vanille", Chocolat: "Éclair chocolat", Moka: "Éclair moka" }],
    ["Mini éclair", { Vanille: "Mini éclair vanille", Chocolat: "Mini éclair chocolat", Moka: "Mini éclair moka" }],
    ["Gosette levée", { Abricot: "Gosette abricot levée", Pomme: "Gosette pomme levée", Cerise: "Gosette cerise levée" }],
    ["Gosette feuilletée", { Abricot: "Gosette abricot feuilleté", Pomme: "Gosette pomme feuilleté", Cerise: "Gosette cerise feuilleté" }]
]);

export function nomPourDisponibilite(produit) {
    return variantes.get(produit.nom.trim())?.[produit.gout] || produit.nom;
}

export function libelleAncienneVariante(nom) {
    for (const [base, gouts] of variantes) {
        for (const [gout, ancien] of Object.entries(gouts)) {
            if (nom.trim() === ancien) return [base, gout.toLocaleLowerCase("fr")];
        }
    }
    return null;
}
