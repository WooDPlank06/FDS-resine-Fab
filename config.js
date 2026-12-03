// Où l'application lit ses données.
//
// Pour brancher le vrai Google Sheet : dans Google Sheets, menu Fichier > Partager >
// Publier sur le web, choisissez chaque onglet (config, rules, items, docs) au format
// CSV, puis collez les quatre liens ci-dessous. Un onglet laissé vide lit le fichier
// local du dossier data/ (données d'exemple).
window.ARMOIRE_CONFIG = {
  sheets: {
    config: "",
    rules: "",
    items: "",
    docs: ""
  },
  local: {
    config: "data/config.csv",
    rules: "data/rules.csv",
    items: "data/items.csv",
    docs: "data/docs.csv"
  }
};
