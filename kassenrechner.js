/* Kassenrechner auf ernaehrung.html: geschätzter Zuschuss zum Online-Kurs (§ 20 SGB V).
   Die Eingabe bleibt im Browser, es wird nichts gespeichert oder verschickt.
   p = Anteil in Prozent, max = Höchstbetrag pro Kurs in Euro, q = Quelle.
   Alle Werte zuletzt geprüft am STAND. Beim Ändern bitte Quelle und STAND mitziehen. */
(function () {
  var root = document.getElementById('kassenrechner'); if (!root) return;
  var PREIS = 150, STAND = '29.12.2026';
  var VGL = 'https://www.krankenkasseninfo.de/test/praeventionskurse-fremdanbieter';
  var K = [
    { n: 'AOK Rheinland/Hamburg', s: 'aok solingen köln düsseldorf hamburg', p: 100, max: 100, q: VGL, top: 1 },
    { n: 'Techniker Krankenkasse (TK)', s: 'tk', p: 80, max: 150, q: 'https://www.tk.de/techniker/versicherung/tk-leistungen/weitere-leistungen/praevention/gesundheitskurse/erstattungshoehe-gesundheitskurse-2004196', top: 1 },
    { n: 'BARMER', s: '', p: 100, max: 100, q: 'https://www.barmer.de/unsere-leistungen/kursangebote/kurse-suchen/gesundheitskurssuche', top: 1 },
    { n: 'DAK-Gesundheit', s: '', p: 80, max: 75, q: 'https://www.dak.de/dak/leistungen/praeventionskurse_25678', top: 1 },
    { n: 'BERGISCHE KRANKENKASSE', s: 'solingen bkk', p: 100, max: 280, q: 'https://www.bergische-krankenkasse.de/leistungen-service/leistungen/praevention/sport-und-gesundheitskurse', top: 1 },
    { n: 'IKK classic', s: 'innungskrankenkasse', p: 100, max: 90, q: 'https://www.ikk-classic.de/pk/leistungen/kurse/gesundheitskurse-kosten', top: 1 },
    { n: 'KNAPPSCHAFT', s: '', p: 100, max: 80, q: VGL, top: 1 },
    { n: 'Pronova BKK', s: 'betriebskrankenkasse', p: 100, max: 100, q: 'https://www.pronovabkk.de/leistungen/praevention-und-frueherkennung/zuschuss-fuer-gesundheit-und-fitness.html', top: 1 },
    { n: 'AOK NordWest', s: 'westfalen dortmund', p: 80, max: 250, q: VGL },
    { n: 'BIG direkt gesund', s: '', p: 100, max: 120, q: 'https://www.big-direkt.de/de/leistungen/praeventionskurse-und-sport/praeventionskurse-vor-ort-und-digital' },
    { n: 'HEK – Hanseatische Krankenkasse', s: '', p: 80, max: 75, q: 'https://www.hek.de/erstklassige-leistungen/leistungen-a-z/detail/praeventionskurse/' },
    { n: 'hkk', s: 'handelskrankenkasse', p: 80, max: 100, q: 'https://www.hkk.de/leistungen-und-services/hkk-leistungen/alle-leistungen-von-a-z/gesundheits-und-praeventionskurse' },
    { n: 'KKH Kaufmännische Krankenkasse', s: '', p: 100, max: 150, q: 'https://www.kkh.de/leistungen/praevention-vorsorge/individuelle-praevention/praeventionskurse' },
    { n: 'Mobil Krankenkasse', s: 'bkk mobil oil', p: 100, max: 600, q: 'https://mobil-krankenkasse.de/unsere-leistungen/gesundheitskurse-und-reisen/gesundheitskurse/gesundheitskurse-ernaehrung.html' },
    { n: 'SBK Siemens-Betriebskrankenkasse', s: 'bkk', p: 75, max: 80, q: 'https://www.sbk.org/en/advice-services/prevention-health-promotion/health-offers/health-courses/' },
    { n: 'VIACTIV Krankenkasse', s: 'bkk', p: 100, max: 275, q: 'https://www.viactiv.de/faq/unterstuetzt-viactiv-auch-online-gesundheitskurse' }
  ];
  var ANDERE = { n: 'Andere gesetzliche Kasse', art: 'andere' }, PRIVAT = { n: 'Privat versichert', art: 'privat' };
  var inp = root.querySelector('#krName'), list = root.querySelector('#krListe'), hint = root.querySelector('#krHinweis'), out = root.querySelector('#krErgebnis');
  var gewaehlt = null;
  function norm(t) { return t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function eur(v) { return (v % 1 ? v.toFixed(2).replace('.', ',') : String(v)) + '\u00a0€'; }
  function e(tag, cls, text) { var x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }

  function liste() {
    var worte = norm(inp.value).split(' ').filter(Boolean);
    var treffer = K.filter(function (k) {
      if (!worte.length) return k.top;
      var h = ' ' + norm(k.n + ' ' + k.s);
      return worte.every(function (w) { return h.indexOf(' ' + w) >= 0; });
    });
    hint.textContent = !worte.length ? 'Häufige Kassen in der Region:' : treffer.length ? 'Meinst du diese Kasse?' : 'Diese Kasse ist hier noch nicht hinterlegt.';
    list.textContent = '';
    treffer.concat([ANDERE, PRIVAT]).forEach(function (k) {
      var b = e('button', 'kr-chip' + (k.art ? ' neben' : ''), k.n); b.type = 'button';
      b.setAttribute('aria-pressed', k === gewaehlt ? 'true' : 'false');
      b.addEventListener('click', function () { gewaehlt = k; if (!k.art) inp.value = ''; liste(); zeige(k); springe(); });
      list.appendChild(b);
    });
  }

  /* Handy: Tastatur schließen und zum Ergebnis rollen, es steht dort unter der Liste */
  function springe() {
    if (window.innerWidth > 900) return;
    inp.blur();
    setTimeout(function () { out.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 80);
  }

  function zeige(k) {
    out.textContent = ''; out.classList.add('da');
    out.appendChild(e('p', 'kr-kasse', k.n));
    if (k.art) {
      out.appendChild(e('p', 'kr-text', k.art === 'privat'
        ? 'Private Versicherungen regeln das im Tarif. Frag dort nach, ob ein Präventionskurs nach § 20 SGB V bezuschusst wird.'
        : 'Frag deine Kasse: „Wie viel zahlt ihr für einen zertifizierten Online-Kurs Ernährung nach § 20 SGB V?“.'));
      return;
    }
    var z = Math.min(PREIS * k.p / 100, k.max, PREIS), rest = PREIS - z;
    out.appendChild(e('p', 'kr-label', 'Zuschuss bis zu'));
    out.appendChild(e('p', 'kr-betrag', eur(z)));
    var bar = e('div', 'kr-bar'); bar.setAttribute('aria-hidden', 'true');
    var i = e('i'); i.style.width = (z / PREIS * 100) + '%'; bar.appendChild(i); out.appendChild(bar);
    out.appendChild(e('p', 'kr-text', rest > 0 ? 'Von ' + eur(PREIS) + ' Kursgebühr zahlst du dann noch ' + eur(rest) + ' selbst.' : 'Damit wäre die Kursgebühr von ' + eur(PREIS) + ' voll gedeckt.'));
    var q = e('p', 'kr-quelle', 'Stand ' + STAND + ', ohne Gewähr. '), a = e('a', '', k.q === VGL ? 'Quelle: Krankenkasseninfo' : 'Quelle: Website der Kasse');
    a.href = k.q; a.target = '_blank'; a.rel = 'noopener'; q.appendChild(a); out.appendChild(q);
  }
  inp.addEventListener('input', liste);
  root.querySelector('form').addEventListener('submit', function (ev) { ev.preventDefault(); var b = list.querySelector('.kr-chip'); if (b && inp.value.trim()) b.click(); });
  liste();
})();
