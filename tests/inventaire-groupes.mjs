import assert from "node:assert/strict";
import { grouperInventaire } from "../js/inventaire-groupes.js";

const groupes = grouperInventaire([
    { produits: [
        { nom: "Sandwich", quantite: 2, sf: true },
        { nom: "Savoyard", quantite: 3, decoupe: "coupe" },
        { nom: "Éclair", gout: "Moka", quantite: 2, categorie: "Aquarium" }
    ] },
    { produits: [
        { nom: "Sandwich", quantite: 4, sf: false },
        { nom: "Savoyard", quantite: 1, decoupe: "nc" },
        { nom: "Éclair moka", quantite: 1 },
        { nom: "Mini éclair vanille", quantite: 3 },
        { nom: "Ancien produit", quantite: 1 }
    ] }
]);
const produits = categorie => groupes.find(g => g.categorie === categorie).produits;
assert.deepEqual(produits("Autres pains"), [["Sandwich", 6]]);
assert.deepEqual(produits("Pains"), [["Savoyard", 4]]);
assert.deepEqual(produits("Aquarium"), [["Éclair · moka", 3]]);
assert.deepEqual(produits("Mini gâteaux"), [["Mini éclair · vanille", 3]]);
assert.deepEqual(produits("Autres produits"), [["Ancien produit", 1]]);
assert.deepEqual(grouperInventaire([]), []);
console.log("Inventaire par catégorie : tests réussis.");
