// Point d'entrée: branche l'UI aux évènements

import { afficherJour } from "./ui.js";

// Date actuellement affichée
let dateActuelle = new Date();

// Fixer l'heure à midi pour éviter certains
// problèmes lors des changements d'heure
dateActuelle.setHours(12, 0, 0, 0);

// Boutons HTML
const boutonPrecedent = document.getElementById("prev");
const boutonSuivant = document.getElementById("next");
const boutonAujourdhui = document.getElementById("today");

// Passer au jour précédent
boutonPrecedent.addEventListener("click", () => {

    dateActuelle.setDate(dateActuelle.getDate() - 1);

    afficherJour(dateActuelle);
});

// Passer au jour suivant
boutonSuivant.addEventListener("click", () => {

    dateActuelle.setDate(dateActuelle.getDate() + 1);

    afficherJour(dateActuelle);
});

// Revenir à aujourd'hui
boutonAujourdhui.addEventListener("click", () => {

    dateActuelle = new Date();

    dateActuelle.setHours(12, 0, 0, 0);

    afficherJour(dateActuelle);
});

// Afficher la première page au démarrage
afficherJour(dateActuelle);