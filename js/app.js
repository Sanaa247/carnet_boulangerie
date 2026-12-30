import { afficherJour } from "./ui.js?v=emballage1";
import { chargerEtat, sauvegarderEtat, dateDepuisCle, obtenirCleDate } from "./store.js?v=emballage1";

const etat = chargerEtat();
let dateActuelle = dateDepuisCle(etat.dateCle);

const boutonPrecedent = document.getElementById("prev");
const boutonSuivant = document.getElementById("next");
const boutonAujourdhui = document.getElementById("today");

function majDate(nouvelleDate) {
    dateActuelle = new Date(nouvelleDate);
    dateActuelle.setHours(12, 0, 0, 0);
    const courant = chargerEtat();
    courant.dateCle = obtenirCleDate(dateActuelle);
    sauvegarderEtat(courant);
    afficherJour(dateActuelle);
}

boutonPrecedent.addEventListener("click", () => {
    const d = new Date(dateActuelle);
    d.setDate(d.getDate() - 1);
    majDate(d);
});

boutonSuivant.addEventListener("click", () => {
    const d = new Date(dateActuelle);
    d.setDate(d.getDate() + 1);
    majDate(d);
});

boutonAujourdhui.addEventListener("click", () => {
    majDate(new Date());
});

afficherJour(dateActuelle);
