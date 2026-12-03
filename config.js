// Où l'application lit ses données.
//
// Pour brancher le vrai Google Sheet : dans Google Sheets, menu Fichier > Partager >
// Publier sur le web, choisissez chaque onglet (configuration, regles, produits,
// documents) au format CSV, puis collez les quatre liens ci-dessous. Un onglet laissé
// vide lit le fichier local du dossier data/ (données d'exemple).
window.ARMOIRE_CONFIG = {
  sheets: {
    configuration: "",
    regles: "",
    produits: "",
    documents: ""
  },
  local: {
    configuration: "data/configuration.csv",
    regles: "data/regles.csv",
    produits: "data/produits.csv",
    documents: "data/documents.csv"
  }
};
