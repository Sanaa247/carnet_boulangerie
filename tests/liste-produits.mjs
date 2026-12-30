import assert from "node:assert/strict";
import { regrouperListeProduits } from "../js/liste-produits.js";

const resultat = regrouperListeProduits([
    { produits: [
        { nom: "Savoyard", quantite: 2, decoupe: "coupe", sachetFraicheur: true },
        { nom: "Éclair vanille", quantite: 3 },
        { nom: "Gosette pomme levée", quantite: 1 },
        { nom: "4P mousse framboise", quantite: 1 }
    ] },
    { produits: [
        { nom: "Savoyard", quantite: 4, decoupe: "nc" },
        { nom: "Éclair chocolat", quantite: 2 }
    ] }
]);
assert.deepEqual(resultat.map(g => g.categorie), ["Pains", "Grands gâteaux", "Aquarium"]);
assert.deepEqual(resultat[0].produits, [{ nom: "Savoyard", quantite: 6 }]);
assert.equal(resultat[2].produits.length, 3);
assert.deepEqual(regrouperListeProduits([]), []);
console.log("Liste des produits : tests réussis.");
