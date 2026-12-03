"""Régénère data/*.csv, data/bundle.js et data/armoire-sheet-exemple.xlsx (données d exemple). Usage : python3 tools/build_data.py ."""
import csv, json, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "."); (OUT / "data").mkdir(parents=True, exist_ok=True)

config = [
 ("titre", "Armoire de sécurité"),
 ("sous_titre", "DeVinci FabLab · Espace résine"),
 ("derniere_verification", "2026-12-03"),
 ("mode_demo", "oui"),
 ("message_demo", "Emplacements d'exemple. Produits relevés sur les étiquettes de l'armoire le 3 décembre 2026."),
 ("numero_secours", "112"),
 ("numero_samu", "15"),
 ("numero_antipoison", "01 40 05 48 48"),
 ("nom_antipoison", "Centre antipoison"),
 ("urgence_1", "Yeux : rincer à l'eau pendant 15 minutes, lentilles retirées."),
 ("urgence_2", "Peau : retirer l'excès au papier, laver à l'eau et au savon. Pas de solvant."),
 ("urgence_3", "Déversement : absorber au papier absorbant, aérer, prévenir le responsable."),
 ("pied_de_page", "Gardez la version papier des fiches de données de sécurité à portée de main."),
]

rules = [
 (1, "Équipement de protection", "obligatoire", "Gants nitrile",
  "Portez des gants nitrile pour toute résine liquide et toute pièce non lavée. Le latex ne protège pas. Changez de gants dès qu'ils sont tachés."),
 (2, "Équipement de protection", "obligatoire", "Lunettes et blouse",
  "Lunettes de protection et blouse à manches longues. Chaussures fermées, pas de short."),
 (3, "Équipement de protection", "interdit", "Résine sur la peau nue",
  "Ne touchez jamais la résine liquide à main nue. En cas de contact, essuyez au papier puis lavez à l'eau et au savon. N'utilisez pas de solvant sur la peau."),
 (4, "Hygiène", "interdit", "Gants tachés hors de la zone",
  "Ne touchez ni poignées, ni clavier, ni téléphone avec des gants tachés de résine."),
 (5, "Hygiène", "interdit", "Ni nourriture ni boisson",
  "Lavez-vous les mains à l'eau et au savon en quittant l'espace résine."),
 (6, "Impression et post-traitement", "attention", "Aérez la pièce",
  "Gardez le capot de l'imprimante fermé pendant l'impression et la pièce ventilée. Quittez la zone si l'odeur devient forte."),
 (7, "Impression et post-traitement", "attention", "Lumière UV",
  "Ne regardez pas la lampe de post-cure. Gardez vos gants tant que la pièce reste collante."),
 (8, "Impression et post-traitement", "attention", "Nettoyage à l'isopropanol",
  "Travaillez dans un bac fermé, loin de toute flamme ou source de chaleur. Les vapeurs sont plus lourdes que l'air et se répandent au sol."),
 (9, "Galvanoplastie", "obligatoire", "Électrolytes de cuivre et de nickel",
  "Gants et lunettes obligatoires. Ces bains contiennent de l'acide sulfurique ou des sels de nickel : ils brûlent la peau et les yeux et sont dangereux pour le milieu aquatique."),
 (10, "Galvanoplastie", "interdit", "Aucun mélange, aucun transvasement",
  "Ne mélangez jamais deux produits. Ne transvasez pas dans un récipient sans étiquette."),
 (11, "Déversement et déchets", "obligatoire", "Déversement",
  "Absorbez avec du papier absorbant, mettez-le dans un sac fermé, aérez et prévenez le responsable. Ne laissez rien couler vers un évier."),
 (12, "Déversement et déchets", "interdit", "Rien à l'évier ni à la poubelle",
  "Résine liquide, solvants usagés, électrolytes et gants tachés ne se jettent pas. Demandez au responsable où les déposer."),
 (13, "Déversement et déchets", "info", "Résine durcie",
  "Une pièce ou un reste entièrement durci sous UV se jette avec les déchets solides, selon les consignes de l'école."),
 (14, "Rangement de l'armoire", "obligatoire", "Rangez après usage",
  "Refermez chaque flacon, remettez-le à sa place, étiquette visible. Gardez les électrolytes corrosifs à l'écart des solvants inflammables."),
 (15, "Rangement de l'armoire", "info", "Date d'ouverture",
  "Écrivez la date d'ouverture sur tout nouveau flacon de résine."),
 (16, "Rangement de l'armoire", "info", "Ne restez pas seul·e",
  "Évitez de manipuler les produits seul·e dans l'espace. Signalez tout flacon abîmé ou toute fuite au responsable."),
]

AID_EYES = "Yeux|Rincer à l'eau pendant 15 minutes en écartant les paupières. Retirer les lentilles si possible."
AID_SKIN = "Peau|Retirer l'excès au papier, laver abondamment à l'eau et au savon. Pas de solvant."
AID_SWALLOW = "Ingestion|Rincer la bouche. Ne pas faire vomir. Appeler le centre antipoison."
AID_AIR = "Inhalation|Sortir à l'air frais et rester au repos. Appeler le 15 si gêne respiratoire."
RESIN_STORE = "Flacon fermé, à l'abri de la poussière et de la lumière directe du soleil, entre 20 et 25 °C."
RESIN_INCOMP = "Acides, bases, oxydants, chaleur."
RESIN_NOTE = "À confirmer sur la FDS : "

items = [
 dict(id="resine-elegoo-abs-grise", nom="Résine ABS-like 3.0 Pro grise", categorie="Résine",
      etagere="Étagère 1 · Résines", emplacement="Gauche",
      quantite=1.4, unite="kg", capacite=2, seuil_bas=0.5, ouverture="", expiration="2028-07-05",
      pictos="GHS07;GHS09", epi="gants;masque;lunettes;blouse",
      dangers="Pictogramme point d'exclamation : irritant ou nocif, voir la FDS;Pictogramme environnement : dangereux pour le milieu aquatique",
      premiers_secours=";".join([AID_SKIN, AID_EYES, AID_SWALLOW]),
      stockage=RESIN_STORE, incompatibilites=RESIN_INCOMP,
      description="ELEGOO, résine photopolymère 405 nm, bidon de 2 kg. Secouer avant usage, gants et masque pour l'utiliser. Production le 6 juillet 2026."),
 dict(id="resine-anycubic-noire", nom="Résine Standard noire", categorie="Résine",
      etagere="Étagère 1 · Résines", emplacement="Centre",
      quantite=0.8, unite="kg", capacite=1, seuil_bas=0.3, ouverture="", expiration="2025-05-05",
      pictos="GHS07;GHS09", epi="gants;masque;lunettes;blouse",
      dangers=RESIN_NOTE + "irritation de la peau et des yeux, allergie cutanée possible, dangereux pour le milieu aquatique",
      premiers_secours=";".join([AID_SKIN, AID_EYES, AID_SWALLOW]),
      stockage=RESIN_STORE, incompatibilites=RESIN_INCOMP,
      description="ANYCUBIC Standard Resin, flacon de 1 kg. Secouer avant usage. Lot RPTHE2306C1101, date \"B.B.\" 2025.05.05 sur l'étiquette."),
 dict(id="resine-standard-blanche", nom="Résine Standard 2.0 blanche", categorie="Résine",
      etagere="Étagère 1 · Résines", emplacement="Droite",
      quantite=0.5, unite="kg", capacite=1, seuil_bas=0.3, ouverture="", expiration="",
      pictos="GHS07;GHS09", epi="gants;masque;lunettes;blouse",
      dangers=RESIN_NOTE + "irritation de la peau et des yeux, allergie cutanée possible, dangereux pour le milieu aquatique",
      premiers_secours=";".join([AID_SKIN, AID_EYES, AID_SWALLOW]),
      stockage=RESIN_STORE, incompatibilites=RESIN_INCOMP,
      description="Résine photopolymère Standard 2.0, blanche. Étiquette abîmée : marque et date limite à relever sur le flacon."),
 dict(id="isopropanol", nom="Alcool isopropylique 99,9 %", categorie="Solvant",
      etagere="Étagère 2 · Solvants et nettoyants", emplacement="Gauche",
      quantite=3.2, unite="L", capacite=5, seuil_bas=1, ouverture="", expiration="2028-09-02",
      pictos="GHS02;GHS07", epi="gants;lunettes",
      dangers="H225 Liquide et vapeurs très inflammables;H319 Provoque une sévère irritation des yeux;H336 Peut provoquer somnolence ou vertiges",
      premiers_secours=";".join([AID_AIR, AID_EYES, "Peau|Laver à l'eau et au savon.", AID_SWALLOW]),
      stockage="Endroit frais et sec, à l'abri des sources de chaleur et de la lumière directe du soleil. Tenir hors de portée des enfants.",
      incompatibilites="Flammes, surfaces chaudes, étincelles. Les vapeurs, plus lourdes que l'air, se répandent au sol et peuvent revenir en flamme.",
      description="Qualité EP / USP, bidon de 5 L (Medilife). CAS 67-63-0. Nettoyage des pièces imprimées. Production le 2 septembre 2026."),
 dict(id="substitut-acetone", nom="Substitut d'acétone", categorie="Solvant",
      etagere="Étagère 2 · Solvants et nettoyants", emplacement="Centre",
      quantite=2, unite="flacons", capacite="", seuil_bas=1, ouverture="", expiration="",
      pictos="GHS07", epi="gants;lunettes",
      dangers="H315 Provoque une irritation cutanée;H319 Provoque une sévère irritation des yeux",
      premiers_secours=";".join([AID_EYES, AID_SKIN, AID_SWALLOW]),
      stockage="Flacon bien fermé, à l'abri de la chaleur.",
      incompatibilites="",
      description="Onyx Biotech, dissolvant non inflammable, flacons de 1 L. Fiche de données de sécurité par QR code sur l'étiquette."),
 dict(id="vhb-surface-cleaner-8986", nom="3M VHB Surface Cleaner 8986", categorie="Solvant",
      etagere="Étagère 2 · Solvants et nettoyants", emplacement="Droite",
      quantite=0.7, unite="L", capacite=1, seuil_bas=0.25, ouverture="", expiration="",
      pictos="GHS02;GHS07", epi="gants;lunettes",
      dangers="H225 Liquide et vapeurs très inflammables;H319 Provoque une sévère irritation des yeux;H336 Peut provoquer somnolence ou vertiges",
      premiers_secours=";".join([AID_AIR, AID_EYES, "Peau|Laver à l'eau et au savon.", AID_SWALLOW]),
      stockage="Flacon fermé, bien ventilé, loin de toute flamme ou source de chaleur.",
      incompatibilites="Flammes, étincelles, surfaces chaudes.",
      description="Nettoyant à base d'alcool pour surfaces avant collage de ruban VHB. Usage industriel."),
 dict(id="nettoyant-vitres", nom="Nettoyant vitres et miroirs", categorie="Nettoyant",
      etagere="Étagère 2 · Solvants et nettoyants", emplacement="Bas",
      quantite=4.5, unite="L", capacite=5, seuil_bas=1, ouverture="", expiration="",
      pictos="", epi="",
      dangers="Aucun pictogramme visible sur l'étiquette. Lire la FDS avant usage.",
      premiers_secours=";".join([AID_EYES, "Peau|Rincer à l'eau.", AID_SWALLOW]),
      stockage="Bidon fermé, hors de portée des enfants.",
      incompatibilites="Ne pas mélanger avec d'autres produits.",
      description="Onyx, bidon de 5 L. À pulvériser puis essuyer."),
 dict(id="electrolyte-cuivre", nom="Électrolyte de cuivre brillant", categorie="Électrolyte",
      etagere="Étagère 3 · Galvanoplastie et divers", emplacement="Gauche",
      quantite=900, unite="mL", capacite=1000, seuil_bas=250, ouverture="", expiration="",
      pictos="GHS05;GHS09", epi="gants;lunettes;blouse",
      dangers="Provoque de graves brûlures de la peau et de graves lésions des yeux;Très toxique pour les organismes aquatiques, effets néfastes à long terme;Contient du sulfate de cuivre et de l'acide sulfurique",
      premiers_secours=";".join([
        "Peau|Retirer les vêtements contaminés. Rincer la peau à l'eau abondamment.",
        "Yeux|Rincer avec précaution à l'eau pendant plusieurs minutes. Retirer les lentilles si possible. Appeler immédiatement le centre antipoison ou un médecin.",
        "Ingestion|Rincer la bouche. Ne pas faire vomir.",
        "Inhalation|Sortir à l'air frais. Appeler le centre antipoison en cas de malaise."]),
      stockage="Flacon d'origine bien fermé, hors de portée des enfants. Ne pas respirer les poussières, vapeurs ou aérosols.",
      incompatibilites="Bases, solvants inflammables, autres électrolytes.",
      description="Dr. Galva, bain de cuivre acide, 1000 mL, article 1043-100. Gants et lunettes de protection."),
 dict(id="free-nickel", nom="Free-Nickel, électrolyte de nickel", categorie="Électrolyte",
      etagere="Étagère 3 · Galvanoplastie et divers", emplacement="Droite",
      quantite=1000, unite="mL", capacite=1000, seuil_bas=250, ouverture="", expiration="",
      pictos="GHS05;GHS07", epi="gants;lunettes;blouse",
      dangers="Provoque une irritation cutanée;Provoque de graves lésions des yeux;Dangereux pour les organismes aquatiques, effets néfastes à long terme;Contient des sels de nickel (sulfate, dichlorure, sulfamate)",
      premiers_secours=";".join([
        "Peau|Laver abondamment à l'eau et au savon. Consulter si l'irritation persiste.",
        "Yeux|Rincer avec précaution à l'eau pendant plusieurs minutes. Retirer les lentilles si possible. Appeler immédiatement le centre antipoison ou un médecin.",
        "Ingestion|Rincer la bouche. Appeler le centre antipoison."]),
      stockage="Flacon d'origine bien fermé, hors de portée des enfants. Ne pas respirer les vapeurs ou aérosols.",
      incompatibilites="Bases, solvants inflammables, autres électrolytes.",
      description="Dr. Galva, bain de nickel brillant, 1000 mL, article 1042-100. Gants et lunettes de protection."),
 dict(id="huile-compresseur", nom="Huile de compresseur", categorie="Huile",
      etagere="Étagère 3 · Galvanoplastie et divers", emplacement="Bas",
      quantite=1, unite="L", capacite=2, seuil_bas=0.5, ouverture="", expiration="",
      pictos="", epi="gants",
      dangers="Non relevé sur une étiquette. Lire la FDS du fabricant avant usage.",
      premiers_secours=";".join(["Peau|Laver à l'eau et au savon.", AID_EYES, AID_SWALLOW]),
      stockage="Bidon bien fermé, à l'écart des sources de chaleur.",
      incompatibilites="Flammes, oxydants forts.",
      description="Huile variée pour compresseur. Marque et grade à relever sur le bidon."),
 dict(id="eau-demineralisee", nom="Eau déminéralisée", categorie="Eau",
      etagere="Étagère 3 · Galvanoplastie et divers", emplacement="Sol",
      quantite=3, unite="L", capacite=5, seuil_bas=1, ouverture="", expiration="",
      pictos="", epi="",
      dangers="Aucun danger. Ne pas boire.",
      premiers_secours="",
      stockage="Bidon bien fermé, à l'abri de la lumière.",
      incompatibilites="",
      description="Eau déminéralisée."),
]

docs = []
def add(i, t, ty, u): docs.append(dict(item_id=i, titre=t, type=ty, url=u))
for it in items:
    i = it["id"]
    if i == "eau-demineralisee": continue
    if i == "vhb-surface-cleaner-8986":
        add(i, "Fiche de données de sécurité (3M, anglais)", "FDS", "https://www.farnell.com/datasheets/3198677.pdf")
        add(i, "Consignes d'utilisation du club", "Consigne", f"demo:consigne-{i}")
        continue
    add(i, "Fiche de données de sécurité", "FDS", f"demo:fds-{i}")
    if it["categorie"] == "Résine":
        add(i, "Fiche technique fabricant", "Technique", f"demo:tds-{i}")
    add(i, "Consignes d'utilisation du club", "Consigne", f"demo:consigne-{i}")

tabs = {
  "config": (["cle", "valeur"], [dict(cle=k, valeur=v) for k, v in config]),
  "rules": (["ordre", "categorie", "niveau", "titre", "detail"],
            [dict(ordre=a, categorie=b, niveau=c, titre=d, detail=e) for a, b, c, d, e in rules]),
  "items": (["id","nom","categorie","etagere","emplacement",
             "ouverture","expiration","pictos","epi","dangers","premiers_secours","stockage",
             "incompatibilites","description"], items),
  "docs": (["item_id", "titre", "type", "url"], docs),
}

bundle = {}
for name, (cols, rows) in tabs.items():
    with open(OUT / "data" / f"{name}.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore"); w.writeheader(); w.writerows(rows)
    bundle[name] = [{c: ("" if r.get(c) is None else str(r.get(c))) for c in cols} for r in rows]

(OUT / "data" / "bundle.js").write_text(
    "// Copie des CSV pour ouvrir index.html sans serveur. Régénérée par build_data.py.\n"
    "window.ARMOIRE_BUNDLE = " + json.dumps(bundle, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")

wb = Workbook(); wb.remove(wb.active)
head_fill = PatternFill("solid", fgColor="000000")
for name, (cols, rows) in tabs.items():
    ws = wb.create_sheet(name); ws.append(cols)
    for r in rows: ws.append([r.get(c) for c in cols])
    for c in ws[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = head_fill
    ws.freeze_panes = "A2"
    for idx, col in enumerate(cols, 1):
        ws.column_dimensions[get_column_letter(idx)].width = min(60, max(len(col), *(len(str(r.get(col, ""))) for r in rows)) + 2)
        for row in ws.iter_rows(min_row=2, min_col=idx, max_col=idx):
            for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
wb.save(OUT / "data" / "armoire-sheet-exemple.xlsx")
print("ok", {k: len(v[1]) for k, v in tabs.items()})
