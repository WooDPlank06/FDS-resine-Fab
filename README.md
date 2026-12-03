# Armoire de sécurité, espace résine

Page web pour l'armoire de l'espace résine du DeVinci FabLab. On l'ouvre en scannant le QR code ou en approchant un téléphone du tag NFC collé sur l'armoire.

- **Règles de sécurité** de l'espace résine, avec les numéros d'urgence.
- **Contenu de l'armoire** : un cadre par produit. Chaque produit a sa page (dangers, protections, premiers secours, stockage, documents).
- Interface téléphone et ordinateur.
- Toutes les données viennent d'un Google Sheet. Le code ne change pas quand on ajoute un produit.

Adresse prévue : <https://woodplank06.github.io/FDS-resine-Fab/>

## Contenu du dépôt

| Chemin | Rôle |
| --- | --- |
| `index.html`, `style.css`, `app.js` | La page (aucune dépendance, aucun build) |
| `config.js` | Liens des quatre onglets du Google Sheet |
| `data/*.csv` | Données d'exemple, lues tant que `config.js` est vide |
| `data/bundle.js` | Copie des CSV pour ouvrir `index.html` sans serveur |
| `data/armoire-sheet-exemple.xlsx` | À importer dans Google Sheets comme modèle |
| `assets/`, `fonts/` | Logos et polices de la charte (voir les `LISEZMOI.md`) |
| `qr/` | QR code et étiquette à imprimer pour l'adresse ci-dessus |
| `tools/` | Scripts Python pour régénérer les données d'exemple et le QR code |

## Mettre en ligne (GitHub Pages)

1. Déposer ces fichiers à la racine de la branche `main`.
2. Dans le dépôt : **Settings, Pages, Build and deployment**, source **Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Attendre une minute, puis ouvrir l'adresse ci-dessus.

Le dépôt est public : tout ce qui est dans le Sheet publié et dans ce dépôt est lisible par tout le monde. N'y mettez ni mot de passe ni donnée personnelle.

## Brancher le vrai Google Sheet

1. Importer `data/armoire-sheet-exemple.xlsx` dans Google Sheets. Il contient quatre onglets : `configuration`, `regles`, `produits`, `documents`.
2. Pour chaque onglet : **Fichier, Partager, Publier sur le web**, choisir l'onglet, format **CSV (.csv)**, publier, copier le lien.
3. Coller les quatre liens dans `config.js`, dans `sheets`. Un onglet laissé vide lit le fichier du dossier `data/`.
4. Dans l'onglet `configuration`, passer `mode_exemple` à `non` pour retirer le bandeau « exemple ».

Les modifications du Sheet apparaissent après quelques minutes (délai de publication de Google). Si la page affiche « Données indisponibles », vérifier que les liens se terminent par `output=csv` et que chaque onglet est bien publié.

### Colonnes

- `configuration` : paires `cle` / `valeur` (titre, sous-titre, numéros d'urgence, lignes d'urgence, date de vérification, texte du bandeau d'exemple, pied de page).
- `regles` : `ordre`, `categorie`, `niveau` (`obligatoire`, `interdit`, `attention` ou `info`), `titre`, `detail`.
- `produits` : `identifiant` (lettres minuscules, chiffres et tirets, unique), `nom`, `categorie`, `emplacement`, `ouverture` et `expiration` (format `2026-12-31`), `pictos` (codes séparés par `;` parmi `SGH02`, `SGH05`, `SGH07`, `SGH08`, `SGH09`), `epi` (`gants`, `lunettes`, `blouse`, `masque`), `dangers` (phrases séparées par `;`), `premiers_secours` (`Titre|texte` séparés par `;`), `stockage`, `incompatibilites`, `description`.
- `documents` : `produit_id` (l'`identifiant` du produit), `titre`, `type` (FDS, Technique, Consigne…), `lien`. Un `lien` qui commence par `exemple:` affiche un message au lieu d'ouvrir un fichier.

Évitez le caractère `;` à l'intérieur d'un texte : il sert de séparateur.

## Avant de coller l'étiquette sur l'armoire

Les données fournies sont un exemple relevé sur les étiquettes, pas une source officielle.

- Vérifier chaque produit avec sa fiche de données de sécurité (FDS), surtout les produits marqués « à confirmer ».
- Vérifier le numéro du centre antipoison et les consignes de déchets avec l'école.
- Remplacer les liens `exemple:` par les vrais PDF (Drive, ou fichiers du dépôt).
- Garder une version papier des fiches près de l'armoire : un téléphone peut être déchargé ou sans réseau.

## QR code et tag NFC

Le QR code et le tag NFC doivent pointer vers la même adresse. Pour changer l'adresse :

```
pip install -r tools/requirements.txt
python3 tools/make_qr.py "https://adresse-de-la-page/" qr
```

Pour le tag NFC, écrire l'adresse avec l'application NFC Tools, puis verrouiller le tag en écriture.

## Aperçu en local

```
python3 -m http.server 8000
```

Ouvrir <http://localhost:8000>. Ouvrir directement `index.html` fonctionne aussi, avec les données d'exemple de `data/bundle.js`.

## Identité visuelle

Charte DeVinci FabLab : orange, bleu et magenta, mauve en secondaire, panneaux carrés cadrés de filets noirs de 1 px. Le rouge est ajouté pour les dangers et les avertissements.
