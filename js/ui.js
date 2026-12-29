import { nomProduitAffiche } from "./produits-pain.js";
import { verifierCommande } from "./rules.js";
import {
    chargerEtat,
    sauvegarderEtat,
    definirContexteCaisse,
    formatDate,
    obtenirCleDate
} from "./store.js";

const dateEl = document.getElementById("date");
const statusEl = document.getElementById("status");
const page = document.getElementById("page");

function estAnnuleeCeJour(etat, cleDate, idHabituelle) {
    const liste = etat.annulationsHabituelles[cleDate];
    return Array.isArray(liste) && liste.includes(idHabituelle);
}

function basculerAnnulationJour(etat, cleDate, idHabituelle) {
    if (!etat.annulationsHabituelles[cleDate]) {
        etat.annulationsHabituelles[cleDate] = [];
    }
    const liste = etat.annulationsHabituelles[cleDate];
    const index = liste.indexOf(idHabituelle);
    if (index === -1) liste.push(idHabituelle);
    else liste.splice(index, 1);
}

function estPayeeCeJour(etat, cleDate, idHabituelle) {
    const liste = etat.paiementsHabituelles[cleDate];
    return Array.isArray(liste) && liste.includes(idHabituelle);
}

function basculerPaiementHabituelleJour(etat, cleDate, idHabituelle) {
    if (!etat.paiementsHabituelles[cleDate]) {
        etat.paiementsHabituelles[cleDate] = [];
    }
    const liste = etat.paiementsHabituelles[cleDate];
    const index = liste.indexOf(idHabituelle);
    if (index === -1) liste.push(idHabituelle);
    else liste.splice(index, 1);
}

export function afficherJour(date) {
    const etat = chargerEtat();
    const dateCourante = new Date(date);
    dateEl.textContent = formatDate.format(dateCourante);

    const lundi = dateCourante.getDay() === 1;
    statusEl.textContent = lundi ? "Fermé" : "Ouvert";
    page.replaceChildren();

    if (lundi) {
        const fermeture = document.createElement("div");
        fermeture.className = "closed";
        const titre = document.createElement("strong");
        titre.textContent = "Établissement fermé";
        fermeture.append(titre);
        page.append(fermeture);
        return;
    }

    const cleDate = obtenirCleDate(dateCourante);
    const jourSemaine = dateCourante.getDay();

    if (!etat.commandesParJour[cleDate]) {
        etat.commandesParJour[cleDate] = [];
    }

    const commandesNormales = etat.commandesParJour[cleDate];
    const habituellesDuJour = etat.commandesHabituelles.filter(
        c => c.jourSemaine === jourSemaine
    );

    const toutesCommandes = [...habituellesDuJour, ...commandesNormales];
    toutesCommandes.sort((a, b) => {
        if (a.heure && b.heure) return a.heure.localeCompare(b.heure);
        if (a.heure) return -1;
        if (b.heure) return 1;
        if (a.estHabituelle && !b.estHabituelle) return -1;
        if (!a.estHabituelle && b.estHabituelle) return 1;
        return a.ordre - b.ordre;
    });

    const liste = document.createElement("div");
    liste.className = "lines";

    toutesCommandes.forEach((commande, indexGlobal) => {
        const indexNormal = commandesNormales.indexOf(commande);
        const estAnnulee = commande.estHabituelle && estAnnuleeCeJour(etat, cleDate, commande.idHabituelle);
        const estPayee = commande.estHabituelle
            ? (Boolean(commande.paye) || estPayeeCeJour(etat, cleDate, commande.idHabituelle))
            : Boolean(commande.paye);

        const ligne = document.createElement("div");
        ligne.className = "row commande-ligne";
        if (estAnnulee) ligne.classList.add("commande-annulee");

        const client = document.createElement("div");
        client.className = "commande-client";

        const nom = document.createElement("strong");
        nom.className = "commande-nom";
        nom.textContent = commande.nom;
        client.append(nom);

        if (commande.estHabituelle) {
            const badgeHab = document.createElement("div");
            badgeHab.className = "commande-badge-habituelle";
            badgeHab.textContent = estAnnulee ? "Habituelle (annulée)" : "Habituelle";
            client.append(badgeHab);
        }

        if (commande.heure || commande.heureAffichage) {
            const heure = document.createElement("div");
            heure.className = "commande-heure";
            heure.textContent = commande.heureAffichage || commande.heure;
            client.append(heure);
        }

        if (commande.telephone) {
            const telephone = document.createElement("div");
            telephone.className = "commande-tel";
            telephone.textContent = commande.telephone;
            client.append(telephone);
        }

        if (estPayee) {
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

            const texte = document.createElement("span");
            texte.textContent = `${produit.quantite} × ${nomProduitAffiche(produit)}`;
            element.append(texte);

            if (produit.misDeCote) {
                const point = document.createElement("span");
                point.className = "point-statut point-jaune";
                point.title = "Mis de côté";
                point.setAttribute("aria-label", "Mis de côté");
                element.append(point);
            }

            if (produit.chezSeb) {
                const point = document.createElement("span");
                point.className = "point-statut point-vert";
                point.title = "Noté chez Seb";
                point.setAttribute("aria-label", "Noté chez Seb");
                element.append(point);
            }

            details.append(element);
        });

        if (commande.commentaire) {
            const commentaire = document.createElement("div");
            commentaire.className = "commande-commentaire";
            commentaire.textContent = `Note : ${commande.commentaire}`;
            details.append(commentaire);
        }

        if (commande.estHabituelle) {
            const actionsJour = document.createElement("div");
            actionsJour.className = "actions-habituelle-jour";

            const btnAnnulerJour = document.createElement("button");
            btnAnnulerJour.type = "button";
            btnAnnulerJour.className = "btn-modifier";
            btnAnnulerJour.textContent = estAnnulee ? "Rétablir" : "Annuler ce jour";
            btnAnnulerJour.addEventListener("click", () => {
                const courant = chargerEtat();
                if (estAnnulee) {
                    const erreur = verifierCommande(courant, commande.produits, cleDate);
                    if (erreur) { alert(erreur); return; }
                }
                basculerAnnulationJour(courant, cleDate, commande.idHabituelle);
                sauvegarderEtat(courant);
                afficherJour(dateCourante);
            });

            const btnPayer = document.createElement("button");
            btnPayer.type = "button";
            btnPayer.className = estPayee ? "btn-payer est-paye" : "btn-payer";
            btnPayer.textContent = estPayee ? "Payé" : "Payer";
            btnPayer.addEventListener("click", () => {
                const courant = chargerEtat();
                const cible = courant.commandesHabituelles.find(c => c.idHabituelle === commande.idHabituelle);
                if (cible && cible.paye) {
                    cible.paye = false;
                } else {
                    basculerPaiementHabituelleJour(courant, cleDate, commande.idHabituelle);
                }
                sauvegarderEtat(courant);
                afficherJour(dateCourante);
            });

            actionsJour.append(btnAnnulerJour, btnPayer);
            ligne.append(client, details, actionsJour);
        } else {
            const modifier = document.createElement("button");
            modifier.type = "button";
            modifier.className = "btn-modifier";
            modifier.textContent = "Modifier";
            modifier.addEventListener("click", () => {
                definirContexteCaisse({
                    mode: "modifier-jour",
                    cleDate,
                    indexCommande: indexNormal,
                    ordreInitial: commande.ordre,
                    retourUrl: "index.html",
                    commandeExistante: commande
                });
                window.location.href = "caisse.html";
            });
            ligne.append(client, details, modifier);
        }

        liste.append(ligne);
    });

    const boutonAjouter = document.createElement("button");
    boutonAjouter.type = "button";
    boutonAjouter.className = "row add-order";
    boutonAjouter.textContent = "+ Ajouter une commande";
    boutonAjouter.addEventListener("click", () => {
        definirContexteCaisse({
            mode: "ajouter-jour",
            cleDate,
            retourUrl: "index.html",
            commandeExistante: null
        });
        window.location.href = "caisse.html";
    });

    liste.append(boutonAjouter);
    page.append(liste);
    sauvegarderEtat(etat);
}
