// Les anciennes règles de disponibilité utilisent ces noms du catalogue.
const variantes = new Map([
    ["Massepain alcool", { Kirsch: "Massepain alcool kirsch", Cointreau: "Massepain alcool cointreau", "Grand Marnier": "Massepain alcool Grand Marnier" }],
    ["Crumble", { "Pommes Tatin": "Crumble pommes Tatin", Poires: "Crumble poires", Myrtille: "Crumble myrtille" }],
    ["Beignet", { Crème: "Beignet crème", Pomme: "Beignet pomme", Chocolat: "Beignet chocolat" }],
    ["Éclair", { Vanille: "Éclair vanille", Chocolat: "Éclair chocolat", Moka: "Éclair moka" }],
    ["Mini éclair", { Vanille: "Mini éclair vanille", Chocolat: "Mini éclair chocolat", Moka: "Mini éclair moka" }],
    ["Gosette levée", { Abricot: "Gosette abricot levée", Pomme: "Gosette pomme levée", Cerise: "Gosette cerise levée" }],
    ["Gosette feuilletée", { Abricot: "Gosette abricot feuilleté", Pomme: "Gosette pomme feuilleté", Cerise: "Gosette cerise feuilleté" }]
]);

export function nomsPourGestion(nom) {
    const choix = variantes.get(nom.trim());
    return choix ? Object.values(choix) : [nom];
}

export function nomBaseVariante(nom) {
    for (const [base, choix] of variantes) {
        if (Object.values(choix).includes(nom)) return base;
    }
    return nom;
}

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
