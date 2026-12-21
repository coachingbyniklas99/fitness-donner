/* Verwaltung – Karten: Übersicht (Chips "Nr. 5 von 8"), „Neue Karte ausstellen“, Rechnungen, Rechnungsvorlage.
   Nutzt window.FD_ADMIN aus admin.html. Gerechnet, bezahlt und gemailt wird im Worker (/api/admin/karte/…, /rechnung/…);
   hier ist nur die Oberfläche. */
(function () {
  var A = window.FD_ADMIN;
  if (!A) return;
  var S = { codes: null, byCode: {}, byEmail: {}, loading: null };

  function esc(x) { return A.esc(x); }
  function fd(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : ''; }
  function fk(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' : ''; }
  function pad(n) { return ('0' + n).slice(-2); }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function plusDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return isoOf(d); }
  function eur(c) { return A.eur(c); }
  function fail(e) { if (e && e.message !== 'abgemeldet') A.note(e.message || 'Das hat nicht geklappt.', true); }

  /* ---------- Kartenstände (aus „codes“) ---------- */
  function index() {
    S.byCode = {}; S.byEmail = {};
    (S.codes || []).forEach(function (c) {
      if (c.kind !== 'karte') return;
      S.byCode[c.code] = c;
      var e = String(c.email || '').toLowerCase();
      (S.byEmail[e] = S.byEmail[e] || []).push(c);
      var pe = String(c.person || '').toLowerCase();   /* Karte läuft auf eine andere Person als den Käufer (z. B. Kind) */
      if (pe && pe !== e) (S.byEmail[pe] = S.byEmail[pe] || []).push(c);
    });
  }
  function laden(neu) {
    if (S.loading && !neu) return S.loading;
    S.loading = A.api('codes?q=').then(function (d) {
      S.codes = d.codes || []; index();
      document.dispatchEvent(new CustomEvent('fd:karten'));
      return S.codes;
    }).catch(function (e) { S.loading = null; throw e; });
    return S.loading;
  }

  /* Punkte: done = absolviert, verf = verfallen, now = diese Einheit, booked = gebucht, free = frei */
  function dots(arr) {
    return '<span class="dots" aria-hidden="true">' + arr.map(function (k) { return '<i class="d-' + k + '"></i>'; }).join('') + '</span>';
  }
  function dotRow(total, done, now, booked) {
    var a = [], i;
    for (i = 0; i < total; i++) a.push(i < done ? 'done' : (now && i === done) ? 'now' : i < done + (now ? 1 : 0) + booked ? 'booked' : 'free');
    return dots(a);
  }

  /* Für jeden kommenden Termin mit Karte: Nr. x von y. Reihenfolge nach Datum. */
  function annotate(list) {
    var rank = {};
    list.slice().sort(function (a, b) { return (a.date + a.start) < (b.date + b.start) ? -1 : 1; }).forEach(function (b) {
      b._k = null;
      if (!b.card_code) return;
      var c = S.byCode[b.card_code];
      if (!c) return;
      rank[b.card_code] = (rank[b.card_code] || 0) + 1;
      var nr = (c.done || 0) + (c.manual > 0 ? c.manual : 0) + rank[b.card_code];
      var bookedAfter = Math.max(0, (c.upcoming || 0) - rank[b.card_code]);
      b._k = { offen: c.zahlstatus === 'offen', nr: nr, total: c.total, done: (c.done || 0) + (c.manual > 0 ? c.manual : 0), last: nr >= c.total, code: c.code, name: c.name, email: c.email, booked: bookedAfter, left: c.left };
    });
    return list;
  }

  function chip(b) {
    if (b._k) {
      var k = b._k;
      return '<span class="ch ' + (k.last ? 'ch-letzte' : 'ch-karte') + '"><span class="ch-top"><b>Karte &middot; Nr. ' + k.nr + ' von ' + k.total + '</b>' +
        '<small>' + (k.done === 1 ? '1 absolviert' : k.done + ' absolviert') + (k.last ? ' &middot; letzte Einheit' : '') + '</small></span>' +
        (k.offen ? '<span class="unbez">nicht bezahlt</span>' : '') +
        dotRow(k.total, k.done, true, k.booked) + '</span>';
    }
    if (b.card_code) return '<span class="ch ch-karte"><span class="ch-top"><b>Karte</b><small>' + esc(b.card_code) + '</small></span></span>';
    if (b.voucher_code) return '<span class="ch ch-gut"><span class="ch-top"><b>Gutschein</b></span></span>';
    if (/probe/i.test(b.label || '')) return '<span class="ch ch-probe"><span class="ch-top"><b>Probetraining</b><small>1 von 1</small></span></span>';
    if (/bar|privat/i.test(b.paid || '')) return '<span class="ch ch-bar"><span class="ch-top"><b>Bar / privat</b><small>1 von 1</small></span></span>';
    return '<span class="ch ch-einzel"><span class="ch-top"><b>Einzelstunde</b><small>1 von 1</small></span></span>';
  }

  function legend() {
    return '<details class="legend"><summary>Was bedeuten die Farben? <span>&rsaquo;</span></summary><div class="legend-body">' +
      '<div><span class="ch ch-karte" style="margin:0;padding:3px 9px"><b>Karte</b></span> Nr. 5 von 8: so viele Einheiten sind mit diesem Termin verbraucht. Ausgefüllte Punkte = absolviert.</div>' +
      '<div><span class="ch ch-letzte" style="margin:0;padding:3px 9px"><b>Letzte</b></span> Letzte Einheit der Karte: Zeit für ein Angebot für eine neue Karte.</div>' +
      '<div><span class="ch ch-einzel" style="margin:0;padding:3px 9px"><b>Einzel</b></span> Einzelstunde, 1 von 1.</div>' +
      '<div><span class="ch ch-probe" style="margin:0;padding:3px 9px"><b>Probe</b></span> Probetraining.</div>' +
      '<div><span class="ch ch-gut" style="margin:0;padding:3px 9px"><b>Gutschein</b></span> Bezahlt mit Gutschein.</div>' +
      '<div><span class="ch ch-bar" style="margin:0;padding:3px 9px"><b>Bar</b></span> Bar oder privat bezahlt.</div>' +
      '</div></details>';
  }

  /* ---------- Fenster ---------- */
  var overlay = null;
  function zu() { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); overlay = null; document.body.classList.remove('tm-offen'); }
  function fenster(titel, inner) {
    zu();
    overlay = document.createElement('div');
    overlay.className = 'tm-overlay';
    overlay.innerHTML = '<div class="tm-box kt-box" role="dialog" aria-modal="true"><div class="tm-head"><h2>' + esc(titel) + '</h2>' +
      '<button type="button" class="ad-undo" id="ktZu">Schließen</button></div>' + inner + '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add('tm-offen');
    overlay.querySelector('#ktZu').onclick = zu;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) zu(); });
    return overlay;
  }

  var ZAHL = {
    qr: { ic: '&#128241;', t: 'Vor Ort bezahlen (QR)', d: 'Der Kunde scannt den QR-Code und zahlt sofort per Apple Pay, Karte oder Lastschrift.' },
    lastschrift: { ic: '&#127974;', t: 'Lastschrift', d: 'Der Betrag wird in den nächsten Tagen eingezogen.' },
    ueberweisung: { ic: '&#128228;', t: 'Überweisung auf Rechnung', d: 'Der Kunde überweist bis zum Fälligkeitsdatum.' },
    bar: { ic: '&#128182;', t: 'Schon bezahlt (bar / privat)', d: 'Rechnung wird als bezahlt ausgestellt, nichts weiter offen.' },
    offen: { ic: '&#9203;', t: 'Rechnung folgt später', d: 'Keine Zahlung, keine Rechnung, keine Mail jetzt. Die Karte steht auf „nicht bezahlt“, bis du sie abhakst.' }
  };
  var ZAHL_KURZ = { qr: 'Vor Ort (QR)', lastschrift: 'Lastschrift', ueberweisung: 'Überweisung', bar: 'Bar / bezahlt', offen: 'Rechnung folgt' };

  /* ---------- Neue Karte ausstellen ---------- */
  function ausstellen(v, fertig) {
    v = v || {};
    var F = { person: v.person || '', person_name: v.person_name || '', name: v.name || '', email: v.email || '', card: '', zahlart: '', faellig: '', gueltig: '', preis: '', mail: true, zustimmung: false, termine: [], besch: '', hinweis: '', zhd: '', notiz: '', beschAuto: '', stripeMail: true, opt: null, probe: true };
    var o = fenster('Neue Karte ausstellen', '<div class="ad-empty">L&auml;dt &hellip;</div>');
    var busy = false;

    function optionen() {
      if (!F.orte) A.api('termin/info').then(function (i) { F.orte = (i && i.orte) || []; }).catch(function () { F.orte = []; });
      return A.api('karte/optionen?email=' + encodeURIComponent(F.email || '')).then(function (d) {
        F.opt = d;
        if (!F.card) F.card = (d.letzte_karte && d.karten[d.letzte_karte]) ? d.letzte_karte : (Object.keys(d.karten)[0] || '');
        if (!F.zahlart) F.zahlart = d.zahlart || 'qr';
        if (!F.faellig) F.faellig = d.standard_faellig || plusDays(14);
        if (!F.gueltig) F.gueltig = d.gueltig_bis || plusDays(365);
        if (!F.zhd) F.zhd = F.name;
        return d;
      });
    }

    /* Text der Rechnungszeile: die Vorlage mit eingesetzten Werten, so wie der Worker sie einsetzt.
       Bleibt das Feld bei diesem Standardtext, geht an den Worker nichts (= Vorlage); nur ein geänderter Text wird mitgeschickt. */
    function standardText() {
      var d = F.opt || {}, k = (d.karten || {})[F.card] || {};
      var unit = F.preis !== '' && !isNaN(Number(F.preis)) ? Math.round(Number(F.preis) * 100) : (k.unitCents || 0);
      var map = { karte: k.label || '', einheiten: String(k.sessions || ''), einheitspreis: eur(unit), betrag: eur(unit * (k.sessions || 0)), name: F.name || '' };
      return String((d.vorlage && d.vorlage.beschreibung) || '').replace(/\{(\w+)\}/g, function (m, key) { return map[key] !== undefined ? map[key] : m; });
    }
    function beschHinweis() {
      return F.besch
        ? 'Eigener Text nur f&uuml;r diese Rechnung. <button type="button" class="ad-mini" id="ktBeschReset">Standardtext zur&uuml;ck</button>'
        : 'Das ist der Standardtext deiner Rechnungen. &Auml;nder ihn, wenn diese Rechnung etwas anderes sagen soll (z.&nbsp;B. &bdquo;Mitarbeiter Coaching &hellip;&ldquo;).';
    }
    /* Stripe kann die Rechnungsmail nur bei offenen Rechnungen senden: Überweisung, Lastschrift ohne Mandat */
    function stripeOk() {
      var d = F.opt; if (!d) return false;
      return F.zahlart === 'ueberweisung' || (F.zahlart === 'lastschrift' && !d.mandat);
    }
    function summe() {
      var k = F.opt && F.opt.karten[F.card]; if (!k) return 0;
      var unit = F.preis !== '' && !isNaN(Number(F.preis)) ? Math.round(Number(F.preis) * 100) : k.unitCents;
      return unit * k.sessions;
    }
    function abzug() {
      var p = F.opt && F.opt.probe_gutschrift; if (!p || F.probe === false) return 0;
      return Math.min(p.cents, summe());
    }
    /* Termine gleich beim Ausstellen: Zeilen wie beim „Termine eintragen“-Dialog */
    function isoPlus(iso, n) { var p = String(iso).split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n); return isoOf(d); }
    function dauerOpt(sel) { var l = [30, 45, 60, 75, 90, 120]; if (l.indexOf(sel) === -1) { l.push(sel); l.sort(function (a, b) { return a - b; }); } return l.map(function (m) { return '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + m + ' Minuten</option>'; }).join(''); }
    function ortOpt(sel) { return (F.orte || []).map(function (x) { return '<option value="' + esc(x.city) + '"' + (x.city === sel ? ' selected' : '') + '>' + esc(x.city) + ' &middot; ' + esc(x.place) + '</option>'; }).join(''); }
    function termineOk() { return F.zahlart !== 'qr' && F.zahlart !== 'offen'; }
    function termineSumme() {
      var k = F.opt && F.opt.karten[F.card] || {}, n = F.termine.length;
      if (!n) return 'Ohne Termine bekommt der Kunde den Knopf &bdquo;Ersten Termin buchen&ldquo;.';
      return n + (n === 1 ? ' Einheit wird' : ' Einheiten werden') + ' von der Karte abgezogen &ndash; sie hat ' + (k.sessions || 0) + (n > (k.sessions || 0) ? ' (zu wenig!)' : '') + '. Die Termine stehen in der Karten-Mail und im Mitgliederbereich.';
    }
    function termineRows() {
      return F.termine.map(function (r, i) {
        return '<div class="tm-row" data-i="' + i + '"><span class="tm-nr">' + (i + 1) + '</span>' +
          '<input type="date" class="r-date" min="' + plusDays(0) + '" value="' + esc(r.date) + '" aria-label="Tag ' + (i + 1) + '">' +
          '<input type="time" class="r-start" step="300" value="' + esc(r.start) + '" aria-label="Beginn ' + (i + 1) + '">' +
          '<select class="r-min" aria-label="Dauer ' + (i + 1) + '">' + dauerOpt(r.minutes) + '</select>' +
          '<select class="r-ort" aria-label="Ort ' + (i + 1) + '">' + ortOpt(r.ort) + '</select>' +
          '<button type="button" class="tm-del" data-del="' + i + '" aria-label="Termin ' + (i + 1) + ' entfernen">&times;</button></div>';
      }).join('');
    }
    function termineHtml() {
      return '<div class="kt-sec" id="ktTermine"><span class="kt-lab">Termine gleich eintragen <span class="ad-meta" style="margin:0">optional</span></span>' +
        '<div class="tm-rows" id="ktRows">' + termineRows() + '</div>' +
        '<button type="button" class="ad-mini" id="ktTAdd">+ ' + (F.termine.length ? 'Weiteren Termin' : 'Termin') + '</button>' +
        '<div class="tm-sum" id="ktTSum" style="margin-top:8px">' + termineSumme() + '</div></div>';
    }
    function termineVerdrahten() {
      var box = o.querySelector('#ktRows'); if (!box) return;
      function neu() {
        box.innerHTML = termineRows();
        o.querySelector('#ktTSum').innerHTML = termineSumme();
        o.querySelector('#ktTAdd').innerHTML = '+ ' + (F.termine.length ? 'Weiteren Termin' : 'Termin');
        var k = F.opt && F.opt.karten[F.card] || {};
        o.querySelector('#ktTSum').className = 'tm-sum' + (F.termine.length > (k.sessions || 0) ? ' bad' : '');
        Array.prototype.forEach.call(box.querySelectorAll('.tm-row'), function (el) {
          var i = Number(el.getAttribute('data-i'));
          el.querySelector('.r-date').oninput = function () { F.termine[i].date = this.value; };
          el.querySelector('.r-start').oninput = function () { F.termine[i].start = this.value; };
          el.querySelector('.r-min').onchange = function () { F.termine[i].minutes = Number(this.value); };
          el.querySelector('.r-ort').onchange = function () { F.termine[i].ort = this.value; };
          el.querySelector('.tm-del').onclick = function () { F.termine.splice(i, 1); neu(); schritteAktualisieren(); };
        });
      }
      o.querySelector('#ktTAdd').onclick = function () {
        var l = F.termine[F.termine.length - 1];
        F.termine.push({ date: l && l.date ? isoPlus(l.date, 7) : '', start: l ? l.start : '10:00', minutes: l ? l.minutes : 60, ort: l ? l.ort : ((F.orte && F.orte[0] && F.orte[0].city) || 'Solingen') });
        neu(); schritteAktualisieren();
      };
      neu();
    }
    function schritte() {
      var d = F.opt, k = d.karten[F.card] || {}, mandatFehlt = F.zahlart === 'lastschrift' && !d.mandat, sm = summe();
      if (F.zahlart === 'offen') {
        return ['Karte mit Code wird angelegt (' + esc(k.label || '') + ', gültig bis ' + esc(fd(F.gueltig)) + ', Wert ' + eur(sm) + ').',
          'Status: <b>nicht bezahlt</b>. Es wird keine Rechnung erstellt und <b>keine Mail</b> verschickt.',
          (abzug() > 0 ? 'Probetraining-Gutschrift (&minus;' + eur(abzug()) + ') wird abgezogen &ndash; schreibe die Rechnung sp&auml;ter &uuml;ber <b>' + eur(sm - abzug()) + '</b>.' : ''),
          'Danach trägst du die Termine ein &ndash; alle auf einmal, der Kunde bekommt <b>eine</b> Mail mit allen Terminen und dem Hinweis auf die fehlenden Rechnungsangaben.',
          'Sobald du die Rechnung geschrieben hast, trägst du die Nummer ein und markierst die Karte als bezahlt.'].filter(Boolean);
      }
      var l = ['Karte mit Code wird angelegt (' + esc(k.label || '') + ', gültig bis ' + esc(fd(F.gueltig)) + ').',
        F.zahlart === 'bar' ? 'Rechnung über ' + eur(sm - abzug()) + ' wird erstellt und gleich als bezahlt markiert.' : 'Rechnung über ' + eur(sm - abzug()) + ' wird erstellt (wie deine bisherigen Rechnungen).'];
      if (termineOk() && F.termine.length) l.push('<b>' + F.termine.length + (F.termine.length === 1 ? ' Termin wird' : ' Termine werden') + ' gleich eingetragen</b> (Kalender, Erinnerungen) und von der Karte abgezogen. Sie stehen in der Karten-Mail.');
      if (abzug() > 0) l.push('Darin enthalten: Abzug <b>Probetraining &minus;' + eur(abzug()) + '</b> (Kartenpreis ' + eur(sm) + ').');
      if (F.zahlart === 'qr') {
        l.push('Du bekommst sofort einen <b>QR-Code</b>. Der Kunde scannt ihn und bezahlt mit Apple Pay, Karte oder Lastschrift.');
        l.push(F.mail ? 'Sobald bezahlt wird, geht die Mail an <b>' + esc(F.email || '…') + '</b> raus (Code, Rechnung als PDF, Widerrufsbelehrung).' : 'Keine Mail an den Kunden (du gibst ihm den Code selbst).');
      } else {
        if (F.zahlart === 'lastschrift') l.push(mandatFehlt ? '<b>Achtung:</b> Es ist kein Lastschrift-Mandat gespeichert &ndash; siehe Hinweis oben.' : 'Der Betrag wird in den nächsten Tagen per Lastschrift eingezogen.');
        if (F.zahlart === 'ueberweisung') l.push('Der Kunde soll bis zum <b>' + esc(fd(F.faellig)) + '</b> überweisen.');
        if (stripeOk() && F.stripeMail) {
          l.push('Mail von <b>Stripe</b> an <b>' + esc(F.email || '…') + '</b>: die Rechnung im Stripe-Design.');
          l.push(F.mail ? 'Zweite Mail von dir: Karte aktiv' + (F.termine.length ? ' mit ' + (F.termine.length === 1 ? 'dem Termin' : 'allen ' + F.termine.length + ' Terminen') : '') + ', Mitgliederbereich und Widerrufsbelehrung als PDF (ohne Rechnungsanhang).' : 'Keine Terminmail &ndash; du gibst dem Kunden den Code selbst. Er bekommt dann auch keine Widerrufsbelehrung von dir.');
        } else {
          l.push(!F.mail ? 'Keine Mail an den Kunden (du gibst ihm den Code selbst).' : 'Mail an <b>' + esc(F.email || '…') + '</b> mit Code, Rechnung (PDF), Zahlungshinweis und Widerrufsbelehrung.');
        }
      }
      return l;
    }
    function schritteAktualisieren() {
      var ol = o.querySelector('.kt-steps ol'); if (ol && F.opt) ol.innerHTML = schritte().map(function (x) { return '<li>' + x + '</li>'; }).join('');
    }
    function zeigen() {
      var d = F.opt, k = d.karten[F.card] || {}, mandatFehlt = F.zahlart === 'lastschrift' && !d.mandat, off = F.zahlart === 'offen';
      var kartenHtml = Object.keys(d.karten).map(function (key) {
        var c = d.karten[key];
        return '<button type="button" class="kt-o' + (key === F.card ? ' on' : '') + '" data-card="' + esc(key) + '"><b>' + esc(c.label) + '</b><span class="pr">' + eur(c.unitCents * c.sessions) + '</span><span>' + c.sessions + ' Einheiten &middot; ' + eur(c.unitCents) + ' pro Einheit</span></button>';
      }).join('');
      var zahlHtml = ['qr', 'lastschrift', 'ueberweisung', 'bar', 'offen'].map(function (z) {
        return '<button type="button" class="kt-o' + (z === F.zahlart ? ' on' : '') + '" data-zahl="' + z + '"><span class="ic">' + ZAHL[z].ic + '</span><div><b>' + ZAHL[z].t + '</b><span>' + ZAHL[z].d + '</span></div>' +
          (z === d.zahlart ? '<em>' + (d.zahlart_hinweis ? 'zuletzt' : 'Standard') + '</em>' : '') + '</button>';
      }).join('');
      var s = summe();
      F.beschAuto = standardText();
      var body =
        '<div class="kt-sec"><label class="kt-lab" for="ktName">Kunde</label>' +
        '<div class="kt-two"><div class="ad-field" style="margin:0 0 10px"><input type="text" id="ktName" placeholder="Name" autocomplete="off" value="' + esc(F.name) + '"></div>' +
        '<div class="ad-field" style="margin:0 0 10px"><input type="email" id="ktMail" placeholder="E-Mail" autocomplete="off" value="' + esc(F.email) + '"></div></div>' +
        '<div id="ktSug"></div>' +
        (F.person ? '<div class="kc-nudge" style="margin-top:0"><span>Die Karte l&auml;uft auf <b>' + esc(F.person_name || 'die trainierte Person') + '</b>. Rechnung und Mails gehen an den Zahler (<b>' + esc(F.name) + '</b>).</span></div>' : '') + '</div>' +
        '<div class="kt-sec"><span class="kt-lab">Welche Karte?</span><div class="kt-opts two">' + kartenHtml + '</div></div>' +
        (d.probe_gutschrift ? '<div class="kt-sec"><label class="ak-check"><input type="checkbox" id="ktProbe"' + (F.probe !== false ? ' checked' : '') + '> <span><b>Probetraining anrechnen:</b> Der Kunde hatte ein bezahltes Probetraining. &minus;' + eur(d.probe_gutschrift.cents) + ' werden von dieser Karte abgezogen &ndash; Rechnung dann &uuml;ber <b>' + eur(s - abzug()) + '</b>.</span></label></div>' : '') +
        '<div class="kt-sec"><span class="kt-lab">Wie bezahlt der Kunde?</span><div class="kt-pay">' + zahlHtml + '</div>' +
        (d.zahlart_hinweis ? '<div class="ad-meta" style="margin-top:8px">' + esc(d.zahlart_hinweis) + '</div>' : '') +
        (mandatFehlt ? '<div class="kt-warn">F&uuml;r diesen Kunden ist kein SEPA-Mandat gespeichert, deshalb kann ich nicht einfach abbuchen. Beim Klick schicke ich ihm stattdessen die Rechnung mit Zahlungslink (dort w&auml;hlt er Lastschrift oder &Uuml;berweisung). Tipp: Im Kundenprofil kannst du ein Mandat anfordern (Knopf &bdquo;Mandat anfordern&ldquo;). Neue Online-K&auml;ufe mit Lastschrift speichern es k&uuml;nftig automatisch.</div>' : '') + '</div>' +
        (F.zahlart !== 'bar' && F.zahlart !== 'qr' && F.zahlart !== 'offen' ? '<div class="kt-sec" id="ktFaellig"' + (F.zahlart === 'lastschrift' && !mandatFehlt ? ' hidden' : '') + '><div class="ad-field" style="margin:0"><label for="ktFael">Zahlung f&auml;llig am</label><input type="date" id="ktFael" min="' + plusDays(0) + '" value="' + esc(F.faellig) + '"></div></div>' : '') +
        (!off ? '<div class="kt-sec"><div class="ad-field" style="margin:0"><label for="ktBesch">Text auf der Rechnung</label><input type="text" id="ktBesch" autocomplete="off" value="' + esc(F.besch || F.beschAuto) + '"><div class="ad-meta" id="ktBeschHint" style="margin:6px 0 0">' + beschHinweis() + '</div></div></div>' : '') +
        (off ? '<div class="kt-sec"><div class="kt-two">' +
          '<div class="ad-field"><label for="ktPreis">Preis pro Einheit (&euro;) <span class="ad-meta" style="margin:0">optional</span></label><input type="number" id="ktPreis" min="0" step="0.01" placeholder="' + ((k.unitCents || 0) / 100) + '" value="' + esc(F.preis) + '"></div>' +
          '<div class="ad-field"><label for="ktBis">Gültig bis</label><input type="date" id="ktBis" value="' + esc(F.gueltig) + '"></div></div>' +
          '<div class="ad-field"><label for="ktNotiz">Notiz (nur für dich)</label><input type="text" id="ktNotiz" placeholder="z. B. Rechnung nach Absprache, Preis noch offen" value="' + esc(F.notiz) + '"></div>' +
          '<p class="ad-hint" style="margin:0">Der Kunde bekommt jetzt keine Mail. Die Mail mit allen Terminen (und dem Hinweis auf die Rechnungsangaben) schickst du beim Eintragen der Termine.</p></div>' : '<details class="pf-d" style="margin-bottom:14px"><summary>Rechnung anpassen <span class="ad-meta" style="margin:0">optional</span></summary><div class="pf-in">' +
        '<div class="kt-two"><div class="ad-field"><label for="ktPreis">Preis pro Einheit (&euro;)</label><input type="number" id="ktPreis" min="0" step="0.01" placeholder="' + ((k.unitCents || 0) / 100) + '" value="' + esc(F.preis) + '"></div>' +
        '<div class="ad-field"><label for="ktBis">Gültig bis</label><input type="date" id="ktBis" value="' + esc(F.gueltig) + '"></div></div>' +
        '<div class="ad-field"><label for="ktZhd">z. Hd. (Name auf der Rechnung)</label><input type="text" id="ktZhd" value="' + esc(F.zhd) + '"></div>' +
        '<div class="ad-field"><label for="ktHinw">Zusatzhinweis in der Mail (optional)</label><input type="text" id="ktHinw" value="' + esc(F.hinweis) + '"></div>' +
        '<label class="ak-check"><input type="checkbox" id="ktZust"' + (F.zustimmung ? ' checked' : '') + '> Der Kunde hat ausdr&uuml;cklich zugestimmt, dass das Training schon vor Ablauf der 14 Tage beginnt (z.&nbsp;B. per WhatsApp)</label>' +
        '</div></details>' +
        (termineOk() ? termineHtml() : '') +
        '<label class="tm-check" style="margin-top:0"><input type="checkbox" id="ktMailOn"' + (F.mail ? ' checked' : '') + '> ' + (stripeOk() ? 'Karten-Mail senden (Karte aktiv, Termine, Mitgliederbereich, Widerrufsbelehrung als PDF)' : 'Kunden per Mail informieren') + '</label>' +
        (stripeOk() ? '<label class="tm-check" style="margin-top:0"><input type="checkbox" id="ktStripeMail"' + (F.stripeMail ? ' checked' : '') + '> <span>Rechnung direkt von Stripe senden (Stripe-Design, mit Zahlungsinfos). Unabh&auml;ngig von der Terminmail.</span></label>' : '') +
        '<details class="pf-d" id="ktPrevBox"><summary>So sieht die Mail aus</summary><div class="pf-in"><div id="ktPrev" class="ad-meta">Wird beim &Ouml;ffnen geladen &hellip;</div></div></details>') +
        '<div class="kt-steps"><h4>Das passiert beim Klick</h4><ol>' + schritte().map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>' +
        '<div class="tm-msg" id="ktMsg"></div>' +
        '<div class="kt-sticky"><button type="button" class="btn btn-blitz" id="ktGo"' + (!F.email || !F.name ? ' disabled' : '') + '>' + (off ? 'Karte anlegen (Rechnung folgt)' : F.zahlart === 'qr' ? 'Karte ausstellen &amp; QR-Code zeigen' : mandatFehlt ? 'Karte ausstellen &amp; Rechnung mit Zahlungslink senden' : F.mail ? 'Karte ausstellen &amp; Rechnung senden' : 'Karte ausstellen (ohne Mail)') + '</button><button type="button" class="ad-danger" id="ktForce" hidden style="margin-left:8px">Trotzdem eintragen</button></div>';
      o.querySelector('.tm-box').innerHTML = '<div class="tm-head"><h2>Neue Karte ausstellen</h2><button type="button" class="ad-undo" id="ktZu">Schlie&szlig;en</button></div>' + body;
      verdrahten();
    }

    function lesen() {
      var q = function (id) { var e = o.querySelector('#' + id); return e ? e.value : null; };
      if (q('ktName') !== null) F.name = q('ktName');
      if (q('ktMail') !== null) F.email = q('ktMail').trim();
      if (q('ktFael') !== null) F.faellig = q('ktFael');
      if (q('ktPreis') !== null) F.preis = q('ktPreis');
      if (q('ktBis') !== null) F.gueltig = q('ktBis');
      if (q('ktZhd') !== null) F.zhd = q('ktZhd');
      var bv = q('ktBesch');
      if (bv !== null) F.besch = (bv.trim() === '' || bv.trim() === F.beschAuto) ? '' : bv;
      if (q('ktNotiz') !== null) F.notiz = q('ktNotiz');
      if (q('ktHinw') !== null) F.hinweis = q('ktHinw');
      var m = o.querySelector('#ktMailOn'); if (m) F.mail = m.checked;
      var z = o.querySelector('#ktZust'); if (z) F.zustimmung = z.checked;
      var pr = o.querySelector('#ktProbe'); if (pr) F.probe = pr.checked;
      var sm = o.querySelector('#ktStripeMail'); if (sm) F.stripeMail = sm.checked;
    }
    function bodyFor(extra) {
      var b = { name: F.name, email: F.email, card: F.card, zahlart: F.zahlart, faellig: F.zahlart === 'bar' || F.zahlart === 'qr' ? '' : F.faellig, gueltig_bis: F.gueltig, mail: F.mail,
        zustimmung: F.zustimmung, zhd: F.zhd, beschreibung: F.besch, hinweis: F.hinweis, stripe_mail: stripeOk() && F.stripeMail };
      if (termineOk() && F.termine.length) b.termine = F.termine.map(function (r) { return { date: r.date, start: r.start, minutes: Number(r.minutes), ort: r.ort }; });
      if (F.person) { b.person = F.person; b.person_name = F.person_name; }
      if (F.opt && F.opt.probe_gutschrift) b.probe_anrechnen = F.probe !== false;
      if (F.preis !== '' && !isNaN(Number(F.preis))) b.einheitspreis = Number(F.preis);
      if (F.zahlart === 'offen') { b.mail = false; b.notiz = F.notiz; }
      if (extra) for (var k in extra) b[k] = extra[k];
      return b;
    }

    function verdrahten() {
      o.querySelector('#ktZu').onclick = zu;
      termineVerdrahten();
      Array.prototype.forEach.call(o.querySelectorAll('[data-card]'), function (b) { b.onclick = function () { lesen(); F.card = b.getAttribute('data-card'); zeigen(); }; });
      Array.prototype.forEach.call(o.querySelectorAll('[data-zahl]'), function (b) { b.onclick = function () { lesen(); F.zahlart = b.getAttribute('data-zahl'); zeigen(); }; });
      ['ktName', 'ktMail', 'ktPreis', 'ktBis', 'ktFael', 'ktZhd', 'ktBesch', 'ktHinw', 'ktNotiz'].forEach(function (id) {
        var e = o.querySelector('#' + id); if (e) e.oninput = function () {
          lesen();
          if (id === 'ktBesch') beschAnzeige();
          else { var be = o.querySelector('#ktBesch'); if (be && !F.besch) { F.beschAuto = standardText(); be.value = F.beschAuto; } }   /* Standardtext folgt Preis und Name */
          schritteAktualisieren(); var go = o.querySelector('#ktGo'); if (go) go.disabled = !F.email || !F.name;
        };
      });
      function beschVerdrahten() {
        var r = o.querySelector('#ktBeschReset');
        if (r) r.onclick = function () { F.besch = ''; F.beschAuto = standardText(); var e = o.querySelector('#ktBesch'); if (e) e.value = F.beschAuto; beschAnzeige(); };
      }
      function beschAnzeige() { var h = o.querySelector('#ktBeschHint'); if (h) { h.innerHTML = beschHinweis(); beschVerdrahten(); } }
      beschVerdrahten();
      Array.prototype.forEach.call(o.querySelectorAll('#ktMailOn,#ktStripeMail,#ktZust,#ktProbe'), function (e) { e.onchange = function () { lesen(); zeigen(); }; });
      var mailEl = o.querySelector('#ktMail');
      mailEl.onchange = function () { lesen(); F.zahlart = ''; F.faellig = ''; optionen().then(zeigen).catch(fail); };
      // Kundensuche beim Tippen im Namensfeld
      var nameEl = o.querySelector('#ktName'), sug = o.querySelector('#ktSug'), t = null;
      nameEl.addEventListener('input', function () {
        clearTimeout(t);
        var q = nameEl.value.trim();
        if (q.length < 2 || v.email) { sug.innerHTML = ''; return; }
        t = setTimeout(function () {
          A.api('kunden/liste?q=' + encodeURIComponent(q)).then(function (d) {
            d.kunden = d.kunden.filter(function (k) { return !k.intern; });   /* Kunden ohne E-Mail haben keine Rechnungsadresse */
            sug.innerHTML = d.kunden.slice(0, 5).length ? '<div class="kt-sug">' + d.kunden.slice(0, 5).map(function (k, i) { return '<button type="button" data-i="' + i + '">' + esc(k.name || k.email) + '<small>' + esc(k.email) + '</small></button>'; }).join('') + '</div>' : '';
            Array.prototype.forEach.call(sug.querySelectorAll('[data-i]'), function (b) {
              b.onclick = function () { var k = d.kunden[Number(b.getAttribute('data-i'))]; F.person = ''; F.person_name = ''; F.name = k.name || ''; F.email = k.email; F.zhd = F.name; F.zahlart = ''; F.faellig = ''; optionen().then(zeigen).catch(fail); };
            });
          }).catch(function () {});
        }, 250);
      });
      var pb = o.querySelector('#ktPrevBox') || {};
      pb.ontoggle = function () {
        if (!pb.open) return;
        lesen();
        var box = o.querySelector('#ktPrev'); box.textContent = 'Lädt …';
        A.api('karte/vorschau', { body: bodyFor() }).then(function (r) {
          box.innerHTML = '<div class="ad-meta" style="margin:0 0 8px"><b>Betreff:</b> ' + esc(r.betreff) + '</div><div class="ad-meta" style="margin:0 0 8px"><b>Rechnung:</b> ' + esc(r.rechnung_text) + ' &middot; ' + eur(r.cents) + '</div><iframe class="kt-frame" sandbox="" title="Mail-Vorschau"></iframe>';
          box.querySelector('iframe').srcdoc = r.html;
        }).catch(function (e) { box.textContent = (e && e.message) || 'Vorschau nicht möglich.'; });
      };
      function senden(force) {
        if (busy) return;
        lesen();
        var msg = o.querySelector('#ktMsg'), go = o.querySelector('#ktGo'), fb = o.querySelector('#ktForce');
        msg.className = 'tm-msg'; msg.textContent = ''; if (fb) fb.hidden = true;
        if (termineOk()) {
          for (var i = 0; i < F.termine.length; i++) {
            if (!F.termine[i].date || !F.termine[i].start) { msg.className = 'tm-msg bad'; msg.textContent = 'Bitte bei Termin ' + (i + 1) + ' Tag und Uhrzeit angeben (oder den Termin mit × entfernen).'; return; }
          }
          var kk = F.opt.karten[F.card] || {};
          if (F.termine.length > (kk.sessions || 0)) { msg.className = 'tm-msg bad'; msg.textContent = 'Die Karte hat nur ' + kk.sessions + ' Einheiten, du hast ' + F.termine.length + ' Termine gewählt.'; return; }
        }
        busy = true; go.disabled = true; go.textContent = 'Moment …';
        var mandatFehlt = F.zahlart === 'lastschrift' && !F.opt.mandat;
        var extra = mandatFehlt ? { zahlungslink: true } : {};
        if (force === true) extra.termine_force = true;
        A.api('karte/neu', { body: bodyFor(extra) }).then(function (r) {
          busy = false; laden(true).catch(function () {});
          fertig && fertig(r);
          if (r.qr && r.qr.url) qrAnzeigen(r); else erfolg(r);
        }).catch(function (e) {
          busy = false; go.disabled = false; go.innerHTML = 'Nochmal versuchen';
          if (e && e.message === 'abgemeldet') return;
          msg.className = 'tm-msg bad'; msg.textContent = (e && e.message) || 'Das hat nicht geklappt.';
          if (e && F.termine.length && /belegt|gesperrt/.test(e.message || '') && fb) fb.hidden = false;
        });
      }
      o.querySelector('#ktGo').onclick = function () { senden(false); };
      var fbtn = o.querySelector('#ktForce'); if (fbtn) fbtn.onclick = function () { senden(true); };
    }

    function erfolg(r) {
      var inner = '<div class="kt-ok"><div class="tick">&#10003;</div><h2 style="margin:0">Karte ausgestellt</h2>' +
        '<div class="code">' + esc(r.code) + '</div><div class="ad-meta">' + esc(r.label || '') + ' &middot; ' + eur(r.cents || 0) + '</div></div>' +
        '<div class="kt-steps" style="margin-top:18px"><h4>Erledigt</h4><ol>' +
        '<li>Karte angelegt, g&uuml;ltig bis ' + esc(fd(r.gueltig_bis)) + '.</li>' +
        (r.rechnung ? '<li>Rechnung ' + esc(r.rechnung.nummer || '') + ' erstellt' + (r.rechnung.status === 'paid' ? ' (bezahlt)' : '') + '.</li>' : '<li>Noch keine Rechnung &ndash; Status: <b>nicht bezahlt</b>.</li>') +
        (r.zahlung_text ? '<li>' + esc(r.zahlung_text) + '</li>' : '') +
        (r.termine > 0 ? '<li>' + r.termine + (r.termine === 1 ? ' Termin eingetragen (Kalender, Erinnerung).' : ' Termine eingetragen (Kalender, Erinnerungen).') + '</li>' : '') +
        (r.termine_fehler ? '<li class="bad">' + esc(r.termine_fehler) + '</li>' : '') +
        (r.stripe_mail ? '<li>Rechnung von Stripe an ' + esc(F.email) + ' geschickt.</li>' : '') +
        '<li>' + (r.mail ? (r.stripe_mail ? 'Terminmail' : 'Mail') + ' an ' + esc(F.email) + ' ist raus.' : r.zahlstatus === 'offen' ? 'Noch keine Mail an den Kunden &ndash; die geht mit den Terminen raus (eine Mail für alle).' : (r.stripe_mail ? 'Keine Terminmail verschickt.' : 'Keine Mail verschickt.')) + '</li></ol></div>' +
        '<div class="tm-actions" style="margin-top:6px"><button type="button" class="btn btn-blitz" id="ktTermin">' + (r.zahlstatus === 'offen' ? 'Termine eintragen' : r.termine > 0 ? 'Weitere Termine eintragen' : 'Ersten Termin eintragen') + '</button>' +
        (r.rechnung && r.rechnung.url ? '<a class="ad-mini" target="_blank" rel="noopener" href="' + esc(r.rechnung.url) + '">Rechnung ansehen</a>' : '') +
        '<button type="button" class="ad-mini" id="ktFertig">Fertig</button></div>';
      o.querySelector('.tm-box').innerHTML = '<div class="tm-head"><h2>&nbsp;</h2><button type="button" class="ad-undo" id="ktZu">Schlie&szlig;en</button></div>' + inner;
      o.querySelector('#ktZu').onclick = zu;
      o.querySelector('#ktFertig').onclick = zu;
      o.querySelector('#ktTermin').onclick = function () { zu(); if (window.FDTermine) window.FDTermine.eintragen({ code: r.code, art: 'karte', name: F.name, email: F.email }, function () { document.dispatchEvent(new CustomEvent('fd:neu')); }); };
    }

    /* ---- Vor Ort bezahlen: QR-Code zeigen, auf die Zahlung warten ---- */
    function qrSvg(url) {
      if (typeof window.qrcode !== 'function') return '';
      var q = window.qrcode(0, 'M'); q.addData(url); q.make();
      return q.createSvgTag({ cellSize: 1, margin: 3, scalable: true });
    }
    function kopieren(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
      return new Promise(function (ok, no) {
        var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
        try { document.execCommand('copy') ? ok() : no(); } catch (e) { no(e); } document.body.removeChild(t);
      });
    }
    function qrAnzeigen(r) {
      var url = r.qr.url, id = r.qr.id, timer = null, aus = false, laeuft = false, ende = false, start = Date.now(), gesehen = null;
      var vorname = String(F.name || '').trim().split(/\s+/)[0] || '';
      var mailAn = r.qr.mail_nach_zahlung !== false;
      var svg = qrSvg(url);
      var box = o.querySelector('.tm-box');
      box.innerHTML = '<div class="tm-head"><h2>Kunde scannt &amp; bezahlt</h2><button type="button" class="ad-undo" id="ktZu">Schlie&szlig;en</button></div>' +
        '<div class="qr-wrap" id="qrWrap">' +
        '<div class="qr-sum"><b>' + esc(r.label || '') + '</b> &middot; ' + eur(r.cents || 0) + '<small>' + esc(F.name) + '</small></div>' +
        '<div class="qr-code" id="qrCode">' + (svg || '<div class="ad-empty">QR-Code konnte nicht erzeugt werden &ndash; nutze unten &bdquo;Link kopieren&ldquo;.</div>') + '</div>' +
        '<div class="qr-state wait" id="qrState"><span class="qr-dot"></span><span id="qrStateT">Warte auf Zahlung &hellip;</span></div>' +
        '<p class="qr-hint" id="qrHint">Mit der Handy-Kamera scannen &ndash; die Seite &ouml;ffnet sich, dann Apple&nbsp;Pay, Karte oder Lastschrift w&auml;hlen. ' + (mailAn ? 'Die Mail mit dem Code geht automatisch raus, sobald bezahlt wird.' : 'Es geht keine Mail raus, du gibst den Code selbst weiter.') + '</p>' +
        '</div>' +
        '<div class="qr-share" id="qrShare"><div class="kt-lab">Kunde nicht vor Ort? Link schicken</div><div class="tm-actions" style="margin:0">' +
        '<button type="button" class="ad-mini" id="qrCopy">Link kopieren</button>' +
        '<button type="button" class="ad-mini" id="qrWa">Per WhatsApp</button>' +
        '<button type="button" class="ad-mini" id="qrMail">Per Mail an ' + esc(F.email) + '</button></div>' +
        '<p class="ad-meta" style="margin:10px 0 0">Schlie&szlig;t du das Fenster, bleibt die Rechnung unter Mehr &rarr; Rechnungen offen. Sobald sie bezahlt wird, geht die Mail trotzdem raus.</p></div>' +
        '<div class="tm-actions" id="qrDone" style="margin-top:14px" hidden></div>';

      function stop() { aus = true; if (timer) clearTimeout(timer); }
      var obs = null;
      box.querySelector('#ktZu').onclick = function () { stop(); zu(); };
      overlay.addEventListener('click', function (e) { if (e.target === overlay) stop(); });

      box.querySelector('#qrCopy').onclick = function () { kopieren(url).then(function () { A.note('Link kopiert.'); }, function () { A.note('Kopieren nicht möglich – bitte den Link von Hand markieren.', true); }); };
      box.querySelector('#qrWa').onclick = function () {
        var t = 'Hallo' + (vorname ? ' ' + vorname : '') + ', hier ist der Link zur Zahlung deiner ' + (r.label || 'Karte') + ' (' + eur(r.cents || 0) + '): ' + url;
        window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
      };
      box.querySelector('#qrMail').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Sende …';
        A.api('rechnung/link-senden', { body: { id: id } }).then(function () { b.textContent = 'Mail gesendet ✓'; A.note('Zahlungslink per Mail gesendet.'); })
          .catch(function (e) { b.disabled = false; b.textContent = 'Per Mail an ' + F.email; fail(e); });
      };

      function fertigAnzeige(d) {
        var st = box.querySelector('#qrState'), tx = box.querySelector('#qrStateT');
        var proc = d.status === 'processing';
        st.className = 'qr-state ok'; box.querySelector('#qrWrap').classList.add('bezahlt');
        tx.innerHTML = proc ? '&#10003; Lastschrift ausgel&ouml;st' : '&#10003; Bezahlt';
        var hint = box.querySelector('#qrHint');
        var mailText = !mailAn ? 'Keine Mail verschickt.' : d.mail_fehler ? 'Die Mail ging nicht raus – bitte schick dem Kunden den Code selbst.' : 'Mail mit Code und Rechnung an ' + esc(F.email) + ' ist raus.';
        hint.innerHTML = (proc ? 'Der Kunde hat die Lastschrift bestätigt, das Geld ist in ein paar Tagen da. Die Karte ist aktiv. ' : 'Danke, die Zahlung ist angekommen. ') + mailText +
          '<br><span class="qr-codeline">Code: <b>' + esc(r.code) + '</b></span>';
        box.querySelector('#qrShare').hidden = true;
        var qc = box.querySelector('#qrCode'); qc.classList.add('done'); qc.innerHTML = '<div class="qr-tick">&#10003;</div>';
        var dn = box.querySelector('#qrDone'); dn.hidden = false;
        dn.innerHTML = '<button type="button" class="btn btn-blitz" id="ktTermin">Ersten Termin eintragen</button><button type="button" class="ad-mini" id="ktFertig">Fertig</button>';
        dn.querySelector('#ktFertig').onclick = function () { zu(); };
        dn.querySelector('#ktTermin').onclick = function () { zu(); if (window.FDTermine) window.FDTermine.eintragen({ code: r.code, art: 'karte', name: F.name, email: F.email }, function () { document.dispatchEvent(new CustomEvent('fd:neu')); }); };
        laden(true).catch(function () {});
        document.dispatchEvent(new CustomEvent('fd:neu'));
      }
      function pruefen() {
        if (aus || ende || !document.body.contains(box)) return;
        if (Date.now() - start > 45 * 60 * 1000) return;
        if (laeuft) { timer = setTimeout(pruefen, 2500); return; }
        laeuft = true;
        A.api('rechnung/status?id=' + encodeURIComponent(id)).then(function (d) {
          laeuft = false;
          if (aus) return;
          if (d.status === 'paid' || d.status === 'processing') { ende = true; fertigAnzeige(d); return; }
          if (d.status === 'void') { ende = true; var tx = box.querySelector('#qrStateT'); if (tx) tx.textContent = 'Rechnung wurde storniert.'; return; }
          timer = setTimeout(pruefen, 2500);
        }).catch(function (e) {
          laeuft = false;
          if (e && e.message === 'abgemeldet') return;
          timer = setTimeout(pruefen, 4000);
        });
      }
      timer = setTimeout(pruefen, 2500);
    }

    optionen().then(zeigen).catch(function (e) { zu(); fail(e); });
  }


  /* ---------- Zahlstatus einer Karte (nicht bezahlt / bezahlt, Rechnungsnummer nachtragen) ---------- */
  function zahlstatus(code, fertig) {
    var c = S.byCode[code];
    if (!c) { laden(true).then(function () { if (S.byCode[code]) zahlstatus(code, fertig); else A.note('Karte nicht gefunden.', true); }).catch(fail); return; }
    var offen = c.zahlstatus !== 'bezahlt';
    var o = fenster('Zahlung der Karte',
      '<div class="ad-meta">' + esc(c.name || c.email || '') + ' &middot; ' + esc(c.label) + ' &middot; ' + esc(c.code) + '</div>' +
      '<div class="kt-sec"><span class="st ' + (offen ? 'offen' : 'ok') + '" style="font-size:15px;font-weight:700">' + (offen ? 'Nicht bezahlt' : 'Bezahlt') + '</span>' +
      (offen && !c.rechnung ? '<div class="ad-meta" style="margin-top:6px">Die Rechnung ist noch nicht geschrieben oder die Nummer noch nicht eingetragen.</div>' : '') + '</div>' +
      '<div class="kt-two"><div class="ad-field"><label for="zsRe">Rechnungsnummer</label><input type="text" id="zsRe" value="' + esc(c.rechnung || '') + '" placeholder="z. B. 7SI1DKP3-0075" autocomplete="off"></div>' +
      '<div class="ad-field"><label for="zsPreis">Preis pro Einheit (&euro;)</label><input type="number" id="zsPreis" min="0" step="0.01" value="' + ((c.unit_cents || 0) / 100) + '"></div></div>' +
      '<p class="ad-hint" style="margin-top:0">Der Preis ist nur Information f&uuml;r dich (Wert der Karte). Die Rechnung selbst schreibst du wie bisher.</p>' +
      '<div class="tm-msg" id="zsMsg"></div>' +
      '<div class="tm-actions"><button type="button" class="ad-mini" id="zsSave">Nummer/Preis speichern</button>' +
      (offen ? '<button type="button" class="btn btn-blitz" id="zsPaid">Als bezahlt markieren</button>' : '<button type="button" class="ad-mini" id="zsOpen">Zur&uuml;ck auf &bdquo;nicht bezahlt&ldquo;</button>') + '</div>');
    function senden(status, knopf) {
      var body = { code: code, rechnung: o.querySelector('#zsRe').value };
      var preis = Number(o.querySelector('#zsPreis').value);
      if (preis > 0 && Math.round(preis * 100) !== (c.unit_cents || 0)) body.einheitspreis = preis;
      if (status) body.status = status;
      var msg = o.querySelector('#zsMsg'); msg.className = 'tm-msg'; msg.textContent = '';
      knopf.disabled = true;
      A.api('karte/zahlstatus', { body: body }).then(function () {
        zu(); A.note(status === 'bezahlt' ? 'Als bezahlt markiert.' : status === 'offen' ? 'Steht wieder auf „nicht bezahlt“.' : 'Gespeichert.');
        laden(true).catch(function () {}); fertig && fertig(); document.dispatchEvent(new CustomEvent('fd:neu'));
      }).catch(function (e) { knopf.disabled = false; if (e && e.message === 'abgemeldet') return; msg.className = 'tm-msg bad'; msg.textContent = (e && e.message) || 'Das hat nicht geklappt.'; });
    }
    o.querySelector('#zsSave').onclick = function () { senden('', this); };
    var p1 = o.querySelector('#zsPaid'); if (p1) p1.onclick = function () { senden('bezahlt', this); };
    var p2 = o.querySelector('#zsOpen'); if (p2) p2.onclick = function () { senden('offen', this); };
  }

  /* ---------- Zahlart ändern ---------- */
  function zahlartWaehlen(p, fertig) {
    var cur = p.zahlart || '';
    var o = fenster('Wie bezahlt ' + (p.name || 'der Kunde') + '?',
      '<p class="ad-hint">Das merke ich mir f&uuml;r jede weitere Karte. Du kannst es beim Ausstellen immer noch &auml;ndern.</p><div class="kt-pay">' +
      ['qr', 'lastschrift', 'ueberweisung', 'bar'].map(function (z) {
        return '<button type="button" class="kt-o' + (z === cur ? ' on' : '') + '" data-z="' + z + '"><span class="ic">' + ZAHL[z].ic + '</span><div><b>' + ZAHL[z].t + '</b><span>' + ZAHL[z].d + '</span></div></button>';
      }).join('') + '</div>');
    Array.prototype.forEach.call(o.querySelectorAll('[data-z]'), function (b) {
      b.onclick = function () {
        A.api('kunden/zahlart', { body: { email: p.email, zahlart: b.getAttribute('data-z') } }).then(function () { zu(); A.note('Gespeichert.'); fertig && fertig(); }).catch(fail);
      };
    });
  }


  /* ---------- SEPA-Mandat per Link anfordern ---------- */
  function mandatAnfordern(p, fertig) {
    var o = fenster('Lastschrift-Mandat anfordern',
      '<p class="ad-hint">' + esc(p.name || p.email) + ' bekommt eine Mail mit einem sicheren Stripe-Link. Dort gibt der Kunde einmal IBAN und Namen ein und best&auml;tigt das Mandat &ndash; das dauert etwa 30 Sekunden. Danach kannst du jede weitere Karte mit einem Klick abbuchen.</p>' +
      '<div class="kt-sec"><div class="ad-meta">Mail geht an: <b>' + esc(p.email) + '</b></div></div>' +
      '<div class="kt-sticky"><button type="button" class="btn btn-blitz" id="ktMandat">Mail mit Mandat-Link senden</button></div>');
    o.querySelector('#ktMandat').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Sende …';
      A.api('kunden/mandat-link', { body: { email: p.email, name: p.name || '' } }).then(function () {
        zu(); A.note('Mail mit Mandat-Link gesendet.'); fertig && fertig();
      }).catch(function (e) { b.disabled = false; b.textContent = 'Mail mit Mandat-Link senden'; fail(e); });
    };
  }

  /* ---------- Rechnungen ---------- */
  var RB = null;
  function rechnungenRender(box) {
    if (!box) return;
    box.innerHTML = '<div class="ad-empty">L&auml;dt &hellip;</div>';
    A.api('rechnung/liste').then(function (d) {
      var l = d.rechnungen || [];
      var offen = l.filter(function (x) { return x.status !== 'paid'; }), bezahlt = l.filter(function (x) { return x.status === 'paid'; });
      function row(x) {
        var due = x.faellig ? fd(x.faellig) : '';
        var ueber = x.status !== 'paid' && x.faellig && x.faellig < isoOf(new Date());
        return '<div class="rv-row"><div class="rv-main"><b>' + esc(x.name || x.email) + '</b><small>' + esc(x.nummer) + ' &middot; ' + esc(x.text || '') + '</small>' +
          '<small class="st ' + (x.status === 'paid' ? 'ok' : ueber ? 'offen' : 'laeuft') + '">' + (x.status === 'paid' ? 'Bezahlt' : x.lastschrift ? 'Lastschrift l&auml;uft' : ueber ? '&Uuml;berf&auml;llig seit ' + esc(due) : 'Offen bis ' + esc(due)) + '</small></div>' +
          '<div class="rv-sum">' + eur(x.cents) + '</div></div>' +
          (x.status !== 'paid' ? '<div class="ad-actions" style="margin:-4px 0 4px"><button type="button" class="ad-mini" data-paid="' + esc(x.id) + '">Als bezahlt markieren</button>' + (x.url ? '<a class="ad-mini" target="_blank" rel="noopener" href="' + esc(x.url) + '">Ansehen</a>' : '') + '</div>' : '');
      }
      box.innerHTML = '<p class="ad-hint">Hier siehst du alle Rechnungen, die über „Karte ausstellen“ entstanden sind. Sobald das Geld da ist, tippst du „Als bezahlt markieren“.</p>' +
        '<div class="pf-h" style="margin-top:6px">Offen <span class="kd-count">' + offen.length + '</span></div><div class="ad-list">' + (offen.map(row).join('') || '<div class="ad-empty">Nichts offen. &#10003;</div>') + '</div>' +
        '<div class="pf-h">Bezahlt <span class="kd-count">' + bezahlt.length + '</span></div><div class="ad-list">' + (bezahlt.slice(0, 15).map(row).join('') || '<div class="ad-empty">Noch nichts.</div>') + '</div>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-paid]'), function (b) {
        b.onclick = function () {
          b.disabled = true;
          A.api('rechnung/bezahlt', { body: { id: b.getAttribute('data-paid') } }).then(function () { A.note('Als bezahlt markiert.'); rechnungenRender(box); document.dispatchEvent(new CustomEvent('fd:neu')); }).catch(function (e) { b.disabled = false; fail(e); });
        };
      });
    }).catch(function (e) { box.innerHTML = '<div class="ad-empty">' + esc((e && e.message) || 'Nicht geladen.') + '</div>'; });
  }

  /* ---------- Rechnungsvorlage & Mailtexte ---------- */
  function vorlageRender(box) {
    box.innerHTML = '<div class="ad-empty">L&auml;dt &hellip;</div>';
    A.api('rechnung/vorlage').then(function (d) {
      var V = d.vorlage;
      function f(id, label, val, hint, area) {
        return '<div class="ad-field"><label for="vl' + id + '">' + label + '</label>' + (area ? '<textarea id="vl' + id + '" rows="3">' + esc(val) + '</textarea>' : '<input type="text" id="vl' + id + '" value="' + esc(val) + '">') + (hint ? '<div class="ad-meta">' + hint + '</div>' : '') + '</div>';
      }
      box.innerHTML = '<p class="ad-hint">Diese Vorlage nutzt <b>jede neue Karte</b>. Beim Ausstellen kannst du sie f&uuml;r einen einzelnen Kunden trotzdem noch &auml;ndern. Platzhalter: <b>{karte}</b> <b>{einheiten}</b> <b>{einheitspreis}</b> <b>{betrag}</b> <b>{faellig}</b> <b>{code}</b> <b>{name}</b></p>' +
        '<form id="vlForm"><h2>Rechnung</h2>' +
        f('Besch', 'Text der Rechnungszeile', V.beschreibung, 'So sieht es aus: <i id="vlBeispiel"></i>') +
        f('Steuer', 'Zeile unter dem Absender (z. B. Steuernummer)', V.kopf, '') +
        f('Fuss', 'Fußzeile', V.fuss, '', true) +
        '<div class="ad-field"><label for="vlTage">Zahlungsfrist bei Überweisung</label><div class="ad-eur"><input type="number" id="vlTage" min="0" max="60" value="' + esc(V.faellig_tage) + '"><span>Tage</span></div></div>' +
        '<h2 style="margin-top:28px">Mail an den Kunden</h2>' +
        f('Betreff', 'Betreff', V.mail_betreff, '') +
        f('Intro', 'Einleitung', V.mail_intro, '', true) +
        f('Lastschrift', 'Hinweis bei Lastschrift', V.mail_lastschrift, '', true) +
        f('Ueberweisung', 'Hinweis bei Überweisung', V.mail_ueberweisung, '', true) +
        f('Bezahlt', 'Hinweis bei „schon bezahlt“', V.mail_bezahlt, '', true) +
        '<div class="kt-steps"><h4>Immer am Ende der Mail</h4><ol><li>Hinweis auf das Widerrufsrecht mit der vollständigen Belehrung (kann hier nicht gelöscht werden).</li><li>Link zu den Buchungsbedingungen.</li></ol></div>' +
        '<button type="submit" class="btn btn-blitz">Vorlage speichern</button></form>' +
        '<h2 style="margin-top:30px">Vorschau</h2><p class="ad-hint">Mit Beispieldaten. Aktualisiert sich beim Speichern.</p><button type="button" class="ad-mini" id="vlPrev">Mail-Vorschau laden</button><div id="vlPrevBox"></div>';
      function beispiel() { var t = box.querySelector('#vlBesch').value; box.querySelector('#vlBeispiel').textContent = t.replace('{karte}', '8er-Karte').replace('{einheiten}', '8').replace('{einheitspreis}', '99 €').replace('{betrag}', '792 €'); }
      box.querySelector('#vlBesch').oninput = beispiel; beispiel();
      box.querySelector('#vlForm').onsubmit = function (e) {
        e.preventDefault();
        var q = function (id) { return box.querySelector('#vl' + id).value; };
        A.api('rechnung/vorlage', { body: { beschreibung: q('Besch'), kopf: q('Steuer'), fuss: q('Fuss'), faellig_tage: Number(q('Tage')), mail_betreff: q('Betreff'), mail_intro: q('Intro'), mail_lastschrift: q('Lastschrift'), mail_ueberweisung: q('Ueberweisung'), mail_bezahlt: q('Bezahlt') } })
          .then(function () { A.note('Vorlage gespeichert.'); }).catch(fail);
      };
      box.querySelector('#vlPrev').onclick = function () {
        var pb = box.querySelector('#vlPrevBox'); pb.innerHTML = '<div class="ad-meta">Lädt …</div>';
        A.api('karte/vorschau', { body: { name: 'Max Mustermann', email: 'max@example.de', card: 'karte8', zahlart: 'ueberweisung', faellig: plusDays(V.faellig_tage || 14), mail: true } }).then(function (r) {
          pb.innerHTML = '<iframe class="kt-frame" sandbox="" title="Vorschau"></iframe>'; pb.querySelector('iframe').srcdoc = r.html;
        }).catch(function (e) { pb.innerHTML = '<div class="ad-meta">' + esc((e && e.message) || 'Nicht möglich.') + '</div>'; });
      };
    }).catch(function (e) { box.innerHTML = '<div class="ad-empty">' + esc((e && e.message) || 'Nicht geladen.') + '</div>'; });
  }

  window.FDKarte = {
    laden: laden, annotate: annotate, chip: chip, legend: legend, dots: dots, dotRow: dotRow,
    info: function (code) { return S.byCode[code] || null; },
    karten: function (email) { return S.byEmail[String(email || '').toLowerCase()] || []; },
    alle: function () { return S.codes || []; },
    ausstellen: ausstellen, zahlstatus: zahlstatus, zahlartWaehlen: zahlartWaehlen, mandatAnfordern: mandatAnfordern, zahlText: function (z) { return ZAHL_KURZ[z] || ''; },
    rechnungen: rechnungenRender, vorlage: vorlageRender
  };
})();
