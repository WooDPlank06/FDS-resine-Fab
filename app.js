(function () {
  "use strict";

  /* ---------- Données ---------- */

  var CFG = window.ARMOIRE_CONFIG;
  var DATA = { config: {}, rules: [], items: [], docs: [] };

  function parseCSV(text) {
    text = text.replace(/^﻿/, "");
    var rows = [], row = [], cell = "", q = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = ""; rows.push(row); row = [];
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
    if (!rows.length) return [];
    var head = rows[0].map(function (h) { return h.trim(); });
    return rows.slice(1).map(function (r) {
      var o = {};
      head.forEach(function (h, k) { o[h] = (r[k] || "").trim(); });
      return o;
    });
  }

  function loadTab(name) {
    var url = (CFG.sheets && CFG.sheets[name]) || CFG.local[name];
    return fetch(url, { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(parseCSV)
      .catch(function (err) {
        if (window.ARMOIRE_BUNDLE && window.ARMOIRE_BUNDLE[name] && !(CFG.sheets && CFG.sheets[name])) {
          return window.ARMOIRE_BUNDLE[name];
        }
        throw err;
      });
  }

  function loadAll() {
    return Promise.all(["config", "rules", "items", "docs"].map(loadTab)).then(function (t) {
      t[0].forEach(function (r) { DATA.config[r.cle] = r.valeur; });
      DATA.rules = t[1].sort(function (a, b) { return num(a.ordre) - num(b.ordre); });
      DATA.items = t[2].filter(function (r) { return r.id; });
      DATA.docs = t[3];
    });
  }

  /* ---------- Utilitaires ---------- */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) { return parseFloat(String(v).replace(",", ".")); }
  function fmtNum(n) { return n.toLocaleString("fr-FR", { maximumFractionDigits: 2 }); }
  function list(s) { return s ? s.split(";").map(function (x) { return x.trim(); }).filter(Boolean) : []; }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }
  function daysUntil(iso) {
    var d = new Date(iso + "T00:00:00"), t = new Date();
    t.setHours(0, 0, 0, 0);
    return Math.round((d - t) / 86400000);
  }
  function groupBy(arr, key) {
    var order = [], map = {};
    arr.forEach(function (x) {
      if (!map[x[key]]) { map[x[key]] = []; order.push(x[key]); }
      map[x[key]].push(x);
    });
    return order.map(function (k) { return { key: k, items: map[k] }; });
  }

  /* ---------- Icônes ---------- */

  var GHS = {
    GHS02: { label: "Inflammable", g: '<path d="M12 2.5c.6 3.3 4.7 5.2 4.7 9.9A4.7 4.7 0 0 1 12 17.2a4.7 4.7 0 0 1-4.7-4.8c0-2 1-3.3 2-4.4.2 1.5.9 2.4 1.8 2.8C11 8.2 11.2 5.2 12 2.5z"/><rect x="7" y="19" width="10" height="2" rx="1"/>' },
    GHS05: { label: "Corrosif", g: '<path d="M3 4.4l4.4-1.9 1.6 3.9-4.4 1.9z"/><path d="M15 2.5l4.4 1.9-1.6 3.9L13.4 6.4z"/><path d="M7 10.2c.8 1.2 1.5 2.1 1.5 3a1.5 1.5 0 0 1-3 0c0-.9.7-1.8 1.5-3z"/><path d="M17 10.2c.8 1.2 1.5 2.1 1.5 3a1.5 1.5 0 0 1-3 0c0-.9.7-1.8 1.5-3z"/><path d="M2.5 17h8.5l1 2.5H3.5z"/><path d="M13.5 15.5h8V19h-8z"/>' },
    GHS07: { label: "Irritant, nocif", g: '<rect x="10.4" y="3" width="3.2" height="11.5" rx="1.4"/><circle cx="12" cy="19.2" r="2"/>' },
    GHS08: { label: "Danger pour la santé", g: '<circle cx="9" cy="5.6" r="2.6"/><path d="M4 21v-7c0-3 2-5 5-5s5 2 5 5v7z"/><path d="M17.8 8.5l1 2.4 2.6.3-2 1.7.6 2.6-2.2-1.4-2.2 1.4.6-2.6-2-1.7 2.6-.3z"/>' },
    GHS09: { label: "Danger pour l'environnement", g: '<path d="M7.5 12.5h-4l4-6h-2l4.5-4.5 4.5 4.5h-2l4 6z"/><rect x="6.7" y="12.5" width="1.6" height="4"/><path d="M10 20c2-2.2 5-2.2 7 0-2 2.2-5 2.2-7 0zM17 20l2.8-2v4z"/>' }
  };

  function ghsIcon(code, size) {
    var p = GHS[code];
    if (!p) return "";
    return '<svg class="ghs" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" role="img" aria-label="' + esc(p.label) + '">' +
      '<path d="M24 2.5L45.5 24 24 45.5 2.5 24z" style="fill:#fff;stroke:#c8201a;stroke-width:4.5;stroke-linejoin:round"/>' +
      '<g transform="translate(12 12)" style="fill:#14201c">' + p.g + "</g></svg>";
  }

  var EPI_LABEL = { gants: "Gants nitrile", lunettes: "Lunettes", blouse: "Blouse", masque: "Masque" };
  function epiChip(code) { return '<li class="epi">' + esc(EPI_LABEL[code] || code) + "</li>"; }

  var LEVEL = { obligatoire: "Obligatoire", interdit: "Interdit", attention: "Attention", info: "Bon à savoir" };
  function levelTag(l) { return '<span class="tag t-' + (LEVEL[l] ? l : "info") + '">' + (LEVEL[l] || LEVEL.info) + "</span>"; }

  /* ---------- Blocs ---------- */

  function logoHTML() {
    return '<img class="logo" src="assets/devinci-fablab-logo-principal.svg" alt="DeVinci FabLab" onerror="this.remove()">';
  }
  function brandHTML() {
    var c = DATA.config;
    return '<div><p class="brand-kicker">' + esc(c.sous_titre || "") + '</p><p class="brand-title">' + esc(c.titre || "Armoire de sécurité") + "</p></div>";
  }

  function emergencyHTML() {
    var c = DATA.config;
    var lines = ["urgence_1", "urgence_2", "urgence_3"].map(function (k) { return c[k]; }).filter(Boolean);
    function tile(n, lbl) {
      if (!n) return "";
      return '<a class="call" href="tel:' + esc(n.replace(/\s/g, "")) + '"><b>' + esc(n) + "</b><span>" + esc(lbl) + "</span></a>";
    }
    return '<section class="sos" id="urgence" aria-labelledby="sos-h"><h2 id="sos-h">En cas d\'urgence</h2><div class="sos-body">' +
      '<div class="calls">' + tile(c.numero_secours, "Secours") + tile(c.numero_samu, "SAMU") + tile(c.numero_antipoison, c.nom_antipoison || "Antipoison") + "</div>" +
      (lines.length ? "<ul>" + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") + "</div></section>";
  }

  function hero(eyebrow, word, sub) {
    return '<div class="hero"><div class="hero-main"><p class="eyebrow">' + esc(eyebrow) + '</p><h1 class="accent">' + esc(word) + "</h1>" +
      '<p class="sub">' + esc(sub) + '</p></div><div class="swatches" aria-hidden="true"><i class="o"></i><i class="b"></i><i class="m"></i><i class="mv"></i></div></div>';
  }

  function demoBanner() {
    return DATA.config.mode_demo === "oui"
      ? '<p class="demo">' + esc(DATA.config.message_demo || "Données d'exemple. Remplacez-les dans le Google Sheet.") + "</p>" : "";
  }

  function footerHTML() {
    var c = DATA.config, bits = [];
    if (c.derniere_verification) bits.push("Inventaire vérifié le " + esc(fmtDate(c.derniere_verification)) + ".");
    if (c.pied_de_page) bits.push(esc(c.pied_de_page));
    return bits.length ? '<footer class="foot">' + bits.join(" ") + "</footer>" : "";
  }

  /* ---------- Pages ---------- */

  function viewRules() {
    var groups = groupBy(DATA.rules, "categorie");
    return demoBanner() +
      hero(DATA.config.sous_titre || "", "Sécurité", "Règles de l'espace résine, à lire avant de toucher un produit.") +
      emergencyHTML() +
      '<div class="groups">' + groups.map(function (g) {
        return '<section class="panel"><h2>' + esc(g.key) + '</h2><ul class="pad">' + g.items.map(function (r) {
          return '<li class="rule">' + levelTag(r.niveau) + "<h3>" + esc(r.titre) + "</h3><p>" + esc(r.detail) + "</p></li>";
        }).join("") + "</ul></section>";
      }).join("") + "</div>" + footerHTML();
  }

  function pictosMini(it) {
    return list(it.pictos).map(function (c) { return ghsIcon(c, 26); }).join("");
  }

  function viewStock() {
    return demoBanner() +
      hero(DATA.config.titre || "", "Armoire", DATA.items.length + " produits. Touchez un produit pour ses consignes et ses fiches.") +
      '<label class="search"><span class="sr">Rechercher un produit</span><input id="q" type="search" placeholder="Rechercher un produit" autocomplete="off"></label>' +
      '<ul class="boxes" id="stock-list">' + DATA.items.map(function (it) {
        var n = list(it.pictos).length;
        return '<li data-q="' + esc((it.nom + " " + it.categorie).toLowerCase()) + '">' +
          '<a class="box" href="#item-' + esc(it.id) + '"><span class="eyebrow">' + esc(it.categorie) + "</span>" +
          '<span class="box-name">' + esc(it.nom) + "</span>" +
          '<span class="box-foot">' + (n ? '<span class="box-pics">' + pictosMini(it) + "</span>" : '<span class="box-none">Aucun pictogramme</span>') + "</span></a></li>";
      }).join("") + '</ul><p class="empty" id="empty" hidden>Aucun produit ne correspond à cette recherche.</p>' + footerHTML();
  }

  function viewItem(id) {
    var it = DATA.items.filter(function (x) { return x.id === id; })[0];
    if (!it) {
      return '<div class="item-head"><a class="back" href="#armoire">Retour à l\'armoire</a><h1>Produit introuvable</h1>' +
        '<p class="lead">Ce produit n\'est plus dans le Google Sheet. Retournez à la liste.</p></div>';
    }
    var pictos = list(it.pictos), epis = list(it.epi), dangers = list(it.dangers), aids = list(it.premiers_secours);
    var docs = DATA.docs.filter(function (d) { return d.item_id === it.id; });

    var rows = [];
    if (it.etagere) rows.push("<div><dt>Emplacement</dt><dd>" + esc(it.etagere) + (it.emplacement ? ", " + esc(it.emplacement.toLowerCase()) : "") + "</dd></div>");
    if (it.ouverture) rows.push("<div><dt>Ouvert le</dt><dd>" + esc(fmtDate(it.ouverture)) + "</dd></div>");
    if (it.expiration) {
      var n = daysUntil(it.expiration);
      var cls = n < 0 ? "out" : n <= 60 ? "low" : "";
      var txt = n < 0 ? "Périmé depuis " + Math.abs(n) + " j" : n <= 60 ? "Expire dans " + n + " j" : "";
      rows.push("<div><dt>Date limite</dt><dd>" + esc(fmtDate(it.expiration)) + (txt ? ' <span class="chip ' + cls + '">' + txt + "</span>" : "") + "</dd></div>");
    }
    var infoCard = rows.length ? '<section class="panel" aria-labelledby="h-inf"><h2 id="h-inf">Informations</h2><div class="pad"><dl class="facts">' + rows.join("") + "</dl></div></section>" : "";
    var danger = pictos.length ? " danger" : "";

    var hazardCard = '<section class="panel' + danger + '" aria-labelledby="h-haz"><h2 id="h-haz">Dangers</h2><div class="pad">' +
      (pictos.length ? '<ul class="ghs-list">' + pictos.map(function (c) {
        return "<li>" + ghsIcon(c, 56) + "<span>" + esc((GHS[c] || { label: c }).label) + "</span></li>";
      }).join("") + "</ul>" : "") +
      '<ul class="plain">' + dangers.map(function (d) {
        var m = d.match(/^([HP]\d{3}[A-Za-z]*)\s+(.*)$/);
        return m ? "<li><code>" + esc(m[1]) + "</code> " + esc(m[2]) + "</li>" : "<li>" + esc(d) + "</li>";
      }).join("") + "</ul>" +
      (epis.length ? '<h3 class="sub-h">Protections à porter</h3><ul class="epis">' + epis.map(epiChip).join("") + "</ul>" : "") + "</div></section>";

    var aidCard = aids.length ? '<section class="panel' + danger + '" aria-labelledby="h-aid"><h2 id="h-aid">Premiers secours</h2><div class="pad"><dl class="aid-list">' +
      aids.map(function (a) {
        var p = a.split("|");
        return "<div><dt>" + esc(p[0]) + "</dt><dd>" + esc(p[1] || "") + "</dd></div>";
      }).join("") + '</dl><p class="aid-call">Dans le doute, appelez le ' + esc(DATA.config.numero_samu || "15") + " ou le " + esc(DATA.config.numero_antipoison || "") + ".</p></div></section>" : "";

    var storeCard = '<section class="panel" aria-labelledby="h-sto"><h2 id="h-sto">Stockage</h2><div class="pad"><p>' + esc(it.stockage) + "</p>" +
      (it.incompatibilites ? '<div class="incomp"><span><span class="tag t-interdit">À éviter</span></span><p>' + esc(it.incompatibilites) + "</p></div>" : "") + "</div></section>";

    var docCard = '<section class="panel" aria-labelledby="h-doc"><h2 id="h-doc">Documents</h2><div class="pad">' +
      (docs.length ? '<ul class="docs">' + docs.map(function (d) {
        var demo = /^demo/.test(d.url);
        return '<li><a class="doc" href="' + (demo ? "#" : esc(d.url)) + '"' + (demo ? ' data-demo="1"' : ' target="_blank" rel="noopener"') + ">" +
          '<span class="doc-type">' + esc(d.type) + '</span><span class="doc-title">' + esc(d.titre) + "</span></a></li>";
      }).join("") + "</ul>" : "<p>Aucun document pour ce produit.</p>") + "</div></section>";

    return '<div class="item-head"><a class="back" href="#armoire">Retour à l\'armoire</a>' +
      '<p class="eyebrow">' + esc(it.categorie) + "</p><h1>" + esc(it.nom) + "</h1>" +
      (it.description ? '<p class="lead">' + esc(it.description) + "</p>" : "") + "</div>" +
      '<div class="item-grid"><div class="col">' + hazardCard + aidCard + '</div><div class="col">' + infoCard + storeCard + docCard + "</div></div>" + footerHTML();
  }

  /* ---------- Navigation ---------- */

  function renderChrome() {
    document.getElementById("top").innerHTML =
      '<div class="top-in"><div class="brand">' + logoHTML() + brandHTML() + '</div><a class="sos-pill" href="#regles" data-sos>Urgence</a></div><div class="band" aria-hidden="true"></div>';

    var c = DATA.config;
    document.getElementById("side").innerHTML =
      '<div class="side-brand">' + logoHTML() + brandHTML() + '</div><div class="band" aria-hidden="true"></div>' +
      '<nav class="side-nav" aria-label="Sections"><a href="#regles" data-nav="regles">Règles de sécurité</a>' +
      '<a href="#armoire" data-nav="armoire">Contenu de l\'armoire</a>' +
      '<div class="side-items"><h2>Produits</h2>' + DATA.items.map(function (it) {
        return '<a class="side-item" href="#item-' + esc(it.id) + '" data-nav="item-' + esc(it.id) + '">' + esc(it.nom) + "</a>";
      }).join("") + "</div></nav>" +
      '<div class="side-sos"><h2>Urgence</h2>' +
      '<div><b>' + esc(c.numero_secours || "") + "</b><span>Secours</span></div>" +
      '<div><b>' + esc(c.numero_samu || "") + "</b><span>SAMU</span></div>" +
      '<div><b>' + esc(c.numero_antipoison || "") + "</b><span>" + esc(c.nom_antipoison || "Antipoison") + "</span></div></div>";
  }

  function route() {
    var h = (location.hash || "").replace(/^#/, "");
    var view = document.getElementById("view"), key = "regles", title = "Règles de sécurité", html;
    if (h === "armoire") { key = "armoire"; title = "Contenu de l'armoire"; html = viewStock(); }
    else if (h.indexOf("item-") === 0) {
      key = h; var it = DATA.items.filter(function (x) { return "item-" + x.id === h; })[0];
      title = it ? it.nom : "Produit introuvable"; html = viewItem(h.slice(5));
    } else html = viewRules();

    view.innerHTML = html;
    document.title = title + " · " + (DATA.config.titre || "Armoire de sécurité");

    var activeTab = key.indexOf("item-") === 0 ? "armoire" : key;
    [].forEach.call(document.querySelectorAll("#tabs a"), function (a) {
      var on = a.getAttribute("data-nav") === activeTab;
      a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    [].forEach.call(document.querySelectorAll("#side [data-nav]"), function (a) {
      var on = a.getAttribute("data-nav") === key;
      a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 4500);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    if (a.hasAttribute("data-demo")) {
      e.preventDefault();
      toast("Document d'exemple. Dans le Google Sheet, mettez le lien du PDF dans la colonne url de l'onglet docs.");
    } else if (a.hasAttribute("data-sos") && (location.hash === "#regles" || !location.hash)) {
      e.preventDefault(); window.scrollTo(0, 0);
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id !== "q") return;
    var term = e.target.value.trim().toLowerCase(), shown = 0;
    [].forEach.call(document.querySelectorAll("#stock-list li[data-q]"), function (li) {
      var ok = li.getAttribute("data-q").indexOf(term) !== -1;
      li.hidden = !ok; if (ok) shown++;
    });
    document.getElementById("empty").hidden = shown > 0;
  });

  window.addEventListener("hashchange", route);

  loadAll().then(function () { renderChrome(); route(); }).catch(function () {
    document.getElementById("view").innerHTML =
      '<div class="page-head"><h1>Données indisponibles</h1><p class="lead">Le Google Sheet ne répond pas. Vérifiez la connexion, puis rechargez la page. Les consignes papier restent dans la pochette de l\'armoire.</p></div>';
  });
})();
