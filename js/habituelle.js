import { nomProduitAffiche } from "./produits-pain.js?v=saveurs2";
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

    const jours = [2, 3, 4, 5, 6, 0];
    if (etat.commandesHabituelles.some(c => c.jourSemaine === 1)) jours.unshift(1);

    jours.forEach(jourSemaine => {
        const section = document.createElement("section");
        section.className = "habituelles-jour";

        const titre = document.createElement("h2");
        titre.textContent = nomsJours[jourSemaine];
        section.append(titre);

        const commandes = etat.commandesHabituelles
            .map((commande, index) => ({ commande, index }))
            .filter(({ commande }) => commande.jourSemaine === jourSemaine);

        if (commandes.length === 0) {
            const vide = document.createElement("p");
            vide.className = "habituelles-jour-vide";
            vide.textContent = "Aucune commande habituelle.";
            section.append(vide);
        }

        commandes.forEach(({ commande, index }) => {
            const ligne = document.createElement("div");
            ligne.className = "row commande-ligne";

            const client = document.createElement("div");
            client.className = "commande-client";

            const nom = document.createElement("strong");
            nom.className = "commande-nom";
            nom.textContent = commande.nom;
            client.append(nom);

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
            section.append(ligne);
        });
        listeHabituellesEl.append(section);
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
