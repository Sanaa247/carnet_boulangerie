# Carnet de boulangerie

## Démarrage

Avec Node.js 24, depuis le dossier du projet :

```sh
node serveur.mjs
```

Ouvrez http://localhost:8080. Le navigateur conserve les commandes dans IndexedDB et les synchronise avec `donnees-locales/etat.json`. Utilisez la même adresse et le même navigateur. Une alerte apparaît si la synchronisation échoue. Sauvegardez régulièrement `donnees-locales/` sur un autre support. Aucune expiration automatique n’est appliquée aux commandes.

## Emballages et tickets

Sur une commande, **Répartir en emballages** permet d’ajouter des emballages et de déplacer un produit entier ou une quantité choisie vers un autre emballage. Les emballages vides sont retirés à l’enregistrement. **Étiquettes** affiche le nom du client, le numéro (1/3, 2/3, 3/3) et le contenu du colis. L’impression utilise le navigateur. La connexion à une imprimante dédiée reste à adapter au modèle choisi.

## Archives et PDF

**Archives et PDF** permet de choisir une date, consulter une archive, imprimer ou enregistrer en PDF via la boîte d’impression du navigateur. Les archives conservent une copie des commandes habituelles de la journée.

### Sauvegarde et restauration

Dans **Archives et PDF → Sauvegarde du carnet**, téléchargez le JSON complet ou
utilisez le partage de l’appareil pour le joindre à un e-mail. Si le partage de
fichiers n’est pas disponible, téléchargez le JSON puis joignez-le manuellement.
L’adresse saisie peut servir à ouvrir un brouillon. Vérifiez l’envoi dans votre
messagerie. Le brouillon texte des commandes ne contient pas la sauvegarde.

Pour récupérer le carnet, choisissez **Restaurer une sauvegarde**, sélectionnez
le JSON complet et vérifiez le résumé. La confirmation remplace les données
locales. Une copie de l’état précédent est proposée au téléchargement avant
le remplacement. Si le serveur Node est actif, le carnet tente aussi de lui
transmettre l’état restauré. Conservez plusieurs copies sur des appareils
distincts. Le rappel quotidien indique le dernier export demandé, sans vérifier
que le fichier a été envoyé ou conservé.

L’iPad reste l’appareil principal. Les données de chaque navigateur sont
indépendantes sur GitHub Pages. Pour passer sur l’ordinateur de secours,
restaurez le dernier JSON complet. Les modifications postérieures à cet export
ne figurent pas dans la copie.

Les étiquettes peuvent être imprimées individuellement depuis leur aperçu.
L’impression utilise la boîte du navigateur. La connexion à une imprimante
d’étiquettes dédiée et les dimensions restent à adapter au modèle choisi.

## Courrier automatique

Configurez un service compatible avec la commande sendmail sur la machine, puis lancez par exemple :

```sh
CARNET_EMAIL=destinataire@example.com \
CARNET_EXPEDITEUR=carnet@example.com \
CARNET_HEURE=19:00 \
CARNET_SENDMAIL=/usr/sbin/sendmail \
node serveur.mjs
```

Le serveur doit rester en marche. L’heure est celle de la machine. À partir de 19 h, il transmet au service courrier un message avec deux pièces jointes :

- Un PDF des commandes d’aujourd’hui jusqu’au même jour de la semaine suivante inclus, hors lundi fermé, et des autres dates modifiées depuis le dernier envoi réussi. Une section correspond à une date.
- Un JSON complet du carnet, incluant commandes, archives, habituelles et répartitions.

Les changements sont comparés à la dernière version envoyée. Une commande modifiée présente les anciennes et nouvelles valeurs. Une commande déjà envoyée puis supprimée apparaît avec son ancien contenu. Une commande créée puis supprimée avant d’avoir figuré dans un e-mail n’apparaît pas comme supprimée.

Dans **Archives et PDF**, l’aperçu est généré depuis les données IndexedDB relues au moment du clic. Le carnet synchronise aussi sa copie serveur et affiche le résultat. Le bouton JSON complet télécharge les données locales. Redémarrez le serveur après une mise à jour du code.

Le premier envoi initialise la référence. Le suivi est conservé dans `donnees-locales/envois.json`. Si le service courrier échoue, le serveur réessaie chaque minute. Sans configuration des adresses, aucun e-mail n’est envoyé. Le bouton de brouillon dans les rapports ouvre la messagerie avec du texte.

## Tests

```sh
for fichier in tests/*.mjs; do node "$fichier"; done
```

## Installation sur tablette avec GitHub Pages

Une version installable hors ligne est construite par `node scripts/construire-pwa.mjs`.
Le dossier `dist/` est généré automatiquement. Le workflow `.github/workflows/pages.yml`
publie uniquement ce dossier sur GitHub Pages à chaque mise à jour de `main`.

Dans GitHub, ouvrez le dépôt, puis **Settings → Pages → Build and deployment → Source**
et choisissez **GitHub Actions**. Dans **Actions**, lancez au besoin
**Publier le carnet sur GitHub Pages → Run workflow** sur `main`.
L’adresse du site apparaît dans **Settings → Pages** après le déploiement.

Sur iPad, ouvrez l’adresse dans Safari, puis **Partager → Ajouter à l’écran d’accueil**.
Sur Android, ouvrez-la dans Chrome, puis **Menu → Installer**. Connectez la tablette
à Internet lors de la première ouverture pour préparer le cache. Vérifiez ensuite
l’ouverture et l’enregistrement d’une commande en mode avion.

Les commandes restent dans le navigateur de la tablette. Publier une nouvelle
version à la même adresse conserve normalement ces données. Quand une mise à jour
est prête, le bouton **Mettre à jour le carnet** permet de l’activer. Exportez
régulièrement le JSON depuis Archives et PDF. Ne publiez pas de données clients
dans le dépôt. GitHub Pages est disponible gratuitement pour les dépôts publics
avec GitHub Free. Vérifiez les conditions de votre offre pour un dépôt privé.

GitHub Pages héberge les fichiers statiques. Le serveur Node et l’envoi automatique
de 19 h ne tournent pas sur cette version. L’impression utilise le navigateur.
