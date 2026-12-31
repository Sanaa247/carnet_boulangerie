import { grouperInventaire } from "./inventaire-groupes.js?v=saveurs2";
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

    const groupes = grouperInventaire([...habituellesActives, ...commandesNormales]);
    if (groupes.length === 0) {
        const vide = document.createElement("div");
        vide.className = "row";
        vide.textContent = "Aucun produit commandé pour cette journée.";
        listeInventaireEl.append(vide);
        return;
    }

    groupes.forEach(({ categorie, produits }) => {
        const section = document.createElement("section");
        section.className = "habituelles-jour";
        const titre = document.createElement("h2");
        titre.textContent = categorie;
        section.append(titre);
        produits.forEach(([nom, quantite]) => {
            const ligne = document.createElement("div");
            ligne.className = "row inventaire-ligne";
            const label = document.createElement("span");
            label.textContent = nom;
            const qte = document.createElement("strong");
            qte.textContent = quantite;
            ligne.append(label, qte);
            section.append(ligne);
        });
        listeInventaireEl.append(section);
    });
}

afficherInventaire();
