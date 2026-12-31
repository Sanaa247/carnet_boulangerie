import assert from "node:assert/strict";
import { archiverJour, commandesDuJour, identifiantCommande, repartitionValide } from "../js/archives.js";
import { enregistrerRepartition, lireRepartition } from "../js/split.js";

const produits = [{ nom: "Pain", quantite: 3 }, { nom: "Croissant", quantite: 2 }];
const etat = {
    commandesParJour: { "2027-01-05": [{ nom: "Client", ordre: 7, produits }] },
    commandesHabituelles: [{ nom: "Habituel", estHabituelle: true, idHabituelle: 2, jourSemaine: 2, produits }],
    annulationsHabituelles: { "2027-01-05": [2] },
    paiementsHabituelles: {}
};
const date = "2027-01-05";
assert.equal(commandesDuJour(etat, date)[0].annulee, true);
const id = identifiantCommande(etat.commandesParJour[date][0], 0);
assert.equal(repartitionValide(produits, [[1, 2], [2, 0]]), true);
assert.equal(repartitionValide(produits, [[1, 2], [1, 0]]), false);
assert.equal(repartitionValide(produits, [[3, 2], [0, 0]]), false);
enregistrerRepartition(etat, date, id, produits, [[1, 2], [2, 0]]);
assert.deepEqual(lireRepartition(etat, date, id, produits), [[1, 2], [2, 0]]);
assert.equal(lireRepartition(etat, date, id, [{ nom: "Pain", quantite: 4 }]), null);
const archive = archiverJour(etat, date);
etat.commandesHabituelles[0].nom = "Modifié";
assert.equal(archive.commandes[0].nom, "Habituel");
assert.equal(archive.commandes[1].archiveId, id);
console.log("Archives et répartitions : tests réussis.");
