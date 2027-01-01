import { readdir, readFile, writeFile, mkdir, rm, copyFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";

const racine = process.cwd();
const sortie = path.join(racine, "dist");
await rm(sortie, { recursive: true, force: true });
await mkdir(sortie, { recursive: true });
const fichiers = [];
for (const nom of await readdir(racine)) {
    if (nom.endsWith(".html")) fichiers.push(nom);
}
async function recenser(dossier) {
    for (const entree of await readdir(path.join(racine, dossier), { withFileTypes: true })) {
        const nom = path.posix.join(dossier, entree.name);
        if (entree.isDirectory()) await recenser(nom);
        else if (!entree.name.startsWith(".")) fichiers.push(nom);
    }
}
for (const dossier of ["css", "js"]) await recenser(dossier);
// Git ne conserve pas les dossiers vides. Les assets sont facultatifs.
try {
    await recenser("assets");
} catch (e) {
    if (e.code !== "ENOENT" || e.path !== path.join(racine, "assets")) throw e;
}
fichiers.sort();
for (const nom of fichiers) {
    const destination = path.join(sortie, nom);
    await mkdir(path.dirname(destination), { recursive: true });
    if (nom.endsWith(".html")) {
        const html = await readFile(path.join(racine, nom), "utf8");
        await writeFile(destination, html.replace("</head>", `    <link rel="manifest" href="./manifest.webmanifest">
    <meta name="theme-color" content="#5B1E2D">
    <link rel="apple-touch-icon" href="./icone-192.png">
    <script type="module" src="./js/pwa.js"></script>
</head>`));
    } else await copyFile(path.join(racine, nom), destination);
}

// Icônes PNG locales du carnet, sans dépendance de construction.
function crc32(buf) {
    let c = 0xffffffff;
    for (const octet of buf) {
        c ^= octet;
        for (let k = 0; k < 8; k++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
}
function bloc(type, donnees) {
    const nom = Buffer.from(type);
    const taille = Buffer.alloc(4);
    taille.writeUInt32BE(donnees.length);
    const somme = Buffer.alloc(4);
    somme.writeUInt32BE(crc32(Buffer.concat([nom, donnees])));
    return Buffer.concat([taille, nom, donnees, somme]);
}
function icone(taille) {
    const pixels = Buffer.alloc((taille * 4 + 1) * taille);
    for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) {
        const px = (x / taille - .5) * 172, py = (y / taille - .5) * 172;
        const angle = 38 * Math.PI / 180;
        const u = px * Math.cos(angle) - py * Math.sin(angle);
        const v = px * Math.sin(angle) + py * Math.cos(angle);
        const pain = Math.abs(u) < 70 && (Math.max(0, Math.abs(u) - 48) / 22) ** 2 + (v / 15) ** 2 < 1;
        const entaille = pain && [-42, -21, 0, 21, 42].some(a =>
            v > -9 && v < 9 && Math.abs(u - a - v * .65) < 2.7);
        const couleur = pain && !entaille ? [233, 184, 109] : [91, 30, 45];
        const i = y * (taille * 4 + 1) + 1 + x * 4;
        pixels.set([...couleur, 255], i);
    }
    const entete = Buffer.alloc(13);
    entete.writeUInt32BE(taille, 0);
    entete.writeUInt32BE(taille, 4);
    entete[8] = 8; entete[9] = 6;
    return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), bloc("IHDR", entete),
        bloc("IDAT", deflateSync(pixels)), bloc("IEND", Buffer.alloc(0))]);
}
for (const taille of [192, 512]) await writeFile(path.join(sortie, `icone-${taille}.png`), icone(taille));
const manifest = {
    name: "Carnet Jacquet", short_name: "Carnet Jacquet", lang: "fr",
    start_url: "./index.html", scope: "./", display: "standalone",
    background_color: "#F5EFE6", theme_color: "#5B1E2D",
    icons: [192, 512].map(n => ({ src: `./icone-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose: "any" }))
};
await writeFile(path.join(sortie, "manifest.webmanifest"), JSON.stringify(manifest, null, 2));
const ressources = [...fichiers, "manifest.webmanifest", "icone-192.png", "icone-512.png"];
const empreinte = createHash("sha256");
for (const nom of ressources) empreinte.update(await readFile(path.join(sortie, nom)));
const modele = await readFile(path.join(racine, "scripts", "sw-modele.js"), "utf8");
empreinte.update(modele);
const version = empreinte.digest("hex").slice(0, 16);
await writeFile(path.join(sortie, "sw.js"), modele
    .replace("__VERSION__", version).replace("__RESSOURCES__", JSON.stringify(ressources)));
console.log(`PWA construite dans dist/ (${ressources.length} fichiers, version ${version}).`);
