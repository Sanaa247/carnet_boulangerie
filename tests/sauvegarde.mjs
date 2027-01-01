import assert from "node:assert/strict";
import { verifierSauvegarde, resumeSauvegarde, fichierSauvegarde } from "../js/sauvegarde.js";

const etat = {
    commandesParJour: { "2027-01-05": [{ nom: "Client", produits: [{ nom: "Pain", quantite: 2 }], paye: true }] },
    commandesHabituelles: [],
    archivesParJour: { "2027-01-04": { date: "2027-01-04", commandes: [] } },
    repartitionsParJour: {}
};
assert.equal(verifierSauvegarde(etat), etat);
assert.deepEqual(resumeSauvegarde(etat), { jours: 1, commandes: 1, habituelles: 0, archives: 1 });
assert.deepEqual(JSON.parse(await fichierSauvegarde(etat).text()), etat);
assert.throws(() => verifierSauvegarde({ date: "2027-01-05", commandes: [] }));
assert.throws(() => verifierSauvegarde({ commandesParJour: { "2027-01-05": [null] }, commandesHabituelles: [] }));
assert.throws(() => verifierSauvegarde({ commandesParJour: { "2027-01-05": [{ nom: "Client", produits: [{ nom: "Pain", quantite: -1 }] }] }, commandesHabituelles: [] }));
console.log("Sauvegardes : tests réussis.");
