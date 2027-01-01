import assert from "node:assert/strict";
import { creerPdfEtiquettes } from "../js/pdf-bilan.js";

const etiquette = { nom: "Client", numero: 1, total: 2, payee: true,
    produits: [{ nom: "Croissant", quantite: 3 }] };
const pdf = new TextDecoder().decode(creerPdfEtiquettes([etiquette, { ...etiquette, numero: 2 }], 100, 60));
assert.ok(pdf.startsWith("%PDF-1.4"));
assert.ok(pdf.includes("/Count 2"));
assert.ok(pdf.includes("/MediaBox [0 0 283 170]"));
assert.ok(pdf.includes(Buffer.from("Client").toString("hex")));
assert.throws(() => creerPdfEtiquettes([], 100, 60));
assert.throws(() => creerPdfEtiquettes([etiquette], 0, 60));
console.log("PDF des étiquettes : tests réussis.");
