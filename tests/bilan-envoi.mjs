import assert from "node:assert/strict";
import { datesSemaine, preparerBilan, actualiserCommandesEnvoyees } from "../js/bilan-envoi.js";
import { creerPdf, lignesBilan } from "../js/pdf-bilan.js";
import { creerCourrier } from "../js/courrier-bilan.js";

const date = "2026-12-31"; // jeudi
assert.deepEqual(datesSemaine(date), [
    "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
    "2027-01-05", "2027-01-06", "2027-01-07"
]);
const commande = (nom, ordre, quantite = 4) => ({
    nom, ordre, produits: [{ nom: "Croissant", quantite }]
});
const etat = {
    commandesParJour: {
        "2027-01-01": [commande("Dupont", 1), commande("Martin", 2)],
        "2027-02-01": [commande("Jamais envoyé", 3)]
    },
    commandesHabituelles: [], annulationsHabituelles: {}, paiementsHabituelles: {},
    archivesParJour: {}
};
const premier = preparerBilan(etat, date);
const envoyees = actualiserCommandesEnvoyees({}, premier.sections, premier.instantane);
assert.equal(envoyees["2027-02-01"], undefined);
etat.commandesParJour["2027-01-01"][0].produits[0].quantite = 6;
etat.commandesParJour["2027-01-01"].pop();
etat.commandesParJour["2027-01-01"].push(commande("Nouvelle", 4));
etat.commandesParJour["2027-02-01"] = [];
const suivant = preparerBilan(etat, date, premier.instantane, premier.habituelles, envoyees);
const changements = suivant.sections.find(s => s.date === "2027-01-01").changements;
assert.deepEqual(changements.map(c => c.type).sort(), ["ajoutee", "modifiee", "supprimee"]);
assert.equal(changements.find(c => c.type === "supprimee").ancien.nom, "Martin");
assert.equal(suivant.sections.some(s => s.date === "2027-02-01"), false);
const lignes = lignesBilan(suivant.sections);
assert.ok(lignes.some(l => l.includes("4 -> 6")));
assert.ok(lignes.some(l => l.includes("Martin supprimée")));
const pdf = creerPdf(lignes);
assert.equal(Buffer.from(pdf.subarray(0, 8)).toString(), "%PDF-1.4");
const courrier = creerCourrier({ destinataire: "a@example.com", expediteur: "b@example.com", date, sections: suivant.sections, etat });
assert.ok(courrier.includes("application/pdf"));
assert.ok(courrier.includes("application/json"));
console.log("Bilan, PDF et pièces jointes : tests réussis.");
const morceaux = courrier.split("--carnet_2026_12_31");
const pieceJson = morceaux.find(m => m.includes("Content-Type: application/json"));
assert.ok(pieceJson);
const jsonDecode = Buffer.from(pieceJson.split("\r\n\r\n")[1].trim(), "base64").toString("utf8");
assert.deepEqual(JSON.parse(jsonDecode), etat);
const piecePdf = morceaux.find(m => m.includes("Content-Type: application/pdf"));
assert.equal(Buffer.from(piecePdf.split("\r\n\r\n")[1].trim(), "base64").subarray(0, 8).toString(), "%PDF-1.4");
