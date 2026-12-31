import assert from "node:assert/strict";
import { catalogue } from "../js/catalogue.js";
import { optionsProduit, optionsManquantes } from "../js/options-produits.js";
import { nomProduitAffiche, nomProduitListe } from "../js/produits-pain.js";
import { grouperInventaire } from "../js/inventaire-groupes.js";
import { nomPourDisponibilite } from "../js/noms-variantes.js";

assert.ok(catalogue.Aquarium.includes("Beignet"));
assert.deepEqual(optionsProduit("Beignet").gouts, ["Crème", "Pomme", "Chocolat"]);
assert.equal(optionsManquantes({ nom: "Beignet" }), "goût");
assert.equal(optionsManquantes({ nom: "Beignet", gout: "Moka" }), "goût");
for (const gout of optionsProduit("Beignet").gouts) {
    const produit = { nom: "Beignet", gout, quantite: 2 };
    assert.equal(optionsManquantes(produit), null);
    assert.equal(nomProduitAffiche(produit), nomProduitListe(produit));
    assert.equal(nomPourDisponibilite(produit), "Beignet " + gout.toLocaleLowerCase("fr"));
}
const groupes = grouperInventaire([{ produits: [
    { nom: "Beignet", gout: "Crème", quantite: 2 },
    { nom: "Beignet", gout: "Pomme", quantite: 1 },
    { nom: "Beignet", gout: "Chocolat", quantite: 3 },
    { nom: "Beignet", gout: "Crème", quantite: 1 }
] }]);
assert.equal(groupes[0].categorie, "Aquarium");
assert.deepEqual(new Map(groupes[0].produits), new Map([
    ["Beignet · chocolat", 3], ["Beignet · crème", 3], ["Beignet · pomme", 1]
]));
console.log("Beignets : tests réussis.");
