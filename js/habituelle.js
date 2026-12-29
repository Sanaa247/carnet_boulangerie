import { nomProduitAffiche } from "./produits-pain.js";
import {
    chargerEtat,
    sauvegarderEtat,
    definirContexteCaisse,
    nomsJours
} from "./store.js";

const listeHabituellesEl = document.getElementById("liste-habituelles");
const ajouterHabituelleBtn = document.getElementById("ajouter-habituelle");

function afficherListeHabituelles() {
    const etat = chargerEtat();
    listeHabituellesEl.replaceChildren();

    if (etat.commandesHabituelles.length === 0) {
        const vide = document.createElement("div");
        vide.className = "row";
        vide.textContent = "Aucune commande habituelle enregistrée.";
        listeHabituellesEl.append(vide);
        return;
    }

    etat.commandesHabituelles.forEach((commande, index) => {
        const ligne = document.createElement("div");
        ligne.className = "row commande-ligne";

        const client = document.createElement("div");
        client.className = "commande-client";

        const nom = document.createElement("strong");
        nom.className = "commande-nom";
        nom.textContent = commande.nom;
        client.append(nom);

        const jour = document.createElement("div");
        jour.className = "commande-badge-habituelle";
        jour.textContent = `Tous les ${nomsJours[commande.jourSemaine].toLowerCase()}s`;
        client.append(jour);

        if (commande.heure || commande.heureAffichage) {
            const heure = document.createElement("div");
            heure.className = "commande-heure";
            heure.textContent = commande.heureAffichage || commande.heure;
            client.append(heure);
        }

        if (commande.telephone) {
            const tel = document.createElement("div");
            tel.className = "commande-tel";
            tel.textContent = commande.telephone;
            client.append(tel);
        }

        if (commande.paye) {
            const paye = document.createElement("div");
            paye.className = "commande-paye";
            paye.textContent = "Payé";
            client.append(paye);
        }

        const details = document.createElement("div");
        details.className = "commande-details";

        commande.produits.forEach(produit => {
            const element = document.createElement("div");
            element.className = "commande-produit";
            element.textContent = `${produit.quantite} × ${nomProduitAffiche(produit)}`;
            details.append(element);
        });

        const actions = document.createElement("div");
        actions.className = "actions-habituelle";

        const btnModifier = document.createElement("button");
        btnModifier.type = "button";
        btnModifier.className = "btn-modifier";
        btnModifier.textContent = "Modifier";
        btnModifier.addEventListener("click", () => {
            definirContexteCaisse({
                mode: "modifier-habituelle",
                indexHabituelle: index,
                retourUrl: "habituelles.html",
                habituelle: true,
                commandeExistante: commande
            });
            window.location.href = "caisse.html";
        });

        const btnSupprimer = document.createElement("button");
        btnSupprimer.type = "button";
        btnSupprimer.className = "btn-supprimer";
        btnSupprimer.textContent = "Supprimer";
        btnSupprimer.addEventListener("click", () => {
            const confirmation = confirm(`Supprimer la commande habituelle de ${commande.nom} ?`);
            if (!confirmation) return;
            const courant = chargerEtat();
            courant.commandesHabituelles.splice(index, 1);
            sauvegarderEtat(courant);
            afficherListeHabituelles();
        });

        actions.append(btnModifier, btnSupprimer);
        ligne.append(client, details, actions);
        listeHabituellesEl.append(ligne);
    });
}

ajouterHabituelleBtn.addEventListener("click", () => {
    definirContexteCaisse({
        mode: "ajouter-habituelle",
        retourUrl: "habituelles.html",
        habituelle: true,
        commandeExistante: null
    });
    window.location.href = "caisse.html";
});

afficherListeHabituelles();
