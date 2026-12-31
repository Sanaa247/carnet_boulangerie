import { ouvrirRepartition } from "./emballages-dialogue.js";
import { nomProduitAffiche } from "./produits-pain.js?v=beignet1";
import { verifierCommande } from "./rules.js?v=beignet1";
import { cleEmballage, estEmballe, definirEmballage } from "./emballage.js?v=emballage1";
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

    const rapport = document.getElementById("rapport-jour");
    if (rapport) rapport.href = "rapport.html?" + new URLSearchParams({ date: obtenirCleDate(dateCourante) });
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

        if (!estAnnulee) {
            const actions = document.createElement("div");
            actions.className = "commande-actions-emballage";
            const repartir = document.createElement("button");
            repartir.type = "button";
            repartir.className = "commande-action";
            repartir.textContent = "Emballages";
            repartir.setAttribute("aria-label", "Répartir en emballages");
            repartir.addEventListener("click", () =>
                ouvrirRepartition(commande, indexNormal, cleDate, () => afficherJour(dateCourante)));
            actions.append(repartir);
            const etiquettes = document.createElement("a");
            etiquettes.className = "commande-action";
            etiquettes.textContent = "Étiquettes";
            const params = new URLSearchParams({ date: cleDate, commande: JSON.stringify(
                commande.estHabituelle ? ["habituelle", commande.idHabituelle] : ["jour", commande.ordre ?? indexNormal]
            ), mode: "etiquettes" });
            etiquettes.href = "rapport.html?" + params;
            actions.append(etiquettes);
            client.append(actions);
        }

        const details = document.createElement("div");
        details.className = "commande-details";

        const clesEmballage = commande.produits.map((produit, index) =>
            cleEmballage(commande, indexNormal, produit, index));
        if (!estAnnulee && clesEmballage.length &&
            clesEmballage.every(cle => estEmballe(etat, cleDate, cle))) {
            const termine = document.createElement("div");
            termine.className = "commande-terminee";
            termine.textContent = "Commande terminée";
            client.append(termine);
        }

        commande.produits.forEach((produit, indexProduit) => {
            const cle = clesEmballage[indexProduit];
            const emballe = estEmballe(etat, cleDate, cle);
            const element = document.createElement("button");
            element.type = "button";
            element.className = "commande-produit";
            element.classList.toggle("est-emballe", emballe);
            element.setAttribute("aria-pressed", String(emballe));
            element.disabled = Boolean(estAnnulee);
            element.title = emballe ? "Produit emballé" : "Marquer comme emballé";
            element.addEventListener("click", () => {
                const courant = chargerEtat();
                const dejaEmballe = estEmballe(courant, cleDate, cle);
                if (dejaEmballe && !window.confirm(
                    `Confirmez-vous que les ${produit.quantite} × ${nomProduitAffiche(produit)} ne sont plus marqués comme emballés ?`
                )) return;
                definirEmballage(courant, cleDate, cle, !dejaEmballe);
                sauvegarderEtat(courant);
                afficherJour(dateCourante);
                const position = [...page.querySelectorAll(".commande-ligne")]
                    .findIndex(l => l.dataset.emballageCommande === JSON.stringify(
                        commande.estHabituelle ? ["habituelle", commande.idHabituelle] : ["jour", commande.ordre ?? indexNormal]
                    ));
                if (position >= 0) page.querySelectorAll(".commande-ligne")[position]
                    .querySelectorAll(".commande-produit")[indexProduit]?.focus();
            });

            const texte = document.createElement("span");
            texte.textContent = `${produit.quantite} × ${nomProduitAffiche(produit)}`;
            element.append(texte);
            if (emballe) {
                const statut = document.createElement("span");
                statut.className = "statut-emballage";
                statut.textContent = "Emballé";
                element.append(statut);
            }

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

        ligne.dataset.emballageCommande = JSON.stringify(commande.estHabituelle
            ? ["habituelle", commande.idHabituelle] : ["jour", commande.ordre ?? indexNormal]);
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
}
