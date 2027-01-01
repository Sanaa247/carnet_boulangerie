import { dateDepuisCle, formatDate } from "./store.js";
import { nomProduitAffiche } from "./produits-pain.js";
import { differencesProduits } from "./bilan-envoi.js";

export function lignesBilan(sections) {
    const lignes = ["Carnet de commandes", ""];
    const ajouterCommande = c => {
        lignes.push(`${c.nom}${c.heure ? " · " + c.heure : ""}`);
        for (const p of c.produits) lignes.push(`  ${p.quantite} x ${nomProduitAffiche(p)}`);
        if (c.commentaire) lignes.push("  Note : " + c.commentaire);
        if (c.paye) lignes.push("  Payée");
    };
    for (const section of sections) {
        lignes.push(formatDate.format(dateDepuisCle(section.date)), "");
        const changements = new Map(section.changements.map(c => [c.id, c]));
        // Les commandes actives sont affichées une seule fois.
        for (const c of section.commandes) {
            const changement = section.changements.find(m => m.nouveau === c);
            if (changement?.type === "ajoutee") lignes.push("Commande ajoutée");
            if (changement?.type === "modifiee") {
                const avant = changement.ancien;
                lignes.push(`Commande modifiée : ${c.nom}`);
                if (avant.nom !== c.nom) lignes.push(`  Nom : ${avant.nom} -> ${c.nom}`);
                for (const [cle, libelle] of [["heure", "Heure"], ["telephone", "Téléphone"], ["commentaire", "Note"], ["paye", "Payée"]]) {
                    if (avant[cle] !== c[cle]) {
                        const valeur = v => cle === "paye" ? (v ? "Oui" : "Non") : (v || "-");
                        lignes.push(`  ${libelle} : ${valeur(avant[cle])} -> ${valeur(c[cle])}`);
                    }
                }
                for (const p of differencesProduits(avant.produits, c.produits)) {
                    const statut = [p.produit.misDeCote ? "Mis de côté" : "", p.produit.chezSeb ? "Chez Seb" : ""].filter(Boolean).join(", ");
                    lignes.push(`  ${nomProduitAffiche(p.produit)}${statut ? " (" + statut + ")" : ""} : ${p.avant} -> ${p.apres}`);
                }
                lignes.push("  Contenu actuel");
            }
            ajouterCommande(c);
            lignes.push("");
        }
        for (const m of changements.values()) {
            if (m.type !== "supprimee") continue;
            lignes.push(`Commande de ${m.ancien.nom} supprimée`, "Ancien contenu");
            ajouterCommande(m.ancien);
            lignes.push("");
        }
        if (!section.commandes.length && !section.changements.length) lignes.push("Aucune commande.", "");
    }
    return lignes;
}

// PDF autonome avec police standard Helvetica et encodage WinAnsi.
function winAnsi(texte) {
    const conversions = new Map([["€", 128], ["œ", 156], ["Œ", 140], ["’", 146], ["‘", 145],
        ["“", 147], ["”", 148], ["–", 150], ["—", 151], ["…", 133], ["·", 183]]);
    return Uint8Array.from([...texte].map(c => conversions.get(c) ?? (c.codePointAt(0) <= 255 ? c.charCodeAt(0) : 63)));
}

function couper(ligne, limite = 85) {
    const resultat = [];
    while (ligne.length > limite) {
        let position = ligne.lastIndexOf(" ", limite);
        if (position < limite / 2) position = limite;
        resultat.push(ligne.slice(0, position));
        ligne = "  " + ligne.slice(position).trimStart();
    }
    resultat.push(ligne);
    return resultat;
}

const encoder = new TextEncoder();
const octets = texte => encoder.encode(texte);
function concatener(morceaux) {
    const resultat = new Uint8Array(morceaux.reduce((n, m) => n + m.length, 0));
    let position = 0;
    for (const morceau of morceaux) {
        resultat.set(morceau, position);
        position += morceau.length;
    }
    return resultat;
}
function hexadecimal(octets) {
    return Array.from(octets, n => n.toString(16).padStart(2, "0")).join("");
}

export function creerPdf(lignes) {
    const lignesCoupees = lignes.flatMap(l => couper(String(l)));
    const pages = [];
    for (let i = 0; i < lignesCoupees.length; i += 48) pages.push(lignesCoupees.slice(i, i + 48));
    if (!pages.length) pages.push([]);
    return assemblerPdf(pages, { largeur: 595, hauteur: 842, marge: 40, taille: 11, interligne: 14 });
}

function assemblerPdf(pages, { largeur, hauteur, marge, taille, interligne }) {
    const objets = [];
    objets[1] = octets("<< /Type /Catalog /Pages 2 0 R >>");
    objets[2] = octets(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] >>`);
    objets[3] = octets("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    pages.forEach((page, i) => {
        const numero = 4 + i * 2;
        objets[numero] = octets(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${largeur} ${hauteur}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${numero + 1} 0 R >>`);
        const contenu = concatener([
            octets(`BT /F1 ${taille} Tf ${interligne} TL ${marge} ${hauteur - marge - taille} Td\n`),
            ...page.map(l => octets("<" + hexadecimal(winAnsi(l)) + "> Tj T*\n")),
            octets("ET")
        ]);
        objets[numero + 1] = concatener([octets(`<< /Length ${contenu.length} >>\nstream\n`), contenu, octets("\nendstream")]);
    });
    const morceaux = [octets("%PDF-1.4\n")];
    const positions = [0];
    let positionCourante = morceaux[0].length;
    for (let i = 1; i < objets.length; i++) {
        positions[i] = positionCourante;
        const objet = concatener([octets(`${i} 0 obj\n`), objets[i], octets("\nendobj\n")]);
        morceaux.push(objet);
        positionCourante += objet.length;
    }
    morceaux.push(octets(`xref\n0 ${objets.length}\n0000000000 65535 f \n`
        + positions.slice(1).map(n => String(n).padStart(10, "0") + " 00000 n \n").join("")
        + `trailer\n<< /Size ${objets.length} /Root 1 0 R >>\nstartxref\n${positionCourante}\n%%EOF\n`));
    return concatener(morceaux);
}

// Une page aux dimensions choisies par étiquette.
export function creerPdfEtiquettes(etiquettes, largeurMm = 100, hauteurMm = 60) {
    if (!etiquettes.length || !Number.isFinite(largeurMm) || !Number.isFinite(hauteurMm)
        || largeurMm < 30 || hauteurMm < 20 || largeurMm > 210 || hauteurMm > 297)
        throw new Error("Choisis des dimensions d’étiquette valides en millimètres.");
    const largeur = Math.round(largeurMm * 72 / 25.4);
    const hauteur = Math.round(hauteurMm * 72 / 25.4);
    const marge = 8;
    const textes = etiquettes.map(e => [
        e.nom, `Étiquette ${e.numero}/${e.total}`,
        ...(e.payee ? ["Payée"] : []),
        ...e.produits.map(p => `${p.quantite} × ${p.nom}${p.gout ? " · " + p.gout : ""}`)
    ]);
    let taille = 12;
    let pages;
    for (; taille >= 6; taille--) {
        const colonnes = Math.max(4, Math.floor((largeur - 2 * marge) / (taille * .95)));
        pages = textes.map(lignes => lignes.flatMap(l => couper(String(l), colonnes)));
        if (pages.every(p => p.length * taille * 1.2 <= hauteur - 2 * marge)) break;
    }
    if (taille < 6) throw new Error("Le contenu dépasse les dimensions choisies. Agrandis l’étiquette.");
    return assemblerPdf(pages, { largeur, hauteur, marge, taille, interligne: taille * 1.2 });
}
