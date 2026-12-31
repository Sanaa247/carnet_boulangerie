import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { obtenirCleDate } from "../js/store.js";

const dossier = await mkdtemp(path.join(tmpdir(), "carnet-test-"));
const port = 18764;
const serveur = spawn(process.execPath, ["serveur.mjs"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port), CARNET_DONNEES: dossier, CARNET_EMAIL: "", CARNET_EXPEDITEUR: "" },
    stdio: ["ignore", "pipe", "pipe"]
});
try {
    await new Promise((resolve, reject) => {
        serveur.stdout.on("data", b => { if (b.toString().includes("Carnet disponible")) resolve(); });
        serveur.stderr.on("data", b => reject(new Error(b.toString())));
        serveur.on("exit", code => reject(new Error("Serveur arrêté " + code)));
    });
    const base = `http://127.0.0.1:${port}`;
    const jour = obtenirCleDate(new Date());
    const etat = {
        commandesParJour: { [jour]: [{ nom: "Test", ordre: 1, produits: [{ nom: "Croissant", quantite: 2 }] }] },
        commandesHabituelles: [], annulationsHabituelles: {}, paiementsHabituelles: {}
    };
    const envoyer = () => fetch(base + "/etat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(etat) });
    assert.equal((await envoyer()).status, 200);
    assert.equal((await (await fetch(base + "/etat")).json()).commandesParJour[jour][0].produits[0].quantite, 2);
    etat.commandesParJour[jour][0].produits[0].quantite = 6;
    assert.equal((await envoyer()).status, 200);
    assert.equal((await (await fetch(base + "/etat")).json()).commandesParJour[jour][0].produits[0].quantite, 6);
    assert.equal((await fetch(base + "/bilan-reference")).status, 200);
    const pdf = new Uint8Array(await (await fetch(base + "/bilan.pdf")).arrayBuffer());
    assert.equal(new TextDecoder().decode(pdf.slice(0, 8)), "%PDF-1.4");
    if (new Date().getDay() !== 1) {
        const textePdf = new TextDecoder().decode(pdf);
        assert.ok(textePdf.includes(Buffer.from("  6 x Croissant").toString("hex")));
    }
    console.log("Synchronisation et aperçu serveur : tests réussis.");
} finally {
    serveur.kill();
    await new Promise(resolve => serveur.once("close", resolve));
    await rm(dossier, { recursive: true, force: true });
}
