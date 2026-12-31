import { catalogue } from "./catalogue.js?v=saveurs2";
import { nomsPourGestion } from "./noms-variantes.js?v=saveurs2";
import { chargerEtat, sauvegarderEtat, nomsJours, obtenirCleDate, dateDepuisCle, formatDate } from "./store.js";

const el = id => document.getElementById(id);
const choix = el("choix-produit");
const type = el("type-regle");
const indisponible = el("indisponible");
const maximum = el("maximum");
const autorises = el("jours-autorises");
const selection = new Set();
let modification = null;
const jours = [1, 2, 3, 4, 5, 6, 0];
for (const jour of jours) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = String(jour);
    label.append(input, nomsJours[jour]);
    el("cases-jours").append(label);
}

function actualiserSelection() {
    el("nombre-selectionnes").textContent = selection.size + " produit(s) sélectionné(s)";
    document.querySelectorAll("#choix-produit input").forEach(i => i.checked = selection.has(i.value));
}
function remplirProduits() {
    const recherche = el("recherche-produit").value.trim().toLocaleLowerCase("fr");
    choix.replaceChildren();
    for (const [categorie, produits] of Object.entries(catalogue)) {
        const correspondants = [...new Set(produits.flatMap(nomsPourGestion))]
            .filter(nom => nom.toLocaleLowerCase("fr").includes(recherche));
        if (!correspondants.length) continue;
        const groupe = document.createElement("fieldset");
        const titre = document.createElement("legend");
        titre.textContent = categorie;
        groupe.append(titre);
        for (const nom of correspondants) {
            const label = document.createElement("label");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.value = nom;
            input.addEventListener("change", () => {
                if (input.checked) selection.add(nom); else selection.delete(nom);
                reinitialiser();
                actualiserSelection();
                afficherRegles();
            });
            label.append(input, nom.trim());
            groupe.append(label);
        }
        choix.append(groupe);
    }
    actualiserSelection();
}
function adapterType() {
    const datee = type.value === "date";
    el("jours-regle").hidden = datee;
    el("dates-regle").hidden = !datee;
    el("portee-regle").hidden = !datee;
    if (!datee) el("portee-limite").value = "jour";
    el("option-jours-autorises").hidden = datee;
    if (datee) autorises.checked = false;
    el("date-debut").required = datee;
    el("date-fin").required = datee;
    adapterMaximum();
    adapterPortee();
}
function adapterPortee() {
    el("libelle-maximum").textContent = type.value === "date" && el("portee-limite").value === "periode"
        ? "Quantité maximale pour toute la période" : "Quantité maximale par jour";
}
function adapterMaximum() {
    indisponible.disabled = autorises.checked;
    if (autorises.checked) indisponible.checked = false;
    maximum.disabled = indisponible.checked;
}
function reinitialiser() {
    modification = null;
    el("form-regle").reset();
    el("titre-regle").textContent = "Ajouter une règle";
    el("annuler-regle").hidden = true;
    el("message-regle").textContent = "";
    adapterType();
}
function dates(debut, fin) {
    el("date-debut").value = obtenirCleDate(debut);
    el("date-fin").value = obtenirCleDate(fin);
}
el("demain").addEventListener("click", () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    dates(d, d);
});
el("weekend").addEventListener("click", () => {
    const samedi = new Date();
    samedi.setDate(samedi.getDate() + (samedi.getDay() === 0 ? -1 : (6 - samedi.getDay() + 7) % 7));
    const dimanche = new Date(samedi);
    dimanche.setDate(dimanche.getDate() + 1);
    dates(samedi, dimanche);
});
function afficherRegles() {
    const liste = el("liste-regles");
    liste.replaceChildren();
    chargerEtat().reglesProduits.forEach((regle, index) => {
        const ligne = document.createElement("div");
        ligne.className = "row regle-ligne";
        const texte = document.createElement("span");
        const periode = regle.type === "hebdomadaire"
            ? (regle.joursAutorises ? "Autorisé uniquement " : "Chaque semaine : ") + regle.jours.map(j => nomsJours[j]).join(", ")
            : formatDate.format(dateDepuisCle(regle.debut)) + (regle.debut === regle.fin ? "" : " au " + formatDate.format(dateDepuisCle(regle.fin)));
        texte.textContent = regle.nom.trim() + " · " + periode + " · " + (regle.indisponible ? "Indisponible" : regle.maximum === null ? "Illimitée" : regle.maximum + (regle.portee === "periode" ? " maximum sur la période" : " maximum par jour"));
        const actions = document.createElement("div");
        actions.className = "regle-actions";
        const modifier = document.createElement("button");
        modifier.type = "button";
        modifier.textContent = "Modifier";
        modifier.onclick = () => {
            selection.clear();
            selection.add(regle.nom);
            el("recherche-produit").value = "";
            remplirProduits();
            modification = index;
            type.value = regle.type;
            el("portee-limite").value = regle.portee || "jour";
            document.querySelectorAll("#cases-jours input").forEach(i => i.checked = (regle.jours || []).includes(Number(i.value)));
            el("date-debut").value = regle.debut || "";
            el("date-fin").value = regle.fin || "";
            autorises.checked = Boolean(regle.joursAutorises);
            indisponible.checked = Boolean(regle.indisponible);
            maximum.value = regle.maximum ?? "";
            el("titre-regle").textContent = "Modifier la règle de " + regle.nom.trim();
            el("annuler-regle").hidden = false;
            adapterType();
            afficherRegles();
            el("form-regle").scrollIntoView({ block: "nearest" });
        };
        const supprimer = document.createElement("button");
        supprimer.type = "button";
        supprimer.textContent = "Supprimer";
        supprimer.onclick = () => {
            if (!confirm("Supprimer cette règle ?")) return;
            const etat = chargerEtat();
            etat.reglesProduits.splice(index, 1);
            sauvegarderEtat(etat);
            reinitialiser();
            afficherRegles();
        };
        actions.append(modifier, supprimer);
        ligne.append(texte, actions);
        liste.append(ligne);
    });
    if (!liste.children.length) {
        const vide = document.createElement("div");
        vide.className = "row";
        vide.textContent = "Aucune restriction enregistrée.";
        liste.append(vide);
    }
}
el("form-regle").addEventListener("submit", e => {
    e.preventDefault();
    const message = el("message-regle");
    const joursChoisis = [...document.querySelectorAll("#cases-jours input:checked")].map(i => Number(i.value));
    const debut = el("date-debut").value;
    const fin = el("date-fin").value;
    if (!selection.size) { message.textContent = "Choisissez au moins un produit."; return; }
    if (type.value === "hebdomadaire" && !joursChoisis.length) { message.textContent = "Cochez au moins un jour."; return; }
    if (type.value === "date" && (!debut || !fin || fin < debut)) { message.textContent = "Vérifiez les dates."; return; }
    const limite = maximum.value === "" ? null : Number(maximum.value);
    if (!indisponible.checked && limite !== null && (!Number.isSafeInteger(limite) || limite < 0)) {
        message.textContent = "La quantité doit être un entier positif ou nul."; return;
    }
    const etat = chargerEtat();
    for (const nom of selection) {
        const regle = {
            nom, type: type.value,
            jours: type.value === "hebdomadaire" ? joursChoisis : [],
            joursAutorises: type.value === "hebdomadaire" && autorises.checked,
            portee: type.value === "date" ? el("portee-limite").value : "jour",
            debut: type.value === "date" ? debut : "",
            fin: type.value === "date" ? fin : "",
            indisponible: indisponible.checked,
            maximum: indisponible.checked ? 0 : limite
        };
        if (modification === null) etat.reglesProduits.push(regle);
        else etat.reglesProduits[modification] = regle;
    }
    sauvegarderEtat(etat);
    selection.clear();
    actualiserSelection();
    reinitialiser();
    afficherRegles();
    message.textContent = "Règle enregistrée.";
});
function selectionModifiee() {
    reinitialiser();
    actualiserSelection();
    afficherRegles();
}
el("tout-selectionner").addEventListener("click", () => {
    document.querySelectorAll("#choix-produit input").forEach(i => selection.add(i.value));
    selectionModifiee();
});
el("tout-deselectionner").addEventListener("click", () => {
    selection.clear();
    selectionModifiee();
});
type.addEventListener("change", adapterType);
el("portee-limite").addEventListener("change", adapterPortee);
indisponible.addEventListener("change", adapterMaximum);
autorises.addEventListener("change", adapterMaximum);
el("annuler-regle").addEventListener("click", reinitialiser);
el("recherche-produit").addEventListener("input", remplirProduits);
remplirProduits();
afficherRegles();

// Actualiser aussi une page laissée ouverte pendant le changement de jour.
let dernierJourAffiche = obtenirCleDate(new Date());
function actualiserExpiration() {
    const jour = obtenirCleDate(new Date());
    if (jour === dernierJourAffiche) return;
    dernierJourAffiche = jour;
    reinitialiser();
    afficherRegles();
}
window.addEventListener("focus", actualiserExpiration);
document.addEventListener("visibilitychange", actualiserExpiration);
setInterval(actualiserExpiration, 60000);
