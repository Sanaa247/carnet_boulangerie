import { creerPdf, lignesBilan } from "./pdf-bilan.js";

function base64(buffer) {
    return buffer.toString("base64").match(/.{1,76}/g)?.join("\r\n") || "";
}

export function creerCourrier({ destinataire, expediteur, date, sections, etat }) {
    if (/[\r\n]/.test(destinataire + expediteur)) throw new Error("Adresse e-mail invalide.");
    const frontiere = "carnet_" + date.replaceAll("-", "_");
    const pdf = creerPdf(lignesBilan(sections));
    const json = Buffer.from(JSON.stringify(etat, null, 2), "utf8");
    const partie = (type, nom, contenu) => [
        "--" + frontiere,
        `Content-Type: ${type}; name="${nom}"`,
        "Content-Transfer-Encoding: base64",
        `Content-Disposition: attachment; filename="${nom}"`,
        "", base64(Buffer.from(contenu))
    ].join("\r\n");
    return [
        `From: ${expediteur}`, `To: ${destinataire}`,
        `Subject: Carnet de commandes - ${date}`,
        "MIME-Version: 1.0",
        `Content-Type: multipart/mixed; boundary="${frontiere}"`, "",
        "--" + frontiere,
        "Content-Type: text/plain; charset=UTF-8",
        "Content-Transfer-Encoding: base64", "",
        base64(Buffer.from("Vous trouverez le bilan des commandes et la sauvegarde complète en pièces jointes.")),
        partie("application/pdf", `commandes-${date}.pdf`, pdf),
        partie("application/json", `sauvegarde-${date}.json`, json),
        "--" + frontiere + "--", ""
    ].join("\r\n");
}
