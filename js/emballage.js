// Un marquage concerne une ligne entière et une occurrence à une date donnée.
export function cleEmballage(commande, indexCommande, produit, indexProduit) {
    const commandeId = commande.estHabituelle
        ? ["habituelle", commande.idHabituelle]
        : ["jour", commande.ordre ?? indexCommande];
    return JSON.stringify([
        commandeId, indexProduit, produit.nom, produit.quantite,
        produit.gout ?? null, produit.parts ?? null, produit.decoupe ?? null,
        Boolean(produit.sf), Boolean(produit.ha)
    ]);
}

export function estEmballe(etat, date, cle) {
    return etat.emballagesParJour?.[date]?.[cle] === true;
}

export function definirEmballage(etat, date, cle, emballe) {
    etat.emballagesParJour ||= {};
    const jour = etat.emballagesParJour[date] ||= {};
    if (emballe) jour[cle] = true;
    else delete jour[cle];
    if (!Object.keys(jour).length) delete etat.emballagesParJour[date];
}
