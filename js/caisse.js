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
const commentaireEl = document.getElementById("client-commentaire");
const annulerBtn = document.getElementById("annuler-commande");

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

// N'autoriser que les chiffres dans le téléphone
if (telEl) {
    telEl.addEventListener("input", () => {
        telEl.value = telEl.value.replace(/\D/g, "");
    });
}

// Convertit "7h", "6h30", "06:30", "7.30" en "HH:MM" pour le tri
function normaliserHeure(valeur) {
    const propre = valeur.trim().toLowerCase().replace(/\s+/g, "");
    if (!propre) return "";

    const match = propre.match(/^(\d{1,2})(?:[h:.](\d{1,2}))?$/);
    if (!match) return "";

    const heures = Number(match[1]);
    const minutes = match[2] ? Number(match[2]) : 0;

    if (heures > 23 || minutes > 59) return "";

    return `${String(heures).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function reinitialiserErreurNom() {
    if (nomEl) nomEl.classList.remove("input-erreur");
    if (nomErreurEl) nomErreurEl.textContent = "";
}

if (nomEl) {
    nomEl.addEventListener("input", reinitialiserErreurNom);
}

// Ouvrir la caisse
export function ouvrirCaisse(callback) {
    commande = [];
    quantiteSaisie = "";
    enregistrerCommande = callback;

    if (nomEl) nomEl.value = "";
    if (telEl) telEl.value = "";
    if (heureHEl) heureHEl.value = "";
    if (heureMEl) heureMEl.value = "00";
    if (commentaireEl) commentaireEl.value = "";
    reinitialiserErreurNom();

    application.classList.add("cache");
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
    application.classList.remove("cache");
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
        commande.push({ nom: nom, quantite: quantite });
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

        const texte = document.createElement("span");
        texte.textContent = `${produit.quantite} × ${produit.nom}`;

        const supprimer = document.createElement("button");
        supprimer.type = "button";
        supprimer.textContent = "✕";
        supprimer.setAttribute("aria-label", `Supprimer ${produit.nom}`);

        supprimer.addEventListener("click", () => {
            commande = commande.filter(p => p !== produit);
            afficherRecapitulatif();
        });

        ligne.append(texte, supprimer);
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

// Enregistrer la commande (un seul listener)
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

    if (enregistrerCommande) {
        enregistrerCommande({
            nom: nom,
            telephone: telEl ? telEl.value.trim() : "",
            heure: heureTri,
            heureAffichage,
            commentaire: commentaireEl ? commentaireEl.value.trim() : "",
            produits: commande.map(produit => ({ ...produit })),
            ordre: Date.now()
        });
    }

    caisse.classList.add("cache");
    application.classList.remove("cache");
});
