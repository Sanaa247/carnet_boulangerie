import { exigeDecoupe, nomProduitAffiche } from "./produits-pain.js";
import {
    chargerEtat,
    sauvegarderEtat,
    lireContexteCaisse,
    effacerContexteCaisse
} from "./store.js";

// Interface de caisse

const caisse = document.getElementById("caisse");
const application = document.querySelector(".app");

const categoriesEl = document.getElementById("categories");
const produitsEl = document.getElementById("produits");
const quantiteEl = document.getElementById("quantite");
const recapitulatifEl = document.getElementById("recapitulatif");

const nomEl = document.getElementById("client-nom");
const nomErreurEl = document.getElementById("client-nom-erreur");
const telEl = document.getElementById("client-tel");
const heureHEl = document.getElementById("client-heure-h");
const heureMEl = document.getElementById("client-heure-m");
const champJourHabituelEl = document.getElementById("champ-jour-habituel");
const jourHabituelEl = document.getElementById("client-jour-habituel");
const payeEl = document.getElementById("client-paye");
const commentaireEl = document.getElementById("client-commentaire");
const annulerBtn = document.getElementById("annuler-commande");

// Éléments de la petite fenêtre de statut
const modalStatutEl = document.getElementById("modal-statut");
const modalStatutProduitEl = document.getElementById("modal-statut-produit");
const modalMisDeCoteEl = document.getElementById("modal-mis-de-cote");
const modalChezSebEl = document.getElementById("modal-chez-seb");
const modalStatutValiderBtn = document.getElementById("modal-statut-valider");


let produitEnCoursStatut = null;

import { catalogue } from "./catalogue.js";
import { disponibilite, verifierCommande, restantHabituelle, verifierHabituelle } from "./rules.js";

let categorieActuelle = null;

let commande = [];
let quantiteSaisie = "";
let enregistrerCommande = null;
let elementRetour = application;
let modeHabituel = false;
let pageRetour = "index.html";

// N'autoriser que les chiffres dans le téléphone
if (telEl) {
    telEl.addEventListener("input", () => {
        telEl.value = telEl.value.replace(/\D/g, "");
    });
}

function reinitialiserErreurNom() {
    if (nomEl) nomEl.classList.remove("input-erreur");
    if (nomErreurEl) nomErreurEl.textContent = "";
}

if (nomEl) {
    nomEl.addEventListener("input", reinitialiserErreurNom);
}

// Ouvrir la petite fenêtre de statut pour un produit
function ouvrirModalStatut(produit) {
    if (!modalStatutEl) return;
    produitEnCoursStatut = produit;
    if (modalStatutProduitEl) {
        modalStatutProduitEl.textContent = `${produit.quantite} × ${nomProduitAffiche(produit)}`;
    }
    if (modalMisDeCoteEl) modalMisDeCoteEl.checked = produit.misDeCote || false;
    if (modalChezSebEl) modalChezSebEl.checked = produit.chezSeb || false;
    modalStatutEl.classList.remove("cache");
}

// Fermer et enregistrer la petite fenêtre de statut
if (modalStatutValiderBtn) {
    modalStatutValiderBtn.addEventListener("click", () => {
        if (produitEnCoursStatut) {
            produitEnCoursStatut.misDeCote = modalMisDeCoteEl ? modalMisDeCoteEl.checked : false;
            produitEnCoursStatut.chezSeb = modalChezSebEl ? modalChezSebEl.checked : false;
            produitEnCoursStatut = null;
            afficherRecapitulatif();
        }
        if (modalStatutEl) modalStatutEl.classList.add("cache");
    });
}

// Ouvrir la caisse (mode mono-page / compatibilité)
export function ouvrirCaisse(callback, commandeExistante = null, options = {}) {
    modeHabituel = options.habituelle || false;
    elementRetour = options.retourVers || application;

    commande = commandeExistante
        ? commandeExistante.produits.map(produit => ({ ...produit }))
        : [];

    quantiteSaisie = "";
    enregistrerCommande = callback;

    remplirFormulaire(commandeExistante);
    reinitialiserErreurNom();

    const titre = document.querySelector(".caisse-header h1");
    const boutonEnregistrer = document.getElementById("enregistrer-commande");

    if (titre) {
        if (modeHabituel) {
            titre.textContent = commandeExistante
                ? "Modifier la commande habituelle"
                : "Nouvelle commande habituelle";
        } else {
            titre.textContent = commandeExistante
                ? "Modifier la commande"
                : "Nouvelle commande";
        }
    }

    if (boutonEnregistrer) {
        boutonEnregistrer.textContent = commandeExistante
            ? "Enregistrer les modifications"
            : "Enregistrer la commande";
    }

    if (application) application.classList.add("cache");
    if (elementRetour) elementRetour.classList.add("cache");
    if (caisse) caisse.classList.remove("cache");

    afficherQuantite();
    afficherCategories();
    afficherRecapitulatif();
}

function remplirFormulaire(commandeExistante) {
    if (nomEl) nomEl.value = commandeExistante?.nom || "";
    if (telEl) telEl.value = commandeExistante?.telephone || "";

    if (heureHEl) {
        heureHEl.value = commandeExistante?.heure
            ? commandeExistante.heure.split(":")[0]
            : "";
    }

    if (heureMEl) {
        heureMEl.value = commandeExistante?.heure
            ? commandeExistante.heure.split(":")[1]
            : "00";
    }

    if (champJourHabituelEl) {
        champJourHabituelEl.classList.toggle("cache", !modeHabituel);
    }

    if (jourHabituelEl) {
        jourHabituelEl.value =
            commandeExistante && commandeExistante.jourSemaine !== undefined
                ? String(commandeExistante.jourSemaine)
                : "2";
    }

    if (payeEl) payeEl.checked = commandeExistante?.paye || false;
    if (commentaireEl) commentaireEl.value = commandeExistante?.commentaire || "";
}

function revenirVersPage() {
    if (caisse) caisse.classList.add("cache");
    if (modalStatutEl) modalStatutEl.classList.add("cache");

    if (!application) {
        window.location.href = pageRetour;
        return;
    }

    if (elementRetour) elementRetour.classList.remove("cache");
}

// Fermer la caisse
function fermerCaisse() {
    if (commande.length > 0) {
        const confirmation = confirm(
            "Abandonner cette commande sans l'enregistrer ?"
        );
        if (!confirmation) return;
    }

    effacerContexteCaisse();
    revenirVersPage();
}

// Afficher les catégories
function contexteDisponibilite() {
    const contexte = lireContexteCaisse() || {};
    const etat = chargerEtat();
    const idHabituelle = contexte.mode === "modifier-habituelle"
        ? etat.commandesHabituelles[contexte.indexHabituelle]?.idHabituelle
        : undefined;
    return {
        contexte: { ...contexte, idHabituelle },
        cleDate: contexte.cleDate || etat.dateCle,
        jour: Number(jourHabituelEl?.value ?? 2)
    };
}

function restantPour(nom, etat = null) {
    const { contexte, cleDate, jour } = contexteDisponibilite();
    const courant = etat || chargerEtat();
    const restant = modeHabituel
        ? restantHabituelle(courant, nom, jour, contexte)
        : disponibilite(courant, nom, cleDate, contexte).restant;
    return restant - (commande.find(p => p.nom === nom)?.quantite || 0);
}

function afficherCategories() {
    if (!categoriesEl) return;
    categoriesEl.replaceChildren();

    Object.keys(catalogue).forEach((categorie, index) => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = categorie;

        bouton.addEventListener("click", () => {
            afficherProduits(categorie);
        });

        categoriesEl.append(bouton);

        if (index === 0) {
            afficherProduits(categorie);
        }
    });
}

// Afficher les produits d'une catégorie
function afficherProduits(categorie) {
    if (!produitsEl) return;
    categorieActuelle = categorie;
    produitsEl.replaceChildren();

    const etat = chargerEtat();
    catalogue[categorie].forEach(nom => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        const restant = restantPour(nom, etat);
        bouton.disabled = restant <= 0;
        bouton.textContent = nom.trim() + (Number.isFinite(restant) ? ` (${Math.max(0, restant)} restant(s))` : "");

        bouton.addEventListener("click", () => {
            ajouterProduit(nom);
        });

        produitsEl.append(bouton);
    });
}

// Ajouter un produit à la commande
function ajouterProduit(nom) {
    const quantite = quantiteSaisie === ""
        ? 1
        : Number(quantiteSaisie);

    if (!Number.isSafeInteger(quantite) || quantite <= 0) {
        alert("Veuillez saisir une quantité supérieure à zéro.");
        return;
    }

    if (quantite > restantPour(nom)) {
        alert(`Quantité insuffisante pour ${nom.trim()}.`);
        return;
    }

    const produitExistant = commande.find(produit =>
        produit.nom === nom && (!exigeDecoupe(nom) || !produit.decoupe)
    );

    if (produitExistant) {
        produitExistant.quantite += quantite;
    } else {
        commande.push({
            nom: nom,
            quantite: quantite,
            misDeCote: false,
            chezSeb: false
        });
    }

    quantiteSaisie = "";
    afficherQuantite();
    afficherRecapitulatif();
}

// Afficher la quantité
function afficherQuantite() {
    if (quantiteEl) {
        quantiteEl.textContent = quantiteSaisie || "1";
    }
}

// Afficher le récapitulatif
function afficherRecapitulatif() {
    if (categorieActuelle) afficherProduits(categorieActuelle);
    if (!recapitulatifEl) return;
    recapitulatifEl.replaceChildren();

    commande.forEach(produit => {
        const ligne = document.createElement("div");
        ligne.className = "recap-ligne";

        const informations = document.createElement("div");
        informations.className = "recap-produit";

        const texte = document.createElement("span");
        texte.textContent = `${produit.quantite} × ${nomProduitAffiche(produit)}`;
        informations.append(texte);

        if (produit.misDeCote) {
            const pointJaune = document.createElement("span");
            pointJaune.className = "point-statut point-jaune";
            pointJaune.title = "Mis de côté";
            informations.append(pointJaune);
        }

        if (produit.chezSeb) {
            const pointVert = document.createElement("span");
            pointVert.className = "point-statut point-vert";
            pointVert.title = "Noté chez Seb";
            informations.append(pointVert);
        }

        const actions = document.createElement("div");
        actions.className = "recap-actions";

        if (exigeDecoupe(produit.nom)) {
            const choix = document.createElement("div");
            choix.className = "recap-decoupe";
            choix.setAttribute("role", "group");
            choix.setAttribute("aria-label", `Découpe de ${produit.nom}`);
            for (const [valeur, libelle] of [["coupe", "Coupé"], ["nc", "NC"]]) {
                const label = document.createElement("label");
                const caseChoix = document.createElement("input");
                caseChoix.type = "checkbox";
                caseChoix.checked = produit.decoupe === valeur;
                caseChoix.addEventListener("change", () => {
                    produit.decoupe = caseChoix.checked ? valeur : null;
                    const identique = produit.decoupe && commande.find(p =>
                        p !== produit && p.nom === produit.nom && p.decoupe === produit.decoupe
                    );
                    if (identique) {
                        identique.quantite += produit.quantite;
                        identique.misDeCote ||= produit.misDeCote;
                        identique.chezSeb ||= produit.chezSeb;
                        commande = commande.filter(p => p !== produit);
                    }
                    afficherRecapitulatif();
                });
                label.append(caseChoix, libelle);
                choix.append(label);
            }
            actions.append(choix);
            if (produit.quantite > 1) {
                const partager = document.createElement("button");
                partager.type = "button";
                partager.textContent = "Partager la quantité";
                partager.addEventListener("click", () => {
                    const saisie = prompt(`Combien de ${produit.nom.trim()} souhaitez-vous séparer ?`, "1");
                    if (saisie === null) return;
                    const nombre = Number(saisie);
                    if (!Number.isSafeInteger(nombre) || nombre < 1 || nombre >= produit.quantite) {
                        alert(`Saisissez un nombre entre 1 et ${produit.quantite - 1}.`);
                        return;
                    }
                    produit.quantite -= nombre;
                    commande.push({ ...produit, quantite: nombre, decoupe: null });
                    afficherRecapitulatif();
                });
                actions.append(partager);
            }
        }

        const btnStatut = document.createElement("button");
        btnStatut.type = "button";
        btnStatut.className = "btn-statut-discret";
        btnStatut.textContent = "⋯";
        btnStatut.title = "Statut (Mis de côté / Noté chez Seb)";
        btnStatut.setAttribute("aria-label", `Statut pour ${produit.nom}`);

        btnStatut.addEventListener("click", () => {
            ouvrirModalStatut(produit);
        });

        const supprimer = document.createElement("button");
        supprimer.type = "button";
        supprimer.textContent = "✕";
        supprimer.setAttribute("aria-label", `Supprimer ${produit.nom}`);

        supprimer.addEventListener("click", () => {
            commande = commande.filter(p => p !== produit);
            afficherRecapitulatif();
        });

        actions.append(btnStatut, supprimer);
        ligne.append(informations, actions);
        recapitulatifEl.append(ligne);
    });
}

// Clavier numérique
document.querySelectorAll("[data-chiffre]").forEach(bouton => {
    bouton.addEventListener("click", () => {
        if (quantiteSaisie.length >= 4) return;
        quantiteSaisie += bouton.dataset.chiffre;
        afficherQuantite();
    });
});

// Effacer toute la quantité
const effacerBtn = document.getElementById("effacer-quantite");
if (effacerBtn) {
    effacerBtn.addEventListener("click", () => {
        quantiteSaisie = "";
        afficherQuantite();
    });
}

// Corriger le dernier chiffre
const corrigerBtn = document.getElementById("corriger-quantite");
if (corrigerBtn) {
    corrigerBtn.addEventListener("click", () => {
        quantiteSaisie = quantiteSaisie.slice(0, -1);
        afficherQuantite();
    });
}

if (jourHabituelEl) {
    jourHabituelEl.addEventListener("change", () => {
        if (categorieActuelle) afficherProduits(categorieActuelle);
    });
}

// Boutons fermer / annuler
const fermerBtn = document.getElementById("fermer-caisse");
if (fermerBtn) fermerBtn.addEventListener("click", fermerCaisse);
if (annulerBtn) annulerBtn.addEventListener("click", fermerCaisse);

// Enregistrer la commande
const enregistrerBtn = document.getElementById("enregistrer-commande");
if (enregistrerBtn) {
    enregistrerBtn.addEventListener("click", () => {
        const nom = nomEl ? nomEl.value.trim() : "";

        if (!nom) {
            if (nomEl) {
                nomEl.classList.add("input-erreur");
                nomEl.focus();
            }
            if (nomErreurEl) {
                nomErreurEl.textContent = "Nom obligatoire";
            }
            return;
        }

        if (commande.length === 0) {
            alert("Ajoutez au moins un produit.");
            return;
        }

        const painSansDecoupe = commande.find(p => exigeDecoupe(p.nom) && !["coupe", "nc"].includes(p.decoupe));
        if (painSansDecoupe) {
            alert(`Précisez Coupé ou NC pour ${painSansDecoupe.nom.trim()}.`);
            return;
        }

        const { contexte, cleDate, jour } = contexteDisponibilite();
        const courant = chargerEtat();
        const erreur = modeHabituel
            ? verifierHabituelle(courant, commande, jour, contexte)
            : verifierCommande(courant, commande, cleDate, contexte);
        if (erreur) { alert(erreur); afficherRecapitulatif(); return; }

        const h = heureHEl ? heureHEl.value : "";
        const m = heureMEl ? heureMEl.value : "00";
        const heureTri = h ? `${h}:${m}` : "";
        const heureAffichage = h ? (m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`) : "";

        const donnees = {
            nom: nom,
            telephone: telEl ? telEl.value.trim() : "",
            heure: heureTri,
            heureAffichage,
            paye: payeEl ? payeEl.checked : false,
            commentaire: commentaireEl ? commentaireEl.value.trim() : "",
            produits: commande.map(produit => ({ ...produit })),
            ordre: Date.now()
        };

        if (modeHabituel && jourHabituelEl) {
            donnees.jourSemaine = Number(jourHabituelEl.value);
        }

        if (enregistrerCommande) {
            enregistrerCommande(donnees);
        } else {
            const contexte = lireContexteCaisse();
            const etat = chargerEtat();

            if (contexte?.mode === "ajouter-habituelle") {
                donnees.estHabituelle = true;
                donnees.idHabituelle = etat.compteurIdHabituel++;
                etat.commandesHabituelles.push(donnees);
            } else if (contexte?.mode === "modifier-habituelle") {
                const index = contexte.indexHabituelle;
                const ancienne = etat.commandesHabituelles[index];
                if (!ancienne) {
                    alert("Cette commande habituelle est introuvable.");
                    return;
                }
                etat.commandesHabituelles[index] = {
                    ...ancienne,
                    ...donnees,
                    ordre: ancienne.ordre,
                    estHabituelle: true
                };
            } else if (contexte?.mode === "ajouter-jour" || contexte?.mode === "modifier-jour") {
                const cleDate = contexte.cleDate || etat.dateCle;
                const liste = etat.commandesParJour[cleDate] ||= [];
                if (contexte.mode === "modifier-jour") {
                    const index = contexte.indexCommande;
                    if (!liste[index]) {
                        alert("Cette commande est introuvable.");
                        return;
                    }
                    liste[index] = { ...liste[index], ...donnees, ordre: liste[index].ordre };
                } else {
                    liste.push(donnees);
                }
                etat.dateCle = cleDate;
            } else {
                alert("Ouvrez une nouvelle commande depuis le carnet.");
                return;
            }

            sauvegarderEtat(etat);
            effacerContexteCaisse();
        }

        revenirVersPage();
    });
}

const supprimerBtn = document.getElementById("supprimer-commande");
if (supprimerBtn) {
    supprimerBtn.addEventListener("click", () => {
        const contexte = lireContexteCaisse();
        if (!contexte || !["modifier-jour", "modifier-habituelle"].includes(contexte.mode)) return;
        const etat = chargerEtat();
        const habituelle = contexte.mode === "modifier-habituelle";
        const liste = habituelle
            ? etat.commandesHabituelles
            : etat.commandesParJour[contexte.cleDate];
        const index = habituelle ? contexte.indexHabituelle : contexte.indexCommande;
        const originale = contexte.commandeExistante;
        const cible = liste?.[index];
        if (!cible || !originale
            || (habituelle && cible.idHabituelle !== originale.idHabituelle)
            || (!habituelle && cible.ordre !== originale.ordre)) {
            alert("Cette commande a changé ou n’existe plus. Revenez au carnet.");
            return;
        }
        const question = habituelle
            ? `Supprimer définitivement la commande habituelle de ${cible.nom} pour toutes ses répétitions ?`
            : `Supprimer définitivement la commande de ${cible.nom} ?`;
        if (!confirm(question)) return;
        liste.splice(index, 1);
        sauvegarderEtat(etat);
        effacerContexteCaisse();
        revenirVersPage();
    });
}

// Initialisation automatique quand caisse.js est chargé sur caisse.html
function initialiserPageCaisse() {
    if (!caisse || application) return;

    const contexte = lireContexteCaisse();

    modeHabituel = Boolean(contexte?.habituelle);
    pageRetour = contexte?.retourUrl || (modeHabituel ? "habituelles.html" : "index.html");

    const commandeExistante = contexte?.commandeExistante || null;
    if (supprimerBtn) {
        supprimerBtn.hidden = !commandeExistante || !["modifier-jour", "modifier-habituelle"].includes(contexte?.mode);
        supprimerBtn.textContent = modeHabituel ? "Supprimer la commande habituelle" : "Supprimer la commande";
    }
    commande = commandeExistante?.produits
        ? commandeExistante.produits.map(produit => ({ ...produit }))
        : [];

    remplirFormulaire(commandeExistante);

    const titre = document.querySelector(".caisse-header h1");
    if (titre) {
        if (modeHabituel) {
            titre.textContent = commandeExistante
                ? "Modifier la commande habituelle"
                : "Nouvelle commande habituelle";
        } else {
            titre.textContent = commandeExistante
                ? "Modifier la commande"
                : "Nouvelle commande";
        }
    }

    if (enregistrerBtn) {
        enregistrerBtn.textContent = commandeExistante
            ? "Enregistrer les modifications"
            : "Enregistrer la commande";
    }

    caisse.classList.remove("cache");
    afficherQuantite();
    afficherCategories();
    afficherRecapitulatif();
}

initialiserPageCaisse();
