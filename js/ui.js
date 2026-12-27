// rendu écran, filtres jours/semaines, modales

// Éléments HTML à modifier

const dateEl = document.getElementById("date");
const monthEl = document.getElementById("month");
const statusEl = document.getElementById("status");
const page = document.getElementById("page");

// Format français de la date

const formatDate = new Intl.DateTimeFormat("fr-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Afficher une journée

export function afficherJour(date) {

    // Affichage de la date
    dateEl.textContent = formatDate.format(date);

    monthEl.textContent = "UNE PAGE PAR JOUR";

    // Le lundi correspond au numéro 1
    const lundi = date.getDay() === 1;

    statusEl.textContent = lundi
        ? "Fermé le lundi"
        : "Ouvert";

    // Vider la page précédente
    page.replaceChildren();

    if (lundi) {

        // Affichage du lundi fermé
        const fermeture = document.createElement("div");

        fermeture.className = "closed";

        const titre = document.createElement("strong");
        titre.textContent = "Établissement fermé";


        fermeture.append(titre);
        page.append(fermeture);

    } else {

        // Créer les lignes de l'agenda
        const liste = document.createElement("div");

        liste.className = "lines";

        for (let i = 1; i <= 8; i++) {

            const ligne = document.createElement("div");
            ligne.className = "row";

            const numero = document.createElement("span");

            numero.textContent = String(i).padStart(2, "0");

            ligne.append(numero);
            liste.append(ligne);
        }

        page.append(liste);
    }
}