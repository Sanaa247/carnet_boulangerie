import assert from "node:assert/strict";
import { disponibilite, verifierCommande, verifierHabituelle } from "../js/rules.js";

const etat = {
    reglesProduits: [
        { nom: "Croissant", type: "hebdomadaire", jours: [2], maximum: 50 }
    ],
    commandesParJour: {
        "2026-12-29": [{ produits: [{ nom: "Croissant", quantite: 35 }] }]
    },
    commandesHabituelles: [
        { idHabituelle: 1, jourSemaine: 2, produits: [{ nom: "Croissant", quantite: 10 }] }
    ],
    annulationsHabituelles: {}
};
const produit = quantite => [{ nom: "Croissant", quantite }];
assert.equal(disponibilite(etat, "Croissant", "2026-12-29").restant, 5);
assert.ok(verifierCommande(etat, produit(6), "2026-12-29"));
assert.equal(verifierCommande(etat, produit(5), "2026-12-29"), null);
assert.equal(disponibilite(etat, "Croissant", "2026-12-29", {
    mode: "modifier-jour", cleDate: "2026-12-29", indexCommande: 0
}).restant, 40);
assert.ok(verifierHabituelle(etat, produit(16), 2, {
    mode: "modifier-habituelle", idHabituelle: 1
}, "2026-12-29"));
assert.equal(verifierHabituelle(etat, produit(15), 2, {
    mode: "modifier-habituelle", idHabituelle: 1
}, "2026-12-29"), null);
etat.reglesProduits.push({
    nom: "Croissant", type: "date", debut: "2026-12-29", fin: "2026-12-29", maximum: 40
});
assert.ok(verifierCommande(etat, produit(1), "2026-12-29"));
console.log("Disponibilités : tests réussis.");

const periode = {
    reglesProduits: [{
        nom: "Croissant", type: "date", debut: "2027-01-02", fin: "2027-01-03",
        portee: "periode", maximum: 12
    }],
    commandesParJour: {
        "2027-01-02": [{ produits: produit(7) }],
        "2027-01-03": [{ produits: produit(3) }]
    },
    commandesHabituelles: [],
    annulationsHabituelles: {}
};
assert.equal(disponibilite(periode, "Croissant", "2027-01-03").restant, 2);
assert.ok(verifierCommande(periode, produit(3), "2027-01-03"));
assert.equal(verifierCommande(periode, produit(2), "2027-01-03"), null);
assert.equal(disponibilite(periode, "Croissant", "2027-01-02", {
    mode: "modifier-jour", cleDate: "2027-01-02", indexCommande: 0
}).restant, 9);
periode.commandesHabituelles.push({
    idHabituelle: 1, jourSemaine: 0, produits: produit(1)
});
assert.equal(disponibilite(periode, "Croissant", "2027-01-02").restant, 1);
periode.annulationsHabituelles["2027-01-03"] = [1];
assert.equal(disponibilite(periode, "Croissant", "2027-01-02").restant, 2);
console.log("Plafonds sur période : tests réussis.");

import { retirerRestrictionsExpirees } from "../js/store.js";
const restrictions = [
    { type: "date", debut: "2027-01-02", fin: "2027-01-03" },
    { type: "date", debut: "2027-01-05", fin: "2027-01-05" },
    { type: "hebdomadaire", jours: [6, 0] }
];
assert.equal(retirerRestrictionsExpirees(restrictions, "2027-01-03").length, 3);
assert.deepEqual(retirerRestrictionsExpirees(restrictions, "2027-01-04"), restrictions.slice(1));
assert.deepEqual(retirerRestrictionsExpirees(restrictions, "2027-01-06"), [restrictions[2]]);
console.log("Expiration des restrictions : tests réussis.");
