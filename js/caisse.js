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

// Produits provisoires, à personnaliser plus tard
const catalogue = {
    "Pains": [
        "Pain blanc",
        "Pain gris",
        "Baguette"
    ],

    "Viennoiseries": [
        "Croissant",
        "Couque choco",
        "Croissant amandes",
        "Couque raisin",
        "Croissant fraise",
        "Brioche nature",
        "Croissant abricot",
        "Brioche raisin",
        "Croissant creme",
        "Brioche choco",
        "Croissant caramel",
        "Noeud"
    ],

    "Pâtisseries": [
        "Éclair",
        "Tartelette",
        "Merveilleux"
    ]
};

let commande = [];
let quantiteSaisie = "";
let enregistrerCommande = null;
let elementRetour = application;
let modeHabituel = false;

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
    produitEnCoursStatut = produit;
    modalStatutProduitEl.textContent = `${produit.quantite} × ${produit.nom}`;
    modalMisDeCoteEl.checked = produit.misDeCote || false;
    modalChezSebEl.checked = produit.chezSeb || false;
    modalStatutEl.classList.remove("cache");
}

// Fermer et enregistrer la petite fenêtre de statut
modalStatutValiderBtn.addEventListener("click", () => {
    if (produitEnCoursStatut) {
        produitEnCoursStatut.misDeCote = modalMisDeCoteEl.checked;
        produitEnCoursStatut.chezSeb = modalChezSebEl.checked;
        produitEnCoursStatut = null;
        afficherRecapitulatif();
    }
    modalStatutEl.classList.add("cache");
});

// Ouvrir la caisse
export function ouvrirCaisse(callback, commandeExistante = null, options = {}) {

    modeHabituel = options.habituelle || false;
    elementRetour = options.retourVers || application;

    commande = commandeExistante
        ? commandeExistante.produits.map(produit => ({ ...produit }))
        : [];

    quantiteSaisie = "";
    enregistrerCommande = callback;

    if (nomEl) {
        nomEl.value = commandeExistante?.nom || "";
    }

    if (telEl) {
        telEl.value = commandeExistante?.telephone || "";
    }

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
        if (modeHabituel) {
            champJourHabituelEl.classList.remove("cache");
        } else {
            champJourHabituelEl.classList.add("cache");
        }
    }

    if (jourHabituelEl) {
        if (commandeExistante && commandeExistante.jourSemaine !== undefined) {
            jourHabituelEl.value = String(commandeExistante.jourSemaine);
        } else {
            jourHabituelEl.value = "2";
        }
    }

    if (payeEl) {
        payeEl.checked = commandeExistante?.paye || false;
    }

    if (commentaireEl) {
        commentaireEl.value = commandeExistante?.commentaire || "";
    }

    reinitialiserErreurNom();

    // Adapter le titre et le bouton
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

    application.classList.add("cache");
    if (elementRetour) elementRetour.classList.add("cache");
    caisse.classList.remove("cache");

    afficherQuantite();
    afficherCategories();
    afficherRecapitulatif();
}

// Fermer la caisse
function fermerCaisse() {
    if (commande.length > 0) {
        const confirmation = confirm(
            "Abandonner cette commande sans l'enregistrer ?"
        );
        if (!confirmation) return;
    }

    caisse.classList.add("cache");
    modalStatutEl.classList.add("cache");
    if (elementRetour) elementRetour.classList.remove("cache");
}

// Afficher les catégories
function afficherCategories() {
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
    produitsEl.replaceChildren();

    catalogue[categorie].forEach(nom => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = nom;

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

    const produitExistant = commande.find(produit => produit.nom === nom);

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
    recapitulatifEl.replaceChildren();

    commande.forEach(produit => {

        const ligne = document.createElement("div");
        ligne.className = "recap-ligne";

        // Informations du produit + points colorés
        const informations = document.createElement("div");
        informations.className = "recap-produit";

        const texte = document.createElement("span");
        texte.textContent = `${produit.quantite} × ${produit.nom}`;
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

        // Actions à droite : bouton discret statut + supprimer
        const actions = document.createElement("div");
        actions.className = "recap-actions";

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
        supprimer.setAttribute(
            "aria-label",
            `Supprimer ${produit.nom}`
        );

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
document.getElementById("effacer-quantite").addEventListener("click", () => {
    quantiteSaisie = "";
    afficherQuantite();
});

// Corriger le dernier chiffre
document.getElementById("corriger-quantite").addEventListener("click", () => {
    quantiteSaisie = quantiteSaisie.slice(0, -1);
    afficherQuantite();
});

// Boutons fermer / annuler
document.getElementById("fermer-caisse").addEventListener("click", fermerCaisse);
if (annulerBtn) {
    annulerBtn.addEventListener("click", fermerCaisse);
}

// Enregistrer la commande
document.getElementById("enregistrer-commande").addEventListener("click", () => {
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
    }

    caisse.classList.add("cache");
    modalStatutEl.classList.add("cache");
    if (elementRetour) elementRetour.classList.remove("cache");
});
