import { nomProduitAffiche } from "./produits-pain.js";
import { chargerEtat, formatDate, dateDepuisCle } from "./store.js";

const inventaireDateEl = document.getElementById("inventaire-date");
const listeInventaireEl = document.getElementById("liste-inventaire");

function afficherInventaire() {
    const etat = chargerEtat();
    const dateCourante = dateDepuisCle(etat.dateCle);
    const cleDate = etat.dateCle;
    const jourSemaine = dateCourante.getDay();

    inventaireDateEl.textContent = formatDate.format(dateCourante);
    listeInventaireEl.replaceChildren();

    const commandesNormales = etat.commandesParJour[cleDate] || [];
    const annulees = etat.annulationsHabituelles[cleDate] || [];
    const habituellesActives = etat.commandesHabituelles.filter(
        c => c.jourSemaine === jourSemaine && !annulees.includes(c.idHabituelle)
    );

    const totaux = {};
    [...habituellesActives, ...commandesNormales].forEach(commande => {
        commande.produits.forEach(produit => {
            const nom = nomProduitAffiche(produit);
            if (!totaux[nom]) totaux[nom] = 0;
            totaux[nom] += produit.quantite;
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

afficherInventaire();
