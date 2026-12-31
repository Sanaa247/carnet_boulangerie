import { chargerEtat, sauvegarderEtat } from "./store.js";
import { identifiantCommande } from "./archives.js";
import { lireRepartition, enregistrerRepartition } from "./split.js";
import { nomProduitAffiche } from "./produits-pain.js";

export function ouvrirRepartition(commande, index, date, apresSauvegarde) {
    const id = identifiantCommande(commande, index);
    const existante = lireRepartition(chargerEtat(), date, id, commande.produits);
    const lignes = existante ? existante.map(l => [...l]) : [commande.produits.map(p => p.quantite)];
    const dialogue = document.createElement("dialog");
    dialogue.className = "repartition-dialogue";
    const titre = document.createElement("h2");
    titre.textContent = "Emballages · " + commande.nom;
    const aide = document.createElement("p");
    aide.textContent = "Déplacez un produit entier ou choisissez la quantité à transférer.";
    const contenu = document.createElement("div");
    const erreur = document.createElement("p");
    erreur.setAttribute("role", "alert");
    const bouton = (texte, action) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = texte;
        b.addEventListener("click", action);
        return b;
    };
    function dessiner() {
        contenu.replaceChildren();
        erreur.textContent = "";
        lignes.forEach((quantites, i) => {
            const bloc = document.createElement("fieldset");
            const legende = document.createElement("legend");
            legende.textContent = `Emballage ${i + 1}/${lignes.length}`;
            bloc.append(legende);
            if (!quantites.some(Boolean)) {
                const vide = document.createElement("p");
                vide.textContent = "Emballage vide";
                bloc.append(vide);
            }
            quantites.forEach((quantite, j) => {
                if (!quantite) return;
                const ligne = document.createElement("div");
                ligne.className = "ligne-transfert";
                const nom = document.createElement("strong");
                nom.textContent = `${quantite} × ${nomProduitAffiche(commande.produits[j])}`;
                ligne.append(nom);
                if (lignes.length > 1) {
                    const destination = document.createElement("select");
                    destination.setAttribute("aria-label", "Emballage de destination");
                    lignes.forEach((_, k) => {
                        if (k === i) return;
                        const option = document.createElement("option");
                        option.value = String(k);
                        option.textContent = `Vers ${k + 1}/${lignes.length}`;
                        destination.append(option);
                    });
                    const nombre = document.createElement("input");
                    nombre.type = "number";
                    nombre.min = "1";
                    nombre.max = String(quantite);
                    nombre.step = "1";
                    nombre.value = String(quantite);
                    nombre.setAttribute("aria-label", "Quantité à déplacer");
                    ligne.append(nombre, destination, bouton("Déplacer", () => {
                        const n = Number(nombre.value);
                        if (!Number.isSafeInteger(n) || n < 1 || n > quantite) {
                            erreur.textContent = "Choisissez une quantité disponible.";
                            return;
                        }
                        lignes[i][j] -= n;
                        lignes[Number(destination.value)][j] += n;
                        dessiner();
                    }));
                }
                bloc.append(ligne);
            });
            if (lignes.length > 1) bloc.append(bouton("Retirer cet emballage", () => {
                const destination = i === 0 ? 1 : 0;
                lignes[i].forEach((n, j) => { lignes[destination][j] += n; });
                lignes.splice(i, 1);
                dessiner();
            }));
            contenu.append(bloc);
        });
    }
    dialogue.append(titre, aide, contenu, erreur,
        bouton("Ajouter un emballage", () => { lignes.push(commande.produits.map(() => 0)); dessiner(); }),
        bouton("Enregistrer", async () => {
            const nonVides = lignes.filter(l => l.some(n => n > 0));
            try {
                const etat = chargerEtat();
                enregistrerRepartition(etat, date, id, commande.produits, nonVides);
                if (!await sauvegarderEtat(etat)) {
                    erreur.textContent = "La répartition n’a pas pu être sauvegardée.";
                    return;
                }
                dialogue.close();
                apresSauvegarde();
            } catch {
                erreur.textContent = "La répartition ne correspond pas à la commande.";
            }
        }),
        bouton("Annuler", () => dialogue.close()));
    dialogue.addEventListener("close", () => dialogue.remove());
    dessiner();
    document.body.append(dialogue);
    dialogue.showModal();
}
