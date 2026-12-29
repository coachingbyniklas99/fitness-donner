/* Kassenzuschuss zum Online-Kurs Ernährung (§ 20 SGB V), genutzt in der Kurs-Kachel auf
   ernaehrung.html und preise.html. Die Auswahl bleibt im Browser, es wird nichts gespeichert oder verschickt.
   Zeile: [Name, Anteil in Prozent, Höchstbetrag pro Kurs in Euro, Quelle]
   Quelle: Adresse = Website der Kasse, F = Kassenliste von Foodiary, V = Krankenkasseninfo.
   Ohne Betrag (nur Name) = keine verlässliche Angabe, dann steht dort „bitte nachfragen“.
   Beim Ändern bitte STAND mitziehen. Zum Jahreswechsel prüfen: Beträge und Fusionen. */
(function () {
  var PREIS = 150, STAND = '29.12.2026', NB = '\u00a0';
  var F = 'https://foodiary.app/prevention', V = 'https://www.krankenkasseninfo.de/test/praeventionskurse-fremdanbieter';
  var REGION = ['AOK Rheinland/Hamburg', 'BARMER', 'BERGISCHE KRANKENKASSE', 'DAK-Gesundheit', 'IKK classic', 'KNAPPSCHAFT', 'Pronova BKK', 'TK – Techniker Krankenkasse'];
  var K = [
    ['AOK Baden-Württemberg', 100, 80, F],
    ['AOK Bayern', 100, 150, F],
    ['AOK Bremen/Bremerhaven', 80, 110, F],
    ['AOK Hessen', 100, 200, F],
    ['AOK Niedersachsen', 100, 200, F],
    ['AOK Nordost'],
    ['AOK NordWest', 80, 250, V],
    ['AOK PLUS (Sachsen, Thüringen)'],
    ['AOK Rheinland-Pfalz/Saarland', 100, 400, F],
    ['AOK Rheinland/Hamburg', 100, 100, V],
    ['AOK Sachsen-Anhalt', 90, 80, F],
    ['Audi BKK', 100, 100, F],
    ['BAHN-BKK', 80, 150, F],
    ['BARMER', 100, 100, 'https://www.barmer.de/unsere-leistungen/kursangebote/kurse-suchen/gesundheitskurssuche'],
    ['BERGISCHE KRANKENKASSE', 100, 280, 'https://www.bergische-krankenkasse.de/leistungen-service/leistungen/praevention/sport-und-gesundheitskurse'],
    ['Bertelsmann BKK', 85, 80, F],
    ['BIG direkt gesund', 100, 120, 'https://www.big-direkt.de/de/leistungen/praeventionskurse-und-sport/praeventionskurse-vor-ort-und-digital'],
    ['BKK Akzo Nobel Bayern', 100, 130, F],
    ['BKK B. Braun Aesculap', 100, 250, 'https://www.bkk-bba.de/leistungen/praeventionskurse/praeventionsreisen'],
    ['BKK Deutsche Bank', 80, 75, F],
    ['BKK Diakonie', 80, 100, F],
    ['BKK DürkoppAdler', 100, 140, 'https://bkk-da.de/krankenkasse/leistungen/leistungen-von-a-z/praeventionskurse/'],
    ['BKK EUREGIO', 100, 200, F],
    ['BKK evm', 80, 150, F],
    ['BKK EWE', 100, 150, F],
    ['BKK exklusiv', 100, 200, F],
    ['BKK Faber-Castell & Partner', 100, 250, F],
    ['BKK firmus', 100, 120, F],
    ['BKK Freudenberg', 90, 400, 'https://www.bkk-freudenberg.de/leistungen/fitness/gesundheitskurse'],
    ['BKK Gildemeister Seidensticker', 100, 75, F],
    ['BKK Groz-Beckert', 80, 80, F],
    ['BKK Herkules', 100, 560, F],
    ['BKK Linde', 100, 100, F],
    ['bkk melitta hmr', 100, 120, F],
    ['BKK Miele', 85, 150, F],
    ['BKK MTU', 80, 120, F],
    ['BKK PFAFF', 80, 150, F],
    ['BKK Pfalz (ab 2027: mkk)', 80, 400, F],
    ['BKK ProVita', 80, 264, F],
    ['BKK Public', 85, 155, F],
    ['BKK PwC', 100, 150, F],
    ['BKK Rieker.RICOSTA.Weisser', 80, 200, F],
    ['BKK Salzgitter', 85, 155, F],
    ['BKK Scheufelen', 85, 155, F],
    ['BKK Schwarzwald-Baar-Heuberg', 85, 250, 'https://bkk-sbh.de/leistung/gesundheitskurse/'],
    ['BKK Technoform', 90, 200, F],
    ['BKK VDN', 100, 160, F],
    ['BKK VerbundPlus', 100, 150, F],
    ['BKK Werra-Meissner', 80, 75, F],
    ['BKK Wirtschaft & Finanzen', 100, 600, F],
    ['BKK Würth', 90, 150, F],
    ['BKK24', 100, 125, F],
    ['BMW BKK', 90, 100, 'https://www.bmwbkk.de/de/topic/bleiben-sie-gesund/praevention/gesundheitskurse-aktiv-urlaub/gesundheitskurse.html'],
    ['Bosch BKK', 100, 80, F],
    ['Continentale BKK', 100, 250, 'https://www.continentale-bkk.de/leistungen/leistungen-a-z/gesundheitskurse'],
    ['DAK-Gesundheit', 80, 75, 'https://www.dak.de/dak/leistungen/praeventionskurse_25678'],
    ['Debeka BKK', 80, 150, F],
    ['energie-BKK', 80, 150, F],
    ['EY BKK', 100, 200, F],
    ['Heimat Krankenkasse', 100, 200, F],
    ['HEK – Hanseatische Krankenkasse', 80, 75, 'https://www.hek.de/erstklassige-leistungen/leistungen-a-z/detail/praeventionskurse/'],
    ['hkk Krankenkasse', 80, 100, 'https://www.hkk.de/leistungen-und-services/hkk-leistungen/alle-leistungen-von-a-z/gesundheits-und-praeventionskurse'],
    ['IKK – Die Innovationskasse', 100, 120, F],
    ['IKK classic', 100, 90, 'https://www.ikk-classic.de/pk/leistungen/kurse/gesundheitskurse-kosten'],
    ['IKK gesund plus (mit Brandenburg und Berlin)', 100, 90, F],
    ['IKK Südwest', 80, 200, F],
    ['KARL MAYER BKK', 100, 80, F],
    ['KKH Kaufmännische Krankenkasse', 100, 150, 'https://www.kkh.de/leistungen/praevention-vorsorge/individuelle-praevention/praeventionskurse'],
    ['KNAPPSCHAFT', 100, 80, V],
    ['Koenig & Bauer BKK', 100, 100, F],
    ['Krones BKK', 80, 200, F],
    ['LKK – Landwirtschaftliche Krankenkasse (SVLFG)', 80, 150, F],
    ['MAHLE BKK', 85, 75, F],
    ['Mercedes-Benz BKK', 90, 150, F],
    ['Merck BKK', 85, 100, F],
    ['mhplus Krankenkasse', 80, 100, F],
    ['mkk – meine krankenkasse', 80, 400, F],
    ['Mobil Krankenkasse', 100, 600, 'https://mobil-krankenkasse.de/unsere-leistungen/gesundheitskurse-und-reisen/gesundheitskurse/gesundheitskurse-ernaehrung.html'],
    ['novitas bkk', 80, 150, F],
    ['Pronova BKK', 100, 100, 'https://www.pronovabkk.de/leistungen/praevention-und-frueherkennung/zuschuss-fuer-gesundheit-und-fitness.html'],
    ['R+V BKK', 100, 100, F],
    ['Salus BKK', 80, 100, F],
    ['SBK Siemens-Betriebskrankenkasse', 75, 80, 'https://www.sbk.org/en/advice-services/prevention-health-promotion/health-offers/health-courses/'],
    ['SECURVITA Krankenkasse', 100, 250, F],
    ['SKD BKK', 100, 150, F],
    ['Südzucker BKK', 100, 130, F],
    ['TK – Techniker Krankenkasse', 80, 150, 'https://www.tk.de/techniker/versicherung/tk-leistungen/weitere-leistungen/praevention/gesundheitskurse/erstattungshoehe-gesundheitskurse-2004196'],
    ['TUI BKK', 85, 155, F],
    ['VIACTIV Krankenkasse', 100, 275, 'https://www.viactiv.de/faq/unterstuetzt-viactiv-auch-online-gesundheitskurse'],
    ['vivida bkk', 80, 150, F],
    ['WMF BKK', 100, 200, F],
    ['ZF BKK', 100, 100, V]
  ];

  function eur(v) { return (v % 1 ? v.toFixed(2).replace('.', ',') : String(v)) + NB + '€'; }
  function e(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }

  function start(box) {
    var id = box.dataset.kasse, preis = document.querySelector('[data-kassenpreis="' + id + '"]');
    var lab = e('label', '', 'Deine Krankenkasse'), sel = e('select'), out = e('div', 'kz-out');
    sel.id = 'kz-' + id; lab.htmlFor = sel.id; out.setAttribute('aria-live', 'polite');
    sel.appendChild(new Option('Kasse auswählen', ''));
    var g1 = e('optgroup'), g2 = e('optgroup'), g3 = e('optgroup');
    g1.label = 'Häufig in der Region'; g2.label = 'Alle gesetzlichen Kassen'; g3.label = 'Sonstige';
    K.forEach(function (k, i) {
      if (REGION.indexOf(k[0]) >= 0) g1.appendChild(new Option(k[0], i));
      g2.appendChild(new Option(k[0], i));
    });
    g3.appendChild(new Option('Privat versichert oder Beihilfe', 'privat'));
    [g1, g2, g3].forEach(function (g) { sel.appendChild(g); });
    box.appendChild(lab); box.appendChild(sel); box.appendChild(out);

    function zeige() {
      out.textContent = '';
      var k = K[sel.value], z = k && k[1] ? Math.min(PREIS * k[1] / 100, k[2], PREIS) : 0;
      if (preis) {
        preis.textContent = eur(PREIS - z);
        preis.appendChild(e('small', '', z ? 'nach Zuschuss, Kurspreis\u00a0' + eur(PREIS) : 'einmalig'));
      }
      box.dispatchEvent(new CustomEvent('kasse', { detail: { zuschuss: z, rest: PREIS - z } }));
      if (!sel.value) { out.appendChild(e('p', '', 'Wähle deine Kasse, dann siehst du deinen Preis nach dem Zuschuss.')); return; }
      if (!z) {
        out.appendChild(e('p', '', k
          ? 'Für diese Kasse gibt es keine verlässliche Angabe. Frag dort nach: „Wie viel zahlt ihr für einen zertifizierten Online-Kurs Ernährung nach § 20 SGB V?“'
          : 'Das regelt dein Tarif. Frag dort nach, ob ein Präventionskurs nach § 20 SGB V bezuschusst wird.'));
        return;
      }
      var p = e('p', 'kz-z'); p.appendChild(e('b', '', 'Bis zu ' + eur(z) + ' Zuschuss')); out.appendChild(p);
      out.appendChild(e('p', '', 'Du zahlst den Kurs zuerst selbst (' + eur(PREIS) + ') und holst dir den Zuschuss danach bei deiner Kasse.'));
      var q = e('p', 'kz-q', 'Stand ' + STAND + ', ohne Gewähr. '), a = e('a', '', k[3] === F ? 'Quelle: Foodiary' : k[3] === V ? 'Quelle: Krankenkasseninfo' : 'Quelle: Website der Kasse');
      a.href = k[3]; a.target = '_blank'; a.rel = 'noopener'; q.appendChild(a); out.appendChild(q);
    }
    sel.addEventListener('change', zeige);
    zeige();
  }
  document.querySelectorAll('[data-kasse]').forEach(start);
})();
