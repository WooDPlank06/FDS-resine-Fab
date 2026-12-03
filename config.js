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
    configuration: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ4hpk2uUDJsrz5BQHjZwgfK6sKV-p8aVJo36Crg7Zop5wJOQgkXPbYzDInL2-7TmrdpkRCnXl_kZjE/pub?gid=0&single=true&output=csv",
    regles: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ4hpk2uUDJsrz5BQHjZwgfK6sKV-p8aVJo36Crg7Zop5wJOQgkXPbYzDInL2-7TmrdpkRCnXl_kZjE/pub?gid=101&single=true&output=csv",
    produits: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ4hpk2uUDJsrz5BQHjZwgfK6sKV-p8aVJo36Crg7Zop5wJOQgkXPbYzDInL2-7TmrdpkRCnXl_kZjE/pub?gid=102&single=true&output=csv",
    documents: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ4hpk2uUDJsrz5BQHjZwgfK6sKV-p8aVJo36Crg7Zop5wJOQgkXPbYzDInL2-7TmrdpkRCnXl_kZjE/pub?gid=103&single=true&output=csv"
  }
};
