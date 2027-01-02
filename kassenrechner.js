/* Kassenzuschuss zu den zertifizierten Kursen (§ 20 SGB V), genutzt in den Kacheln auf
   ernaehrung.html und preise.html. Bezuschusst werden immer nur die Kurse, nicht das Coaching selbst:
   Online-Kurs und Coaching PLUS enthalten den Kurs Ernährung (data-kurse="1"), Coaching PRO zusätzlich
   Autogenes Training (data-kurse="2"). Jeder Kurs zählt mit 150 €, Kassen zahlen höchstens zwei Kurse im Jahr.
   Die Auswahl bleibt im Browser, es wird nichts gespeichert oder verschickt.
   Zeile: [Name, Anteil in Prozent, Höchstbetrag pro Kurs in Euro, Quelle]
   Quelle: Adresse = Website der Kasse, F = Kassenliste von Foodiary, V = Krankenkasseninfo.
   Ohne Betrag (nur Name) = keine verlässliche Angabe, dann steht dort „bitte nachfragen“.
   Beim Ändern bitte STAND mitziehen. Zum Jahreswechsel prüfen: Beträge und Fusionen. */
(function () {
  var PREIS = 150, STAND = '02.01.2027', NB = '\u00a0';
  var F = 'https://foodiary.app/prevention', V = 'https://www.krankenkasseninfo.de/test/praeventionskurse-fremdanbieter';
  var REGION = ['AOK Rheinland/Hamburg', 'BARMER', 'BERGISCHE KRANKENKASSE', 'DAK-Gesundheit', 'IKK classic', 'KNAPPSCHAFT', 'Pronova BKK', 'TK – Techniker Krankenkasse'];
  var K = [
    ['AOK Baden-Württemberg', 100, 80, 'https://www.aok.de/pk/magazin/cms/fileadmin/pk/baden-wuerttemberg/pdf/Satzung.pdf'],
    ['AOK Bayern', 100, 150, F],
    ['AOK Bremen/Bremerhaven', 80, 110, 'https://www.aok.de/pk/magazin/cms/fileadmin/pk/bremen-bremerhaven/pdf/AOK_Leistungsflyer_2026.pdf'],
    ['AOK Hessen', 100, 200, 'https://www.aok.de/pk/magazin/cms/fileadmin/pk/hessen/pdf/satzung-kv.pdf'],
    ['AOK Niedersachsen', 100, 200, V],
    ['AOK Nordost'],
    ['AOK NordWest', 80, 250, V],
    ['AOK PLUS (Sachsen, Thüringen)'],
    ['AOK Rheinland-Pfalz/Saarland', 100, 400, F],
    ['AOK Rheinland/Hamburg', 100, 100, V],
    ['AOK Sachsen-Anhalt', 90, 80, 'https://www.deine-gesundheitswelt.de/vorsorge-impfschutz/gesundheitskurse'],
    ['Audi BKK', 100, 100, F],
    ['BAHN-BKK', 80, 200, 'https://www.bahn-bkk.de/leistungen/frueherkennung-praevention/gesundheitskurse.html'],
    ['BARMER', 100, 100, 'https://www.barmer.de/unsere-leistungen/kursangebote/kurse-suchen/gesundheitskurssuche'],
    ['BERGISCHE KRANKENKASSE', 100, 250, 'https://www.bergische-krankenkasse.de/leistungen-service/leistungen/praevention/sport-und-gesundheitskurse'],
    ['Bertelsmann BKK', 85, 80, F],
    ['BIG direkt gesund', 100, 120, 'https://www.big-direkt.de/de/leistungen/praeventionskurse-und-sport/praeventionskurse-vor-ort-und-digital'],
    ['BKK Akzo Nobel Bayern', 100, 130, F],
    ['BKK B. Braun Aesculap', 100, 350, 'https://www.bkk-bba.de/leistungen/praeventionskurse/praeventionsreisen'],
    ['BKK Deutsche Bank', 80, 75, F],
    ['BKK Diakonie', 80, 100, 'https://www.bkk-diakonie.de/gesundheitskurse/'],
    ['BKK DürkoppAdler', 100, 140, 'https://bkk-da.de/krankenkasse/leistungen/leistungen-von-a-z/praeventionskurse/'],
    ['BKK EUREGIO', 100, 200, V],
    ['BKK evm', 80, 150, 'https://www.bkk-evm.de/praevention.html'],
    ['BKK EWE', 100, 150, F],
    ['BKK exklusiv', 100, 200, 'https://bkkexklusiv.de/praevention'],
    ['BKK Faber-Castell & Partner', 100, 320, 'https://www.bkk-faber-castell.de/leistungen/leistungen/praeventionskurse.html'],
    ['BKK firmus', 100, 120, 'https://www.bkk-firmus.de/leistungen/lexikon/a-z/praeventionskurse'],
    ['BKK Freudenberg', 100, 400, 'https://www.bkk-freudenberg.de/leistungen/fitness/gesundheitskurse'],
    ['BKK Gildemeister Seidensticker', 100, 75, F],
    ['BKK Groz-Beckert', 80, 80, F],
    ['BKK Herkules', 100, 560, 'https://www.bkk-herkules.de/leistungen/leistungen-a-z/zertifizierte-gesundheitskurse'],
    ['BKK Linde', 100, 100, 'https://bkk-linde.de/leistungen/praeventionskurse/'],
    ['bkk melitta hmr', 100, 120, F],
    ['BKK Miele', 85, 150, F],
    ['BKK MTU', 80, 120, F],
    ['BKK PFAFF (jetzt BKK firmus)', 100, 120, 'https://www.bkk-firmus.de/leistungen/lexikon/a-z/praeventionskurse'],
    ['BKK Pfalz (jetzt mkk)', 80, 400, 'https://www.meine-krankenkasse.de/leistungen/unsere-leistungen/leistungen-von-a-bis-z/gesundheitskurse'],
    ['BKK ProVita', 80, 276, 'https://bkk-provita.de/leistungen/praeventionskurse/'],
    ['BKK Public', 85, 155, 'https://www.bkk-public.de/gesundheitsangebote-bonus/gesundheitskurse'],
    ['BKK PwC', 100, 150, F],
    ['BKK Rieker.RICOSTA.Weisser (jetzt BKK firmus)', 100, 120, 'https://www.bkk-firmus.de/leistungen/lexikon/a-z/praeventionskurse'],
    ['BKK Salzgitter', 85, 155, F],
    ['BKK Scheufelen', 85, 155, 'https://bkk-scheufelen.de/leistungen/leistungen-a-z/praevention'],
    ['BKK Schwarzwald-Baar-Heuberg', 85, 250, 'https://bkk-sbh.de/leistung/gesundheitskurse/'],
    ['BKK Technoform', 90, 200, V],
    ['BKK VDN', 100, 160, F],
    ['BKK VerbundPlus', 100, 150, 'https://www.bkk-verbundplus.de/leistungen/praevention-und-vorsorge/gesundheitskurse-online/'],
    ['BKK Werra-Meissner', 80, 75, 'https://www.bkk-werra-meissner.de/rundum-gesund/bewegung/'],
    ['BKK Wirtschaft & Finanzen', 100, 600, 'https://www.bkk-wf.de/en/services/health-courses/'],
    ['BKK Würth', 90, 135, 'https://www.bkk-wuerth.de/media/downloads/bkk_wuerth/satzung/Satzung_Stand01012025.pdf'],
    ['BKK24', 100, 125, 'https://www.bkk24.de/leistungen-beitraege/leistungen-a-z/praeventionskurse'],
    ['BMW BKK', 90, 150, 'https://www.bmwbkk.de/de/topic/bleiben-sie-gesund/praevention/gesundheitskurse-aktiv-urlaub/gesundheitskurse.html'],
    ['Bosch BKK', 100, 80, 'https://www.bosch-bkk.de/leistungen/vorsorge-und-gesundheit/gesundheitskurse.html'],
    ['Continentale BKK', 100, 250, 'https://www.continentale-bkk.de/leistungen/leistungen-a-z/gesundheitskurse'],
    ['DAK-Gesundheit', 80, 75, 'https://www.dak.de/dak/leistungen/praeventionskurse_25678'],
    ['Debeka BKK', 80, 150, 'https://debeka-bkk.de/leistungen/praevention/praeventionskurse/'],
    ['energie-BKK', 80, 150, 'https://www.energie-bkk.de/leistung/praeventionskurse/'],
    ['EY BKK', 100, 200, F],
    ['Heimat Krankenkasse', 100, 200, V],
    ['HEK – Hanseatische Krankenkasse', 80, 75, 'https://www.hek.de/erstklassige-leistungen/leistungen-a-z/detail/praeventionskurse/'],
    ['hkk Krankenkasse', 80, 100, 'https://www.hkk.de/leistungen-und-services/hkk-leistungen/alle-leistungen-von-a-z/gesundheits-und-praeventionskurse'],
    ['IKK – Die Innovationskasse', 100, 120, 'https://www.die-ik.de/leistungen-a-bis-z/vorsorgeleistungen/praeventionskurse'],
    ['IKK classic', 100, 90, 'https://www.ikk-classic.de/pk/leistungen/kurse/gesundheitskurse-kosten'],
    ['IKK gesund plus (mit Brandenburg und Berlin)', 90, 90, 'https://www.ikk-gesundplus.de/leistungen/leistungen-im-ueberblick/gesundheitskurse/'],
    ['IKK Südwest', 80, 200, 'https://lifeaktiv.ikk-suedwest.de/bewegung/fuer-mich/kurse'],
    ['KARL MAYER BKK', 100, 80, F],
    ['KKH Kaufmännische Krankenkasse', 100, 150, 'https://www.kkh.de/leistungen/praevention-vorsorge/individuelle-praevention/praeventionskurse'],
    ['KNAPPSCHAFT', 100, 80, V],
    ['Koenig & Bauer BKK', 80, 140, 'https://koenig-bauer-bkk.de/Leistungen/gesundheitskurse.htm'],
    ['Krones BKK', 80, 200, F],
    ['LKK – Landwirtschaftliche Krankenkasse (SVLFG)', 80, 150, F],
    ['MAHLE BKK', 85, 75, F],
    ['Mercedes-Benz BKK', 90, 150, F],
    ['Merck BKK', 85, 100, F],
    ['mhplus Krankenkasse', 80, 100, 'https://www.mhplus-krankenkasse.de/privatkunden/gesundheit/gesundheitskurse-reisen/gesundheitskurse'],
    ['mkk – meine krankenkasse', 80, 400, 'https://www.meine-krankenkasse.de/leistungen/unsere-leistungen/leistungen-von-a-bis-z/gesundheitskurse'],
    ['Mobil Krankenkasse', 100, 600, 'https://mobil-krankenkasse.de/unsere-leistungen/gesundheitskurse-und-reisen/gesundheitskurse/gesundheitskurse-ernaehrung.html'],
    ['novitas bkk', 80, 150, 'https://media.novitas-bkk.de/documents/2026-10/Satzung_novitas%20bkk_g%C3%BCltig%20ab%2017.10.2026.pdf'],
    ['Pronova BKK', 100, 100, 'https://www.pronovabkk.de/leistungen/praevention-und-frueherkennung/zuschuss-fuer-gesundheit-und-fitness.html'],
    ['R+V BKK', 100, 100, 'https://www.ruv-bkk.de/leistungen/alle-leistungen-im-ueberblick/leistungen-a-z/p/praeventionskurse/'],
    ['Salus BKK', 80, 100, 'https://www.salus-bkk.de/gesund-bleiben/praeventionsangebot/gesundheitskurse'],
    ['SBK Siemens-Betriebskrankenkasse', 75, 80, 'https://www.sbk.org/en/advice-services/prevention-health-promotion/health-offers/health-courses/'],
    ['SECURVITA Krankenkasse', 100, 250, 'https://www.securvita.de/fileadmin/inhalt/dokumente/krankenkasse/m-praevention-55.pdf'],
    ['SKD BKK', 100, 150, 'https://www.skd-bkk.de/leistungen/leistungen-von-a-z/gesundheitskurse'],
    ['Südzucker BKK', 100, 130, F],
    ['TK – Techniker Krankenkasse', 80, 150, 'https://www.tk.de/techniker/versicherung/tk-leistungen/weitere-leistungen/praevention/gesundheitskurse/erstattungshoehe-gesundheitskurse-2004196'],
    ['TUI BKK', 85, 155, 'https://www.tui-bkk.de/gesundheitsangebote-bonus/gesundheitskurse/'],
    ['VIACTIV Krankenkasse', 100, 275, 'https://www.viactiv.de/faq/unterstuetzt-viactiv-auch-online-gesundheitskurse'],
    ['vivida bkk', 80, 150, 'https://www.vividabkk.de/de/leistungen-versicherung/leistungen-von-a-bis-z/gesundheitskurse'],
    ['WMF BKK', 100, 200, 'https://www.wmf-bkk.de/leistung/gesundheitskurse-mit-bis-zu-400-euro-zuzahlungsbonus-pro-jahr'],
    ['ZF BKK', 100, 200, 'https://www.zfbkk.de/en/services/our-services-from-a-to-z/health-courses']
  ];

  /* Höchstbetrag für beide Kurse zusammen im Kalenderjahr, wenn er unter zwei Einzelzuschüssen liegt.
     Bei widersprüchlichen Quellen steht hier bewusst der niedrigere Betrag. */
  var JAHR = {
    'AOK Niedersachsen': 200, 'BERGISCHE KRANKENKASSE': 250, 'BKK EUREGIO': 200, 'BKK evm': 150,
    'BKK Schwarzwald-Baar-Heuberg': 250, 'BKK Technoform': 200, 'BKK Würth': 250, 'Continentale BKK': 250,
    'EY BKK': 200, 'Heimat Krankenkasse': 200, 'Krones BKK': 200, 'ZF BKK': 200
  };
  function zuschuss(k, kurse) {
    if (!k || !k[1]) return 0;
    var z = Math.min(PREIS * k[1] / 100, k[2], PREIS);
    return kurse === 2 ? Math.min(2 * z, JAHR[k[0]] || 2 * z) : z;
  }
  var boxen = [];   // alle Kassenfelder der Seite, eine Auswahl gilt für alle

  function eur(v) { return (v % 1 ? v.toFixed(2).replace('.', ',') : String(v)) + NB + '€'; }
  function e(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }

  /* Suchwörter, unter denen Kassen auch bekannt sind (Orte, Kürzel, frühere Namen) */
  var ALIAS = {
    'AOK Baden-Württemberg': 'bw stuttgart', 'AOK Bayern': 'muenchen', 'AOK Hessen': 'frankfurt', 'AOK Niedersachsen': 'hannover',
    'AOK Nordost': 'berlin brandenburg mecklenburg vorpommern', 'AOK NordWest': 'nrw nord west westfalen lippe dortmund schleswig holstein',
    'AOK PLUS (Sachsen, Thüringen)': 'dresden leipzig erfurt', 'AOK Rheinland/Hamburg': 'nrw solingen haan wuppertal koeln duesseldorf neuss',
    'BARMER': 'gek ersatzkasse', 'BIG direkt gesund': 'actimonda', 'BKK Pfalz (jetzt mkk)': 'meine krankenkasse',
    'DAK-Gesundheit': 'angestellten', 'HEK – Hanseatische Krankenkasse': 'hamburg', 'hkk Krankenkasse': 'handelskrankenkasse bremen',
    'IKK – Die Innovationskasse': 'nord', 'KNAPPSCHAFT': 'bahn see bundesknappschaft kbs', 'mkk – meine krankenkasse': 'bkk vbu',
    'Mobil Krankenkasse': 'bkk mobil oil', 'SBK Siemens-Betriebskrankenkasse': 'bkk voralb', 'TK – Techniker Krankenkasse': 'tkk',
    'VIACTIV Krankenkasse': 'bkk', 'vivida bkk': 'schwenninger', 'SECURVITA Krankenkasse': 'bkk', 'Heimat Krankenkasse': 'bkk',
    'mhplus Krankenkasse': 'bkk', 'BERGISCHE KRANKENKASSE': 'bkk solingen', 'Mercedes-Benz BKK': 'daimler'
  };
  var PRIVAT = ['Privat versichert oder Beihilfe'];
  var PKV = 'privat private pkv beihilfe beamte allianz axa dkv huk coburg signal iduna hansemerkur gothaer barmenia debeka ergo arag generali';
  var LEER = ['krankenkasse', 'krankenkassen', 'kasse', 'die', 'der', 'gesundheitskasse', 'krankenversicherung'];

  function norm(t) { return t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/betriebskrankenkasse/g, 'bkk').replace(/innungskrankenkasse/g, 'ikk').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function index(k, alias) {
    var n = norm(k[0]), w = (n + ' ' + (alias || '')).split(' ').filter(Boolean);
    w.push(n.replace(/ /g, ''));
    return { k: k, w: w };
  }
  var SUCHE = K.map(function (k) { return index(k, ALIAS[k[0]]); });
  var SUCHE_P = index(PRIVAT, PKV);

  /* Tippfehler: fehlende, doppelte, falsche oder vertauschte Buchstaben zählen je 1 */
  function abstand(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) { d[0][j] = j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  /* 0 = Wortanfang passt, größer = ungenauer, 99 = passt nicht */
  function wortWert(q, w) {
    if (w.indexOf(q) === 0) return w === q ? 0 : 0.1;
    if (q.length >= 4 && w.indexOf(q) > 0) return 0.5;
    var erlaubt = q.length < 3 ? 0 : q.length < 5 ? 1 : q.length < 9 ? 2 : 3, best = 99;
    if (!erlaubt) return 99;
    for (var l = Math.max(2, q.length - 1); l <= Math.min(w.length, q.length + 1); l++) best = Math.min(best, abstand(q, w.slice(0, l)) + (l < w.length ? 0.4 : 0));
    best = Math.min(best, abstand(q, w));
    return best < erlaubt + 0.5 ? best : 99;
  }
  function wert(x, worte) {
    return worte.reduce(function (sum, q) { return sum + Math.min.apply(null, x.w.map(function (w) { return wortWert(q, w); })); }, 0);
  }
  function finde(text) {
    var alle = norm(text).split(' ').filter(Boolean), worte = alle.filter(function (w) { return LEER.indexOf(w) < 0; });
    if (!worte.length) worte = alle;
    var t = SUCHE.map(function (x, i) { return { k: x.k, i: i, v: wert(x, worte) }; }).filter(function (x) { return x.v < 90; });
    t.sort(function (a, b) { return a.v - b.v || (REGION.indexOf(b.k[0]) >= 0) - (REGION.indexOf(a.k[0]) >= 0) || a.i - b.i; });
    var genau = t.filter(function (x) { return x.v < 1; });
    var min = t.length ? t[0].v : 0;
    return { genau: genau.length > 0, treffer: (genau.length ? genau : t.filter(function (x) { return x.v <= min + 0.5; })).map(function (x) { return x.k; }), privat: wert(SUCHE_P, worte) < 1 };
  }

  function start(box) {
    var id = box.dataset.kasse, preis = document.querySelector('[data-kassenpreis="' + id + '"]');
    var lab = e('label', '', 'Deine Krankenkasse' + (box.dataset.fuer ? ' für ' + box.dataset.fuer : '')), feld = e('div', 'kz-feld'), inp = e('input'), list = e('div', 'kz-liste'), out = e('div', 'kz-out');
    var gewaehlt = null, reihe = [], markiert = -1;
    inp.type = 'text'; inp.id = 'kz-' + id; inp.placeholder = 'Kasse eintippen, z. B. AOK'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.setAttribute('autocorrect', 'off'); inp.setAttribute('enterkeyhint', 'done');
    inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', inp.id + '-l');
    list.id = inp.id + '-l'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Krankenkassen'); list.hidden = true;
    lab.htmlFor = inp.id; out.setAttribute('aria-live', 'polite');
    feld.appendChild(inp); feld.appendChild(list);
    box.appendChild(lab); box.appendChild(feld); box.appendChild(out);

    function zu() { list.hidden = true; markiert = -1; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); }
    function setze(k) { gewaehlt = k; inp.value = k ? k[0] : ''; zu(); zeige(); }
    function waehle(k) { boxen.forEach(function (s) { s(k); }); }
    boxen.push(setze);
    box.addEventListener('kurse', function () { zeige(); });   // preise.html wechselt das Angebot
    function markiere(i) {
      markiert = i;
      [].forEach.call(list.querySelectorAll('[role=option]'), function (o, n) {
        o.setAttribute('aria-selected', n === i ? 'true' : 'false');
        if (n === i) { inp.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); }
      });
    }
    function vorschlagen() {
      var text = inp.value.trim(), kopf, r = null;
      if (!text) { reihe = K.filter(function (k) { return REGION.indexOf(k[0]) >= 0; }); kopf = 'Häufig in der Region'; }
      else {
        r = finde(text); reihe = r.treffer;
        kopf = r.genau ? '' : reihe.length ? 'Meinst du:' : r.privat ? '' : 'Nichts gefunden. Prüfe bitte die Schreibweise.';
      }
      reihe = r && r.privat && !r.genau ? [PRIVAT] : r && r.privat ? reihe.concat([PRIVAT]) : text && reihe.length ? reihe : reihe.concat([PRIVAT]);
      if (reihe[0] === PRIVAT && r && r.privat) kopf = '';
      list.textContent = '';
      if (kopf) { var h = e('p', 'kz-kopf', kopf); h.setAttribute('role', 'presentation'); list.appendChild(h); }
      reihe.forEach(function (k, i) {
        var o = e('div', 'kz-opt', k[0]); o.id = list.id + i; o.setAttribute('role', 'option'); o.setAttribute('aria-selected', 'false');
        o.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        o.addEventListener('click', function () { waehle(k); inp.blur(); });
        list.appendChild(o);
      });
      list.scrollTop = 0; list.hidden = false; markiert = -1; inp.setAttribute('aria-expanded', 'true'); inp.removeAttribute('aria-activedescendant');
    }
    inp.addEventListener('focus', function () { if (gewaehlt) inp.select(); vorschlagen(); if (gewaehlt) zu(); });
    inp.addEventListener('click', function () { if (list.hidden && !gewaehlt) vorschlagen(); });
    inp.addEventListener('input', function () { if (gewaehlt) { var t = inp.value; waehle(null); inp.value = t; } vorschlagen(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault(); if (list.hidden) vorschlagen();
        if (reihe.length) markiere((markiert + (ev.key === 'ArrowDown' ? 1 : markiert < 0 ? 0 : -1) + reihe.length) % reihe.length);
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (!list.hidden && reihe.length && (markiert >= 0 || inp.value.trim())) { waehle(reihe[Math.max(0, markiert)]); inp.blur(); }
      } else if (ev.key === 'Escape') zu();
    });
    inp.addEventListener('blur', function () {
      if (!gewaehlt && inp.value.trim() && !list.hidden && reihe.length === 1 && reihe[0] !== PRIVAT) waehle(reihe[0]); else zu();
    });

    function zeige() {
      out.textContent = '';
      var k = gewaehlt, kurse = box.dataset.kurse === '2' ? 2 : 1, z = zuschuss(k, kurse), voll = kurse * PREIS;
      if (preis) {
        preis.textContent = eur(voll - z);
        preis.appendChild(e('small', '', z ? 'nach Zuschuss, Preis\u00a0' + eur(voll) : box.dataset.zeit || 'einmalig'));
      }
      box.dispatchEvent(new CustomEvent('kasse', { detail: { zuschuss: z, rest: voll - z } }));
      if (!k) { out.appendChild(e('p', '', 'So siehst du deinen Preis.')); return; }
      if (!z) {
        out.appendChild(e('p', '', k !== PRIVAT
          ? 'Für diese Kasse gibt es keine verlässliche Angabe. Frag dort nach: „Wie viel zahlt ihr für ' + (kurse === 2 ? 'zwei zertifizierte Online-Kurse' : 'einen zertifizierten Online-Kurs') + ' nach § 20 SGB V?“'
          : 'Das regelt dein Tarif. Frag dort nach, ob ein Präventionskurs nach § 20 SGB V bezuschusst wird.'));
        return;
      }
      var p = e('p', 'kz-z'); p.appendChild(e('b', '', 'Bis zu ' + eur(z) + ' Zuschuss')); out.appendChild(p);
      out.appendChild(e('p', '', kurse === 2
        ? 'Für beide Kurse zusammen. Du zahlst zuerst ' + eur(voll) + ', den Zuschuss bekommst du danach.'
        : 'Du zahlst zuerst ' + eur(voll) + ', den Zuschuss für den Kurs bekommst du danach.'));
      var q = e('p', 'kz-q', 'Stand ' + STAND + ', '), a = e('a', '', 'Quelle');
      a.href = k[3]; a.target = '_blank'; a.setAttribute('aria-label', 'Quelle: ' + (k[3] === F ? 'Foodiary' : k[3] === V ? 'Krankenkasseninfo' : 'Website der Kasse')); a.rel = 'noopener'; q.appendChild(a); out.appendChild(q);
    }
    zeige();
  }
  document.querySelectorAll('[data-kasse]').forEach(start);
})();
