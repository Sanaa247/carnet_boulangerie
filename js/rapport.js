import { synchroniserEtat } from "./synchronisation.js";
import { preparerBilan } from "./bilan-envoi.js";
import { creerPdf, lignesBilan } from "./pdf-bilan.js";
import { chargerEtat, sauvegarderEtat, obtenirCleDate, relireEtatLocal } from "./store.js";
import { archiverJour, commandesDuJour } from "./archives.js";
import { preparerEtiquettes } from "./etiquettes.js";
import { nomProduitAffiche } from "./produits-pain.js";
import { imprimerDocument } from "./export-pdf.js";
import { telechargerArchive } from "./export-json.js";

const params = new URLSearchParams(location.search);
const dateEl = document.getElementById("date-rapport");
const source = document.getElementById("source");
const documentEl = document.getElementById("document");
const message = document.getElementById("message");
const modeEtiquettes = params.get("mode") === "etiquettes";
const selectionEtiquettes = new Map();
const imprimerBtn = document.getElementById("imprimer");

function actualiserSelection() {
    const articles = [...documentEl.querySelectorAll(".etiquette")];
    let nombre = 0;
    for (const article of articles) {
        const choisie = selectionEtiquettes.get(article.dataset.cle) === true;
        article.classList.toggle("etiquette-exclue", !choisie);
        article.classList.remove("premiere-etiquette-imprimee");
        const caseChoix = article.querySelector('input[type="checkbox"]');
        if (caseChoix) caseChoix.checked = choisie;
        if (choisie) {
            if (nombre === 0) article.classList.add("premiere-etiquette-imprimee");
            nombre++;
        }
    }
    document.getElementById("nombre-selection").textContent = `${nombre} / ${articles.length} étiquettes sélectionnées`;
    imprimerBtn.disabled = nombre === 0;
    document.body.classList.toggle("sans-etiquette-selectionnee", nombre === 0);
}

function choisirToutes(valeur) {
    documentEl.querySelectorAll(".etiquette").forEach(article => selectionEtiquettes.set(article.dataset.cle, valeur));
    actualiserSelection();
}

dateEl.value = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "")
    ? params.get("date") : obtenirCleDate(new Date());
source.value = params.get("source") === "archive" ? "archive" : "live";

function element(type, texte, parent) {
    const el = document.createElement(type);
    el.textContent = texte;
    parent.append(el);
    return el;
}

function donnees() {
    const etat = chargerEtat();
    const date = dateEl.value;
    if (!date) return null;
    if (source.value === "archive") return etat.archivesParJour[date] || null;
    return {
        date,
        commandes: commandesDuJour(etat, date),
        repartitions: etat.repartitionsParJour[date] || {}
    };
}

function rendre() {
    documentEl.replaceChildren();
    const data = donnees();
    if (!data) {
        element("p", "Aucune archive enregistrée pour cette date.", documentEl);
        if (modeEtiquettes) actualiserSelection();
        return;
    }
    if (modeEtiquettes) {
        const normales = source.value === "live" ? chargerEtat().commandesParJour[data.date] || [] : [];
        const { etiquettes, aVerifier } = preparerEtiquettes(data, normales, params.get("commande"));
        for (const p of aVerifier) element("p", `Répartition à vérifier pour ${p} : la commande a changé depuis sa création.`, documentEl).className = "avertissement-etiquettes";
        if (!etiquettes.length && !aVerifier.length) element("p", "Aucune étiquette pour cette date.", documentEl);
        for (const e of etiquettes) {
            const etiquette = element("article", "", documentEl);
            etiquette.className = "etiquette";
            etiquette.dataset.cle = e.cle;
            if (!selectionEtiquettes.has(e.cle)) selectionEtiquettes.set(e.cle, false);
            const choix = document.createElement("label");
            choix.className = "selection-etiquette";
            const caseChoix = document.createElement("input");
            caseChoix.type = "checkbox";
            caseChoix.setAttribute("aria-label", `Imprimer ${e.nom}, étiquette ${e.numero} sur ${e.total}`);
            caseChoix.addEventListener("change", () => {
                            selectionEtiquettes.set(e.cle, caseChoix.checked);
                actualiserSelection();
            });
            etiquette.addEventListener("click", event => {
                if (event.target.closest(".selection-etiquette")) return;
                caseChoix.click();
            });
            choix.append(caseChoix, " Imprimer cette étiquette");
            etiquette.append(choix);
            element("h2", e.nom, etiquette);
            element("strong", `${e.numero}/${e.total}`, etiquette);
            if (e.payee) element("p", "Payée", etiquette).className = "etiquette-payee";
            for (const p of e.produits) element("div", `${p.quantite} × ${nomProduitAffiche(p)}`, etiquette);
        }
        actualiserSelection();
        return;
    }
    element("h1", "Commandes du " + data.date, documentEl);
    for (const commande of data.commandes) {
        const article = element("article", "", documentEl);
        element("h2", [commande.nom, commande.heure].filter(Boolean).join(" · "), article);
        if (commande.annulee) element("p", "Annulée", article);
        if (commande.paye) element("p", "Payée", article);
        if (commande.telephone) element("p", commande.telephone, article);
        const liste = element("ul", "", article);
        commande.produits.forEach(p => element("li", `${p.quantite} × ${nomProduitAffiche(p)}`, liste));
        if (commande.commentaire) element("p", commande.commentaire, article);
    }
}

function changerDocument() {
    selectionEtiquettes.clear();
    rendre();
}
dateEl.addEventListener("change", changerDocument);
source.addEventListener("change", changerDocument);
document.getElementById("archiver").addEventListener("click", () => {
    if (!dateEl.value) return;
    const etat = chargerEtat();
    if (etat.archivesParJour[dateEl.value] && !confirm("Remplacer l’archive de cette journée ?")) return;
    archiverJour(etat, dateEl.value);
    sauvegarderEtat(etat);
    message.textContent = "Journée archivée. La source sélectionnée reste inchangée.";
    rendre();
});
document.getElementById("imprimer").addEventListener("click", imprimerDocument);
document.getElementById("exporter").addEventListener("click", () => {
    const data = donnees();
    if (data) telechargerArchive(data);
});
document.getElementById("email").addEventListener("click", () => {
    const data = donnees();
    if (!data) return;
    const destinataire = prompt("Adresse e-mail du destinataire");
    if (!destinataire) return;
    const texte = data.commandes.map(c => [
        [c.nom, c.heure, c.annulee ? "Annulée" : ""].filter(Boolean).join(" · "),
        ...c.produits.map(p => `${p.quantite} × ${nomProduitAffiche(p)}`)
    ].join("\n")).join("\n\n");
    location.href = `mailto:${encodeURIComponent(destinataire)}?subject=${encodeURIComponent("Commandes du " + data.date)}&body=${encodeURIComponent(texte)}`;
    message.textContent = "Brouillon ouvert dans votre messagerie. Vérifiez-le avant l’envoi.";
});
if (modeEtiquettes) {
    document.getElementById("archiver").hidden = true;
    document.getElementById("email").hidden = true;
    document.getElementById("exporter").hidden = true;
}
rendre();

const statutSync = document.getElementById("statut-sync");
const serveurDisponible = Boolean(document.querySelector('meta[name="carnet-serveur"]'));
const vueBilan = document.getElementById("vue-bilan");
let urlPdf = null;

async function synchroniserCourant() {
    statutSync.textContent = "Synchronisation en cours…";
    const etat = await relireEtatLocal();
    const ok = await synchroniserEtat(etat);
    statutSync.textContent = ok
        ? "Copie serveur mise à jour."
        : serveurDisponible ? "Synchronisation échouée. Vérifiez le serveur."
            : "Serveur du carnet non détecté. L’aperçu utilise les données du navigateur.";
    return { etat, ok };
}

document.getElementById("synchroniser").addEventListener("click", synchroniserCourant);
let generationApercu = 0;
async function actualiserApercu() {
    const generation = ++generationApercu;
    const { etat, ok } = await synchroniserCourant();
    let reference = null;
    let referenceDisponible = false;
    if (ok) {
        try {
            const reponse = await fetch("/bilan-reference", { cache: "no-store" });
            if (reponse.ok) {
                reference = await reponse.json();
                referenceDisponible = true;
            }
        } catch {}
    }
    const dateBilan = dateEl.value || obtenirCleDate(new Date());
    const bilan = preparerBilan(etat, dateBilan, reference?.instantane || null,
        reference?.habituelles || {}, reference?.envoyees || {});
    if (generation !== generationApercu) return;
    if (urlPdf) URL.revokeObjectURL(urlPdf);
    urlPdf = URL.createObjectURL(new Blob([creerPdf(lignesBilan(bilan.sections))], { type: "application/pdf" }));
    document.getElementById("pdf-bilan").src = urlPdf;
    document.getElementById("telecharger-bilan").href = urlPdf;
    document.getElementById("info-bilan").textContent = referenceDisponible
        ? `Aperçu à partir du ${dateBilan}. L’envoi automatique utilise la date du jour.`
        : "Aperçu local. La référence du dernier envoi est indisponible, les changements historiques peuvent manquer.";
    vueBilan.hidden = false;
}
document.getElementById("apercu-bilan").addEventListener("click", async () => {
    await actualiserApercu();
    if (!vueBilan.hidden) vueBilan.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.getElementById("fermer-bilan").addEventListener("click", () => {
    generationApercu++;
    vueBilan.hidden = true;
    document.getElementById("pdf-bilan").removeAttribute("src");
    if (urlPdf) URL.revokeObjectURL(urlPdf);
    urlPdf = null;
});
document.getElementById("json-complet").addEventListener("click", async () => {
    const etat = await relireEtatLocal();
    const url = URL.createObjectURL(new Blob([JSON.stringify(etat, null, 2)], { type: "application/json" }));
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = "sauvegarde-" + obtenirCleDate(new Date()) + ".json";
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById("toutes-etiquettes").addEventListener("click", () => {
    if (!dateEl.value) return;
    const parametres = new URLSearchParams({ date: dateEl.value, mode: "etiquettes", source: source.value });
    location.href = "rapport.html?" + parametres;
});
if (modeEtiquettes) {
    document.getElementById("outils-selection").hidden = false;
    document.getElementById("cocher-tout").addEventListener("click", () => choisirToutes(true));
    document.getElementById("decocher-tout").addEventListener("click", () => choisirToutes(false));
    window.addEventListener("beforeprint", actualiserSelection);
    document.getElementById("toutes-etiquettes").hidden = true;
    document.getElementById("imprimer").textContent = "Imprimer la sélection";
}

// Actualiser les documents déjà ouverts après une sauvegarde dans un autre onglet.
async function actualiserDocuments() {
    await relireEtatLocal();
    rendre();
    if (!vueBilan.hidden) await actualiserApercu();
}
window.addEventListener("carnet:modifie", actualiserDocuments);
window.addEventListener("focus", actualiserDocuments);
dateEl.addEventListener("change", () => {
    if (!vueBilan.hidden) actualiserApercu();
});
