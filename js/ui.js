// Rendu de l'interface du carnet de commandes

import { ouvrirCaisse } from "./caisse.js";

const application = document.querySelector(".app");
const dateEl = document.getElementById("date");
const statusEl = document.getElementById("status");
const page = document.getElementById("page");

// Boutons de navigation vers les 2 nouvelles pages
const btnHabituelles = document.getElementById("btn-habituelles");
const btnInventaire = document.getElementById("btn-inventaire");

// Page commandes habituelles
const pageHabituellesEl = document.getElementById("page-habituelles");
const listeHabituellesEl = document.getElementById("liste-habituelles");
const fermerHabituellesBtn = document.getElementById("fermer-habituelles");
const ajouterHabituelleBtn = document.getElementById("ajouter-habituelle");

// Page inventaire
const pageInventaireEl = document.getElementById("page-inventaire");
const inventaireDateEl = document.getElementById("inventaire-date");
const listeInventaireEl = document.getElementById("liste-inventaire");
const fermerInventaireBtn = document.getElementById("fermer-inventaire");

const commandesParJour = {};
const commandesHabituelles = [];
const annulationsHabituelles = {}; // ex: { "2026-12-29": ["hab-1"] }
const paiementsHabituelles = {}; // ex: { "2026-12-29": ["hab-1"] }

let dateCourante = new Date();
let compteurIdHabituel = 1;

const nomsJours = [
    "Dimanche",
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
    "Vendredi",
    "Samedi"
];

const formatDate = new Intl.DateTimeFormat("fr-BE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

function obtenirCleDate(date) {
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, "0");
    const jour = String(date.getDate()).padStart(2, "0");

    return `${annee}-${mois}-${jour}`;
}

function estAnnuleeCeJour(cleDate, idHabituelle) {
    const liste = annulationsHabituelles[cleDate];
    if (!liste) return false;
    return liste.includes(idHabituelle);
}

function basculerAnnulationJour(cleDate, idHabituelle) {
    if (!annulationsHabituelles[cleDate]) {
        annulationsHabituelles[cleDate] = [];
    }

    const index = annulationsHabituelles[cleDate].indexOf(idHabituelle);
    if (index === -1) {
        annulationsHabituelles[cleDate].push(idHabituelle);
    } else {
        annulationsHabituelles[cleDate].splice(index, 1);
    }
}

function estPayeeCeJour(cleDate, idHabituelle) {
    const liste = paiementsHabituelles[cleDate];
    if (!liste) return false;
    return liste.includes(idHabituelle);
}

function basculerPaiementHabituelleJour(cleDate, idHabituelle) {
    if (!paiementsHabituelles[cleDate]) {
        paiementsHabituelles[cleDate] = [];
    }

    const index = paiementsHabituelles[cleDate].indexOf(idHabituelle);
    if (index === -1) {
        paiementsHabituelles[cleDate].push(idHabituelle);
    } else {
        paiementsHabituelles[cleDate].splice(index, 1);
    }
}

export function afficherJour(date) {

    dateCourante = new Date(date);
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

    if (!commandesParJour[cleDate]) {
        commandesParJour[cleDate] = [];
    }

    const commandesNormales = commandesParJour[cleDate];
    const habituellesDuJour = commandesHabituelles.filter(
        c => c.jourSemaine === jourSemaine
    );

    // Fusionner commandes habituelles du jour + commandes normales
    const toutesCommandes = [...habituellesDuJour, ...commandesNormales];

    // Trier :
    // 1. Les commandes avec une heure (priorité absolue, triées par heure)
    // 2. Les commandes habituelles (sans heure)
    // 3. Les commandes normales (sans heure, par ordre d'ajout)
    toutesCommandes.sort((a, b) => {
        if (a.heure && b.heure) {
            return a.heure.localeCompare(b.heure);
        }

        if (a.heure) return -1;
        if (b.heure) return 1;

        if (a.estHabituelle && !b.estHabituelle) return -1;
        if (!a.estHabituelle && b.estHabituelle) return 1;

        return a.ordre - b.ordre;
    });

    const liste = document.createElement("div");
    liste.className = "lines";

    toutesCommandes.forEach((commande) => {

        const estAnnulee = commande.estHabituelle && estAnnuleeCeJour(cleDate, commande.idHabituelle);
        const estPayee = commande.estHabituelle
            ? (Boolean(commande.paye) || estPayeeCeJour(cleDate, commande.idHabituelle))
            : Boolean(commande.paye);

        const ligne = document.createElement("div");
        ligne.className = "row commande-ligne";
        if (estAnnulee) {
            ligne.classList.add("commande-annulee");
        }

        // PARTIE GAUCHE : INFORMATIONS CLIENT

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

        // Heure sous le nom
        if (commande.heure || commande.heureAffichage) {
            const heure = document.createElement("div");
            heure.className = "commande-heure";
            heure.textContent = commande.heureAffichage || commande.heure;
            client.append(heure);
        }

        // Téléphone sous l'heure / le nom
        if (commande.telephone) {
            const telephone = document.createElement("div");
            telephone.className = "commande-tel";
            telephone.textContent = commande.telephone;
            client.append(telephone);
        }

        // Notion "Payé" affichée uniquement si payé (rien sinon)
        if (estPayee) {
            const paye = document.createElement("div");
            paye.className = "commande-paye";
            paye.textContent = "Payé";
            client.append(paye);
        }

        // PARTIE DROITE : PRODUITS

        const details = document.createElement("div");
        details.className = "commande-details";

        commande.produits.forEach(produit => {

            const element = document.createElement("div");
            element.className = "commande-produit";

            // Nom et quantité
            const texte = document.createElement("span");
            texte.textContent = `${produit.quantite} × ${produit.nom}`;
            element.append(texte);

            // Mis de côté : point jaune
            if (produit.misDeCote) {
                const point = document.createElement("span");
                point.className = "point-statut point-jaune";
                point.title = "Mis de côté";
                point.setAttribute("aria-label", "Mis de côté");
                element.append(point);
            }

            // Noté chez Seb : point vert
            if (produit.chezSeb) {
                const point = document.createElement("span");
                point.className = "point-statut point-vert";
                point.title = "Noté chez Seb";
                point.setAttribute("aria-label", "Noté chez Seb");
                element.append(point);
            }

            details.append(element);
        });

        // Commentaire éventuel
        if (commande.commentaire) {
            const commentaire = document.createElement("div");
            commentaire.className = "commande-commentaire";
            commentaire.textContent = `Note : ${commande.commentaire}`;
            details.append(commentaire);
        }

        // BOUTONS D'ACTION
        if (commande.estHabituelle) {
            const actionsJour = document.createElement("div");
            actionsJour.className = "actions-habituelle-jour";

            const btnAnnulerJour = document.createElement("button");
            btnAnnulerJour.type = "button";
            btnAnnulerJour.className = "btn-modifier";
            btnAnnulerJour.textContent = estAnnulee ? "Rétablir" : "Annuler ce jour";

            btnAnnulerJour.addEventListener("click", () => {
                basculerAnnulationJour(cleDate, commande.idHabituelle);
                afficherJour(dateCourante);
            });

            // Bouton Payer uniquement pour les commandes habituelles, sous "Annuler ce jour"
            const btnPayer = document.createElement("button");
            btnPayer.type = "button";
            btnPayer.className = estPayee ? "btn-payer est-paye" : "btn-payer";
            btnPayer.textContent = estPayee ? "Payé" : "Payer";

            btnPayer.addEventListener("click", () => {
                if (commande.paye) {
                    commande.paye = false;
                } else {
                    basculerPaiementHabituelleJour(cleDate, commande.idHabituelle);
                }
                afficherJour(dateCourante);
            });

            actionsJour.append(btnAnnulerJour, btnPayer);
            ligne.append(client, details, actionsJour);
        } else {
            const modifier = document.createElement("button");
            modifier.type = "button";
            modifier.className = "btn-modifier";
            modifier.textContent = "Modifier";

            const ordreInitial = commande.ordre;

            modifier.addEventListener("click", () => {
                ouvrirCaisse((commandeModifiee) => {
                    Object.assign(commande, commandeModifiee);
                    commande.ordre = ordreInitial;
                    afficherJour(dateCourante);
                }, commande);
            });

            ligne.append(client, details, modifier);
        }

        liste.append(ligne);
    });

    // AJOUTER UNE COMMANDE

    const boutonAjouter = document.createElement("button");
    boutonAjouter.type = "button";
    boutonAjouter.className = "row add-order";
    boutonAjouter.textContent = "+ Ajouter une commande";

    boutonAjouter.addEventListener("click", () => {
        ouvrirCaisse((nouvelleCommande) => {
            commandesNormales.push(nouvelleCommande);
            afficherJour(dateCourante);
        });
    });

    liste.append(boutonAjouter);
    page.append(liste);
}

// ==========================================
// PAGE COMMANDES HABITUELLES
// ==========================================

function afficherListeHabituelles() {
    listeHabituellesEl.replaceChildren();

    if (commandesHabituelles.length === 0) {
        const vide = document.createElement("div");
        vide.className = "row";
        vide.textContent = "Aucune commande habituelle enregistrée.";
        listeHabituellesEl.append(vide);
        return;
    }

    commandesHabituelles.forEach((commande) => {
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
            element.textContent = `${produit.quantite} × ${produit.nom}`;
            details.append(element);
        });

        const actions = document.createElement("div");
        actions.className = "actions-habituelle";

        const btnModifier = document.createElement("button");
        btnModifier.type = "button";
        btnModifier.className = "btn-modifier";
        btnModifier.textContent = "Modifier";
        btnModifier.addEventListener("click", () => {
            ouvrirCaisse((commandeModifiee) => {
                Object.assign(commande, commandeModifiee);
                commande.estHabituelle = true;
                afficherListeHabituelles();
            }, commande, {
                habituelle: true,
                retourVers: pageHabituellesEl
            });
        });

        const btnSupprimer = document.createElement("button");
        btnSupprimer.type = "button";
        btnSupprimer.className = "btn-supprimer";
        btnSupprimer.textContent = "Supprimer";
        btnSupprimer.addEventListener("click", () => {
            const confirmation = confirm(`Supprimer la commande habituelle de ${commande.nom} ?`);
            if (!confirmation) return;
            const index = commandesHabituelles.indexOf(commande);
            if (index !== -1) {
                commandesHabituelles.splice(index, 1);
            }
            afficherListeHabituelles();
        });

        // Modifier en premier (bouton principal), Supprimer en second
        actions.append(btnModifier, btnSupprimer);
        ligne.append(client, details, actions);
        listeHabituellesEl.append(ligne);
    });
}

if (btnHabituelles) {
    btnHabituelles.addEventListener("click", () => {
        application.classList.add("cache");
        pageHabituellesEl.classList.remove("cache");
        afficherListeHabituelles();
    });
}

if (fermerHabituellesBtn) {
    fermerHabituellesBtn.addEventListener("click", () => {
        pageHabituellesEl.classList.add("cache");
        application.classList.remove("cache");
        afficherJour(dateCourante);
    });
}

if (ajouterHabituelleBtn) {
    ajouterHabituelleBtn.addEventListener("click", () => {
        ouvrirCaisse((nouvelleCommande) => {
            nouvelleCommande.estHabituelle = true;
            nouvelleCommande.idHabituelle = `hab-${compteurIdHabituel}`;
            compteurIdHabituel += 1;
            commandesHabituelles.push(nouvelleCommande);
            afficherListeHabituelles();
        }, null, {
            habituelle: true,
            retourVers: pageHabituellesEl
        });
    });
}

// ==========================================
// PAGE INVENTAIRE
// ==========================================

function afficherInventaire() {
    inventaireDateEl.textContent = formatDate.format(dateCourante);
    listeInventaireEl.replaceChildren();

    const cleDate = obtenirCleDate(dateCourante);
    const jourSemaine = dateCourante.getDay();

    const commandesNormales = commandesParJour[cleDate] || [];
    const habituellesActives = commandesHabituelles.filter(
        c => c.jourSemaine === jourSemaine && !estAnnuleeCeJour(cleDate, c.idHabituelle)
    );

    const totaux = {};

    [...habituellesActives, ...commandesNormales].forEach(commande => {
        commande.produits.forEach(produit => {
            if (!totaux[produit.nom]) {
                totaux[produit.nom] = 0;
            }
            totaux[produit.nom] += produit.quantite;
        });
    });

    const nomsProduits = Object.keys(totaux);

    if (nomsProduits.length === 0) {
        const vide = document.createElement("div");
        vide.className = "row";
        vide.textContent = "Aucun produit commandé pour cette journée.";
        listeInventaireEl.append(vide);
        return;
    }

    nomsProduits.sort((a, b) => a.localeCompare(b, "fr"));

    nomsProduits.forEach(nom => {
        const ligne = document.createElement("div");
        ligne.className = "row inventaire-ligne";

        const label = document.createElement("span");
        label.textContent = nom;

        const qte = document.createElement("strong");
        qte.textContent = totaux[nom];

        ligne.append(label, qte);
        listeInventaireEl.append(ligne);
    });
}

if (btnInventaire) {
    btnInventaire.addEventListener("click", () => {
        application.classList.add("cache");
        pageInventaireEl.classList.remove("cache");
        afficherInventaire();
    });
}

if (fermerInventaireBtn) {
    fermerInventaireBtn.addEventListener("click", () => {
        pageInventaireEl.classList.add("cache");
        application.classList.remove("cache");
    });
}
