import http from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { archiverJour } from "./js/archives.js";
import { obtenirCleDate } from "./js/store.js";
import { preparerBilan, actualiserCommandesEnvoyees } from "./js/bilan-envoi.js";
import { creerCourrier } from "./js/courrier-bilan.js";
import { creerPdf, lignesBilan } from "./js/pdf-bilan.js";

const racine = path.dirname(fileURLToPath(import.meta.url));
const dossier = process.env.CARNET_DONNEES || path.join(racine, "donnees-locales");
const fichier = path.join(dossier, "etat.json");
const suivi = path.join(dossier, "envois.json");
const port = Number(process.env.PORT || 8080);
const destinataire = process.env.CARNET_EMAIL || "";
const expediteur = process.env.CARNET_EXPEDITEUR || "";
const heure = process.env.CARNET_HEURE || "19:00";
const sendmail = process.env.CARNET_SENDMAIL || "/usr/sbin/sendmail";
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(heure)) throw new Error("CARNET_HEURE doit être au format HH:MM.");
await mkdir(dossier, { recursive: true });
async function lireJSON(nom) {
    try { return JSON.parse(await readFile(nom, "utf8")); }
    catch (e) { if (e.code === "ENOENT") return null; throw e; }
}
let etat = await lireJSON(fichier);
let dernierEnvoi = await lireJSON(suivi);
let ecriture = Promise.resolve();
function enregistrer(nom, valeur) {
    ecriture = ecriture.catch(() => {}).then(() => writeFile(nom, JSON.stringify(valeur, null, 2)));
    return ecriture;
}
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
http.createServer(async (req, res) => {
    try {
        const url = new URL(req.url, "http://localhost");
        if (req.method === "GET" && url.pathname === "/bilan-reference") {
            res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" })
                .end(JSON.stringify(dernierEnvoi || null));
            return;
        }
        if (req.method === "GET" && ["/bilan.pdf", "/sauvegarde.json"].includes(url.pathname)) {
            if (!etat) { res.writeHead(404).end("Aucune donnée synchronisée."); return; }
            const date = obtenirCleDate(new Date());
            const copie = structuredClone(etat);
            archiverJour(copie, date);
            if (url.pathname === "/sauvegarde.json") {
                res.writeHead(200, { "Content-Type": "application/json; charset=utf-8",
                    "Content-Disposition": `attachment; filename="sauvegarde-${date}.json"` }).end(JSON.stringify(copie, null, 2));
            } else {
                const bilan = preparerBilan(copie, date, dernierEnvoi?.instantane || null,
                    dernierEnvoi?.habituelles || {}, dernierEnvoi?.envoyees || {});
                res.writeHead(200, { "Content-Type": "application/pdf", "Cache-Control": "no-store" })
                    .end(creerPdf(lignesBilan(bilan.sections)));
            }
            return;
        }
        if (req.method === "GET" && url.pathname === "/etat") {
            res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(etat));
            return;
        }
        if (req.method === "POST" && url.pathname === "/etat") {
            let brut = "";
            for await (const morceau of req) {
                brut += morceau;
                if (brut.length > 10_000_000) { res.writeHead(413).end(); return; }
            }
            const prochain = JSON.parse(brut);
            if (!prochain.commandesParJour || !Array.isArray(prochain.commandesHabituelles)) {
                res.writeHead(400).end(); return;
            }
            prochain.archivesParJour = { ...(etat?.archivesParJour || {}), ...(prochain.archivesParJour || {}) };
            await enregistrer(fichier, prochain);
            etat = prochain;
            res.writeHead(200).end("OK");
            return;
        }
        if (req.method !== "GET") { res.writeHead(405).end(); return; }
        const nom = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
        const cible = path.resolve(racine, "." + nom);
        const relatif = path.relative(racine, cible);
        if (!/^(?:[^/]+\.html|(?:js|css|assets)\/[\w./-]+)$/.test(relatif) || relatif.startsWith("..")) {
            res.writeHead(404).end(); return;
        }
        const extension = path.extname(cible);
        if (!types[extension]) { res.writeHead(404).end(); return; }
        let contenu = await readFile(cible);
        if (extension === ".html") contenu = contenu.toString().replace("</head>", '<meta name="carnet-serveur" content="actif"></head>');
        res.writeHead(200, { "Content-Type": types[extension] }).end(contenu);
    } catch (e) {
        res.writeHead(e.code === "ENOENT" ? 404 : 400).end("Requête indisponible");
    }
}).listen(port, "127.0.0.1", () => console.log(`Carnet disponible sur http://localhost:${port}`));

let enCours = false;
async function envoyerJour() {
    const maintenant = new Date();
    const date = obtenirCleDate(maintenant);
    const horaire = String(maintenant.getHours()).padStart(2, "0") + ":" + String(maintenant.getMinutes()).padStart(2, "0");
    if (!etat || enCours || horaire < heure) return;
    if (!etat.archivesParJour?.[date]) {
        archiverJour(etat, date);
        try { await enregistrer(fichier, etat); }
        catch (e) { console.error("Archivage quotidien impossible.", e.message); return; }
    }
    if (!destinataire || !expediteur || dernierEnvoi?.date === date) return;
    enCours = true;
    try {
        // Figer la version envoyée. Les changements survenus pendant l’envoi
        // seront comparés à cette version lors du prochain courrier.
        const copie = structuredClone(etat);
        archiverJour(copie, date);
        const bilan = preparerBilan(copie, date, dernierEnvoi?.instantane || null, dernierEnvoi?.habituelles || {}, dernierEnvoi?.envoyees || {});
        const message = creerCourrier({ destinataire, expediteur, date, sections: bilan.sections, etat: copie });
        await new Promise((resolve, reject) => {
            const processus = spawn(sendmail, ["-t", "-i"]);
            processus.on("error", reject);
            processus.stdin.on("error", reject);
            processus.on("close", code => code === 0 ? resolve() : reject(new Error("Échec du service courrier.")));
            processus.stdin.end(message);
        });
        dernierEnvoi = {
            date, instantane: bilan.instantane, habituelles: bilan.habituelles,
            envoyees: actualiserCommandesEnvoyees(dernierEnvoi?.envoyees, bilan.sections, bilan.instantane)
        };
        await enregistrer(suivi, dernierEnvoi);
        console.log("Courrier quotidien transmis au service courrier.");
    } catch (e) {
        console.error("Envoi quotidien impossible.", e.message);
    } finally { enCours = false; }
}
if (!destinataire || !expediteur) console.log("Envoi quotidien désactivé. Configurez CARNET_EMAIL et CARNET_EXPEDITEUR.");
setInterval(envoyerJour, 60_000);
envoyerJour();
