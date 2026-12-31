import assert from "node:assert/strict";
import { preparerEtiquettes } from "../js/etiquettes.js";
import { enregistrerRepartition } from "../js/split.js";
import { identifiantCommande } from "../js/archives.js";

const date = "2027-01-02";
const commandes = [
    { nom: "Dupont", ordre: 1, paye: true, produits: [{ nom: "Croissant", quantite: 5 }, { nom: "Baguette", quantite: 2 }] },
    { nom: "Martin", ordre: 2, produits: [{ nom: "Pain", quantite: 1 }] },
    { nom: "Annulée", ordre: 3, annulee: true, produits: [{ nom: "Pain", quantite: 1 }] }
];
const etat = {};
enregistrerRepartition(etat, date, identifiantCommande(commandes[0], 0), commandes[0].produits, [[2, 0], [1, 1], [2, 1]]);
const data = { date, commandes, repartitions: etat.repartitionsParJour[date] };
const resultat = preparerEtiquettes(data, commandes);
assert.equal(resultat.etiquettes.length, 4);
assert.deepEqual(resultat.etiquettes.slice(0, 3).map(e => [e.numero, e.total, e.payee]), [[1, 3, true], [2, 3, true], [3, 3, true]]);
assert.equal(resultat.etiquettes[0].produits.length, 1);
assert.equal(resultat.etiquettes[3].nom, "Martin");
commandes[0].produits[0].quantite = 6;
assert.deepEqual(preparerEtiquettes(data, commandes).aVerifier, ["Dupont"]);
console.log("Étiquettes réparties : tests réussis.");
