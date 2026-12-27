// Rendu de l'interface du carnet de commandes

import { ouvrirCaisse } from "./caisse.js";

// Éléments HTML à modifier
const dateEl = document.getElementById("date");
const monthEl = document.getElementById("month");
const statusEl = document.getElementById("status");
const page = document.getElementById("page");

// Stockage temporaire des commandes par journée
const commandesParJour = {};

// Format français de la date
const formatDate = new Intl.DateTimeFormat("fr-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

// Créer une clé unique pour chaque journée
function obtenirCleDate(date) {
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, "0");
    const jour = String(date.getDate()).padStart(2, "0");

    return `${annee}-${mois}-${jour}`;
}

// Afficher une journée
export function afficherJour(date) {

    // Affichage de la date
    dateEl.textContent = formatDate.format(date);

    // Le lundi correspond au numéro 1
    const lundi = date.getDay() === 1;

    statusEl.textContent = lundi
        ? "Fermé"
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

        // Identifier la journée
        const cleDate = obtenirCleDate(date);

        // Créer une liste vide si cette journée n'existe pas
        if (!commandesParJour[cleDate]) {
            commandesParJour[cleDate] = [];
        }

        // Récupérer les commandes de cette journée
        const commandes = commandesParJour[cleDate];

        // Trier : heures précisées d'abord (croissant), puis ordre d'ajout
        commandes.sort((a, b) => {
            if (a.heure && b.heure) return a.heure.localeCompare(b.heure);
            if (a.heure) return -1;
            if (b.heure) return 1;
            return a.ordre - b.ordre;
        });

        // Créer le conteneur des lignes
        const liste = document.createElement("div");
        liste.className = "lines";

        // Afficher uniquement les commandes existantes
        commandes.forEach((commande, index) => {

            const ligne = document.createElement("div");
            ligne.className = "row";

            const numero = document.createElement("span");
            numero.textContent = String(index + 1).padStart(2, "0");

            const details = document.createElement("div");
            details.className = "commande-details";

            // En-tête : [HEURE en rouge souligné] + Nom du client (+ téléphone)
            const entete = document.createElement("div");
            entete.className = "commande-entete";

            if (commande.heure || commande.heureAffichage) {
                const heureEl = document.createElement("span");
                heureEl.className = "commande-heure";
                heureEl.textContent = commande.heureAffichage || commande.heure;
                entete.append(heureEl);
            }

            const nomEl = document.createElement("strong");
            nomEl.textContent = commande.nom;
            entete.append(nomEl);

            if (commande.telephone) {
                const telEl = document.createElement("span");
                telEl.className = "commande-tel";
                telEl.textContent = ` (${commande.telephone})`;
                entete.append(telEl);
            }

            details.append(entete);

            // Produits de la commande
            commande.produits.forEach(produit => {
                const element = document.createElement("div");
                element.textContent = `${produit.quantite} × ${produit.nom}`;
                details.append(element);
            });

            // Commentaire éventuel
            if (commande.commentaire) {
                const comEl = document.createElement("div");
                comEl.className = "commande-commentaire";
                comEl.textContent = `Note : ${commande.commentaire}`;
                details.append(comEl);
            }

            ligne.append(numero, details);
            liste.append(ligne);
        });

        // Créer le bouton Ajouter une commande
        const boutonAjouter = document.createElement("button");
        boutonAjouter.type = "button";
        boutonAjouter.className = "row add-order";
        boutonAjouter.textContent = "+ Ajouter une commande";

        boutonAjouter.addEventListener("click", () => {
            ouvrirCaisse((nouvelleCommande) => {
                commandes.push(nouvelleCommande);

                // Actualiser l'affichage
                afficherJour(date);
            });
        });

        // Le bouton apparaît toujours après la dernière commande
        liste.append(boutonAjouter);

        // Ajouter les lignes à la page
        page.append(liste);
    }
}
