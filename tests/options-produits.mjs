import assert from "node:assert/strict";
import { optionsProduit, optionsManquantes, nomAvecOptions } from "../js/options-produits.js";
import { nomProduitAffiche, nomProduitListe } from "../js/produits-pain.js";
import { verifierCommande } from "../js/rules.js";

assert.equal(optionsManquantes({ nom: "Éclair" }), "goût");
assert.equal(optionsManquantes({ nom: "Mini éclair", gout: "Moka" }), null);
assert.equal(optionsManquantes({ nom: "Gosette levée", gout: "Cerise" }), null);
assert.equal(optionsManquantes({ nom: "Gosette feuilletée", gout: "Moka" }), "goût");
assert.equal(optionsManquantes({ nom: "Gâteau crème au beurre", gout: "Praliné", parts: 10 }), null);
assert.equal(optionsManquantes({ nom: "Gâteau Sacher", parts: 5 }), "nombre de personnes");
assert.equal(optionsManquantes({ nom: "Gâteau crème fraîche fruits", parts: 10000 }), null);
assert.equal(optionsManquantes({ nom: "Gâteau Saint-Honoré", parts: 10 }), "nombre de personnes");
assert.equal(optionsManquantes({ nom: "Éclair géant", gout: "Moka", parts: 6 }), null);
assert.equal(optionsManquantes({ nom: "Glace", gout: "Fraise", parts: 4 }), "nombre de personnes");
assert.equal(optionsManquantes({ nom: "Glace", gout: "Fraise", parts: 8 }), null);
assert.equal(optionsProduit("Sandwich").sf, true);
assert.equal(optionsProduit("Petit brioché").sf, false);
assert.equal(optionsManquantes({ nom: "Sandwich" }), null);
assert.equal(optionsManquantes({ nom: "Gâteau Sacher", parts: 4, ha: false }), null);
const pain = { nom: "Savoyard", decoupe: "coupe" };
assert.match(nomProduitAffiche(pain), /Coupé/);
assert.equal(nomProduitListe(pain), "Savoyard");
assert.equal(nomProduitListe({ nom: "Sandwich", sf: true }), nomProduitListe({ nom: "Sandwich", sf: false }));
assert.match(nomProduitAffiche({ nom: "Sandwich", sf: true }), /SF/);
assert.doesNotMatch(nomProduitAffiche({ nom: "Sandwich", sf: false }), /SF/);
assert.equal(nomAvecOptions({ nom: "Éclair", gout: "Moka" }), "Éclair · moka");
assert.equal(optionsProduit("Éclair").ha, false);
assert.equal(optionsProduit("Mini éclair").ha, false);
assert.equal(optionsProduit("Gâteau Sacher").ha, false);
assert.doesNotMatch(nomProduitListe({ nom: "Gâteau Sacher", parts: 4, ha: true }), /HA/);
assert.match(nomProduitListe({ nom: "Éclair géant", gout: "Moka", parts: 4, ha: true }), /HA/);
const etat = {
    reglesProduits: [{ nom: "Éclair moka", type: "hebdomadaire", jours: [2], maximum: 3 }],
    commandesParJour: { "2026-12-29": [{ produits: [{ nom: "Éclair moka", quantite: 2 }] }] },
    commandesHabituelles: [], annulationsHabituelles: {}
};
assert.ok(verifierCommande(etat, [{ nom: "Éclair", gout: "Moka", quantite: 2 }], "2026-12-29"));
assert.equal(verifierCommande(etat, [{ nom: "Éclair", gout: "Moka", quantite: 1 }], "2026-12-29"), null);
assert.equal(nomProduitListe({ nom: "Éclair moka" }), nomProduitListe({ nom: "Éclair", gout: "Moka" }));
console.log("Options : tests réussis.");
