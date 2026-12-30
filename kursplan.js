/* Kursplan-Baustein: Tagesleiste + Kurse des gewählten Tags.
   Wird auf kurse.html und auf kurs-buchen.html (Schritt 1) benutzt.

   FDKursplan.start(box, {
     daten:    Antwort von GET /api/kurse (oder null, solange noch nichts da ist),
     onBuchen: function (kurs, termin) { … }   // Klick auf „Kurs buchen“
     tag:      'YYYY-MM-DD' (optional, vorausgewählter Tag)
     gewaehlt: 'kurs|datum' (optional, bekommt den grünen Haken), knopf: Text auf dem Knopf (optional)
   })
   Ohne aktive Kurse zeigt der Plan trotzdem die Tage – mit dem Hinweis, dass der Kursplan bald steht. */
(function () {
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var WOCHEN = 10;

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dat(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function plus(s, n) { var d = dat(s); d.setDate(d.getDate() + n); return iso(d); }
  function kurz(s) { var d = dat(s); return WD[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
  function heute() {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
        .reduce(function (a, x) { a[x.type] = x.value; return a; }, {});
      return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return iso(new Date()); }
  }

  /** Was ist für diesen Termin buchbar? (für die kleinen Schilder) */
  function moeglich(k, t) {
    var out = [];
    if (t.abgesagt || !t.buchbar) return out;
    if (k.produkte.tageskarte.aktiv && t.frei > 0 && t.tageskarte_offen) out.push(k.produkte.tageskarte.label);
    ['karte5', 'karte10'].forEach(function (a) { if (t.frei > 0 && k.produkte[a].aktiv) out.push(k.produkte[a].label); });
    return out;
  }
  /** ISO-Zeitpunkt → Datum in Berlin (Freischaltung gilt ab 00:00 Uhr deutscher Zeit) */
  function berlinTag(iso) {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso))
        .reduce(function (a, x) { a[x.type] = x.value; return a; }, {});
      return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return String(iso).slice(0, 10); }
  }
  /** Einzelticket noch nicht freigeschaltet → ausgegrautes Schild */
  function gesperrt(k, t) {
    if (t.abgesagt || !t.buchbar || t.frei < 1 || t.tageskarte_offen || !k.produkte.tageskarte.aktiv || !t.tageskarte_ab) return '';
    var d = berlinTag(t.tageskarte_ab), n = k.produkte.tageskarte.freischalt_tage;
    return '<span class="zu" title="Tageskarten werden erst ' + n + (Number(n) === 1 ? ' Tag' : ' Tage') + ' vor Kursbeginn freigeschaltet, falls noch Restplätze da sind.">'
      + esc(k.produkte.tageskarte.label) + ' ab ' + kurz(d) + '</span>';
  }
  function pill(t) {
    if (t.abgesagt) return '<span class="kp-pill">Fällt aus</span>';
    if (t.frei < 1) return '<span class="kp-pill voll">Ausgebucht</span>';
    if (t.frei <= 3) return '<span class="kp-pill knapp">Noch ' + t.frei + (t.frei === 1 ? ' Platz' : ' Plätze') + '</span>';
    return '<span class="kp-pill gut">' + t.frei + ' Plätze frei</span>';
  }
  /** Kurzbeschreibung: eigenes Feld, sonst die ersten Sätze der langen Beschreibung */
  function kurzText(k) {
    if (k.kurz) return k.kurz;
    var b = String(k.beschreibung || '').trim();
    if (!b) return '';
    var dp = b.indexOf(':');
    if (dp > 3 && dp <= 50) return b.slice(0, dp).trim();           // „Kraft trifft Ausdauer: …“ -> „Kraft trifft Ausdauer“
    var s = (b.match(/^[^.!?]+[.!?]?/) || [b])[0].trim();
    return s.length <= 110 ? s : s.slice(0, 107).replace(/\s+\S*$/, '') + ' …';
  }
  function ortText(k) {
    var o = String(k.ort || '').trim() || 'Forged Studio Solingen';
    return /forged|new ?forge/i.test(o) && !/ohligs/i.test(o) ? o + ' – Ohligs' : o;
  }
  /** Aufgeklappter Bereich: ganze Beschreibung und die wichtigsten Angaben */
  function mehrBox(k) {
    var b = String(k.beschreibung || '').trim(), kz = kurzText(k);
    var rest = b && b !== kz ? b : '';
    if (rest && !k.kurz && b.indexOf(kz) === 0) rest = b.slice(kz.length).replace(/^[:.!?\s]+/, '').trim();
    var info = [k.minuten ? k.minuten + ' Minuten' : '', k.raum || '', k.kapazitaet ? 'bis zu ' + k.kapazitaet + ' Teilnehmende' : '', k.adresse || ''].filter(Boolean).join(' · ');
    return '<div class="kp-mehr">' + (rest ? '<p>' + esc(rest) + '</p>' : '') + (info ? '<p class="kp-info">' + esc(info) + '</p>' : '') + '</div>';
  }

  function bild(k) {
    if (k.bild) return '<div class="kp-bild"><img src="' + esc(k.bild) + '" alt="' + esc(k.titel) + '" loading="lazy"></div>';
    var f = /^#[0-9a-f]{6}$/i.test(k.farbe || '') ? k.farbe : '#7a5c12';
    return '<div class="kp-bild kp-platzhalter" style="--kp-farbe:' + f + '" aria-hidden="true"><b>' + esc(k.titel) + '</b></div>';
  }

  function start(box, opts) {
    var daten = opts.daten || { kurse: [] };
    var HEUTE = heute();
    var termine = [];   // { k, t }
    (daten.kurse || []).forEach(function (k) { (k.termine || []).forEach(function (t) { termine.push({ k: k, t: t }); }); });
    var leer = !termine.length;
    function am(d) {
      return termine.filter(function (x) { return x.t.datum === d; })
        .sort(function (a, b) { return a.t.start.localeCompare(b.t.start); });
    }
    function naechster(ab) {
      var x = termine.filter(function (y) { return y.t.datum >= ab && !y.t.abgesagt; }).map(function (y) { return y.t.datum; }).sort()[0];
      return x || '';
    }
    var S = { tag: opts.tag || '', ab: 0, offen: '' };
    if (!S.tag) S.tag = am(HEUTE).length ? HEUTE : (naechster(HEUTE) || HEUTE);
    function setzeTag(d) {
      S.tag = d;
      var diff = Math.round((dat(d) - dat(HEUTE)) / 864e5);
      if (diff < S.ab || diff >= S.ab + 7) S.ab = Math.max(0, Math.floor(diff / 7) * 7);
    }
    setzeTag(S.tag);

    function render() {
      var tage = [];
      for (var i = 0; i < 7; i++) tage.push(plus(HEUTE, S.ab + i));
      var html = '<div class="kp-tage"><button type="button" class="kp-pfeil" data-kp="zurueck" aria-label="Vorherige Woche"' + (S.ab <= 0 ? ' disabled' : '') + '>‹</button><div class="kp-liste" role="tablist">'
        + tage.map(function (d) {
          var dd = dat(d), hat = am(d).some(function (x) { return !x.t.abgesagt; });
          var lbl = (d === HEUTE ? 'Heute, ' : d === plus(HEUTE, 1) ? 'Morgen, ' : '') + WD[dd.getDay()] + ' ' + dd.getDate() + '.' + (d === tage[0] || dd.getDate() === 1 ? (dd.getMonth() + 1) + '.' : '');
          return '<button type="button" role="tab" aria-selected="' + (d === S.tag) + '" class="kp-tag' + (d === S.tag ? ' on' : '') + (hat || leer ? '' : ' ohne') + '" data-kp-tag="' + d + '">' + lbl + (hat ? '<span class="kp-punkt" aria-hidden="true"></span>' : '') + '</button>';
        }).join('') + '</div><button type="button" class="kp-pfeil" data-kp="weiter" aria-label="Nächste Woche"' + (S.ab >= 7 * (WOCHEN - 1) ? ' disabled' : '') + '>›</button></div>';

      var liste = am(S.tag), dS = dat(S.tag);
      html += '<div class="kp-kopf"><b>' + WDL[dS.getDay()] + ', ' + dS.getDate() + '. ' + MON[dS.getMonth()] + '</b><span>'
        + (leer ? '' : liste.length ? liste.length + (liste.length === 1 ? ' Kurs' : ' Kurse') : 'keine Kurse') + '</span></div>';

      if (opts.daten && opts.daten.stoerung) {
        html += '<div class="kp-bald"><div class="kp-bald-titel">Kursplan gerade nicht erreichbar.</div>'
          + '<p>Das liegt nicht an dir. Lade die Seite in ein paar Minuten neu oder schreib mir kurz, dann trage ich dich ein.</p>'
          + '<a class="btn btn-blitz btn-sm" href="https://wa.me/491776311404" target="_blank" rel="noopener">Per WhatsApp schreiben</a></div>';
      } else if (leer) {
        html += '<div class="kp-bald"><div class="kp-bald-titel">Der Kursplan steht bald.</div>'
          + '<p>Die festen Kurszeiten im <a href="https://www.google.com/maps/search/?api=1&amp;query=Prinzenstra%C3%9Fe+2a%2C+42697+Solingen" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline dotted;text-underline-offset:3px" title="Adresse in Karten öffnen">Forged Studio</a> stimme ich gerade ab. Sobald sie stehen, findest du hier jeden Tag die Kurse mit freien Plätzen &ndash; direkt buchbar, als Einzelticket oder 5er- und 10er-Karte.</p>'
          + (document.querySelector('.kanal-header') ? '</div>' : '<p>Erhalte die neuesten Infos inklusive Early-Bird-Angebote im WhatsApp-Kanal.</p>'
          + '<a class="btn btn-blitz btn-sm" href="https://whatsapp.com/channel/0029Vb9Sacj9xVJgW1Vm7O2Z" target="_blank" rel="noopener">Zum WhatsApp-Kanal</a></div>');
      } else if (!liste.length) {
        var n = naechster(plus(S.tag, 1));
        html += '<div class="kp-leer">An diesem Tag gibt es keine Kurse.' + (n ? '<br><button type="button" class="btn btn-ghost btn-sm" data-kp-tag="' + n + '">Nächster Kurstag: ' + kurz(n) + '</button>' : '') + '</div>';
      } else {
        html += '<div class="kp-zeilen">' + liste.map(function (x) {
          var k = x.k, t = x.t, an = !!opts.gewaehlt && opts.gewaehlt === k.id + '|' + t.datum;
          return '<div class="kp-zeile' + (t.abgesagt ? ' aus' : '') + (an ? ' an' : '') + '">' + bild(k)
            + '<div class="kp-zeit-box"><div class="kp-zeit">' + esc(t.start) + ' – ' + esc(t.ende) + '</div>'
            + '</div>'
            + '<div class="kp-name"><b>' + esc(k.titel) + '</b><span>' + esc(k.kategorie ? k.kategorie + ' · ' : '') + 'mit ' + esc(k.anbieterin) + '</span>'
            + (kurzText(k) ? '<p class="kp-kurz">' + esc(kurzText(k)) + '</p>' : '')
            + '<button type="button" class="kp-mehr-btn" data-kp-mehr="' + esc(k.id + '|' + t.datum) + '" aria-expanded="' + (S.offen === k.id + '|' + t.datum) + '">' + (S.offen === k.id + '|' + t.datum ? 'Weniger' : 'Mehr erfahren') + '</button></div>'
            + '<div class="kp-ort"><b>' + esc(ortText(k)) + '</b>' + (k.raum ? '<span class="kp-raum">' + esc(k.raum) + '</span>' : '') + '</div>'
            + '<div class="kp-aktion">' + pill(t) + (t.abgesagt ? '' : '<button type="button" class="btn ' + (an ? 'kp-an' : 'btn-blitz') + ' btn-sm" data-kp-buchen="' + esc(k.id + '|' + t.datum) + '">' + (an ? '&#10003; Gew&auml;hlt' : opts.karte ? 'Mit Karte buchen' : opts.knopf && t.frei < 1 ? 'Warteliste' : opts.knopf || 'Kurs buchen') + '</button>') + '</div>'
            + (S.offen === k.id + '|' + t.datum ? mehrBox(k) : '') + '</div>';
        }).join('') + '</div>';
      }
      box.innerHTML = html;

      Array.prototype.forEach.call(box.querySelectorAll('[data-kp-tag]'), function (b) {
        b.onclick = function () { setzeTag(b.getAttribute('data-kp-tag')); render(); };
      });
      var z = box.querySelector('[data-kp="zurueck"]'), w = box.querySelector('[data-kp="weiter"]');
      if (z) z.onclick = function () { S.ab = Math.max(0, S.ab - 7); S.tag = plus(HEUTE, S.ab); render(); };
      if (w) w.onclick = function () { S.ab += 7; S.tag = plus(HEUTE, S.ab); render(); };
      Array.prototype.forEach.call(box.querySelectorAll('[data-kp-mehr]'), function (b) {
        var auf = function () { var key = b.getAttribute('data-kp-mehr'); S.offen = S.offen === key ? '' : key; render(); };
        b.onclick = auf;
        var n = b.parentNode.querySelector('b'); if (n) { n.style.cursor = 'pointer'; n.onclick = auf; }
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-kp-buchen]'), function (b) {
        b.onclick = function () {
          var p = b.getAttribute('data-kp-buchen').split('|');
          var x = termine.filter(function (y) { return y.k.id === p[0] && y.t.datum === p[1]; })[0];
          if (x && opts.onBuchen) opts.onBuchen(x.k, x.t);
        };
      });
      var leiste = box.querySelector('.kp-liste'), aktiv = box.querySelector('.kp-tag.on');
      if (leiste && aktiv) leiste.scrollLeft = aktiv.offsetLeft - leiste.offsetLeft - (leiste.clientWidth - aktiv.offsetWidth) / 2;
      if (opts.onRender) opts.onRender();
    }
    render();
    return { tag: function () { return S.tag; } };
  }

  window.FDKursplan = { start: start };
})();
