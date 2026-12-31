export function telechargerArchive(archive) {
    const blob = new Blob([JSON.stringify(archive, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = `commandes-${archive.date}.json`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
