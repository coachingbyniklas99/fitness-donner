/* Verwaltung: Termin verschieben und von Hand eintragen (Dialog). Nutzt window.FD_ADMIN aus admin.html.
   Gerechnet und gespeichert wird im Worker (/api/admin/termin/…); hier ist nur die Oberfläche.
   Neu (v3): „Ohne Karte“ kann ein Probetraining sein (bezahlt / noch nicht bezahlt – intern, mit Terminbestätigung),
   dazu „Neuer Kunde“ (Kachel auf Heute, Knopf im Reiter Kunden) = Probetraining für eine neue Person. */
(function () {
  var A = window.FD_ADMIN;
  if (!A) return;
  var info = null, overlay = null;

  function esc(x) { return A.esc(x); }
  function fd(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : ''; }
  function heute() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function mins(a) { var p = String(a).split(':'); return Number(p[0]) * 60 + Number(p[1]); }

  function laden() {
    if (info) return Promise.resolve(info);
    return A.api('termin/info').then(function (d) { info = d; return d; });
  }

  function schliessen() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    document.body.classList.remove('tm-offen');
  }

  function oeffnen(titel, inhalt) {
    schliessen();
    overlay = document.createElement('div');
    overlay.className = 'tm-overlay';
    overlay.innerHTML = '<div class="tm-box" role="dialog" aria-modal="true"><div class="tm-head"><h2>' + esc(titel) + '</h2>' +
      '<button type="button" class="ad-undo" id="tmZu">Schließen</button></div>' + inhalt + '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add('tm-offen');
    overlay.querySelector('#tmZu').onclick = schliessen;
    overlay.addEventListener('click', function (e) { if (e.target === overlay) schliessen(); });
    return overlay;
  }

  function dauerOptionen(sel) {
    var l = [30, 45, 60, 75, 90, 120], h = '';
    if (l.indexOf(sel) === -1) l.push(sel);
    l.sort(function (a, b) { return a - b; });
    l.forEach(function (m) { h += '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + m + ' Minuten</option>'; });
    return h;
  }
  function ortOptionen(orte, sel) {
    return orte.map(function (o) { return '<option value="' + esc(o.city) + '"' + (o.city === sel ? ' selected' : '') + '>' + esc(o.city) + ' · ' + esc(o.place) + '</option>'; }).join('');
  }

  /* Gemeinsamer Ablauf: speichern, bei Überschneidung nachfragen */
  function absenden(pfad, daten, knopf, meldung, fertig) {
    var msg = overlay.querySelector('#tmMsg');
    msg.textContent = ''; msg.className = 'tm-msg';
    knopf.disabled = true;
    A.api(pfad, { body: daten }).then(function (r) {
      schliessen();
      A.note(meldung(r));
      if (fertig) fertig(r);
    }).catch(function (e) {
      knopf.disabled = false;
      if (e && e.message === 'abgemeldet') return;
      msg.className = 'tm-msg bad';
      msg.textContent = (e && e.message) || 'Das hat nicht geklappt.';
      if (e && /belegt|gesperrt|schon ein Probetraining/.test(e.message || '')) {
        var b = document.getElementById('tmForce');
        if (b) b.hidden = false;
      }
    });
  }

  function kalenderText(r) { return r.kalender === true ? ' Der Google-Kalender ist aktualisiert.' : r.kalender === false ? ' Achtung: Der Google-Kalender konnte nicht aktualisiert werden.' : ''; }

  /* ---------- Verschieben ---------- */
  function verschieben(b, fertig) {
    laden().then(function (d) {
      var dauer = (b.end && b.start) ? mins(b.end) - mins(b.start) : 60;
      var o = oeffnen('Termin verschieben',
        '<div class="ad-meta">Bisher: <b>' + esc(fd(b.date)) + ', ' + esc(b.start) + '–' + esc(b.end || '') + ' Uhr</b> · ' + esc(b.name || '') + '</div>' +
        '<form id="tmForm" class="tm-form">' +
        '<div class="ad-field"><label for="tmDate">Neuer Tag</label><input type="date" id="tmDate" min="' + heute() + '" value="' + esc(b.date) + '" required></div>' +
        '<div class="ad-field"><label for="tmStart">Beginn</label><input type="time" id="tmStart" step="300" value="' + esc(b.start) + '" required></div>' +
        '<div class="ad-field"><label for="tmMin">Dauer</label><select id="tmMin">' + dauerOptionen(dauer) + '</select></div>' +
        '<div class="ad-field"><label for="tmOrt">Ort</label><select id="tmOrt">' + ortOptionen(d.orte, b.city) + '</select></div>' +
        '<label class="tm-check"><input type="checkbox" id="tmMail" checked> Kunden per Mail informieren (mit neuer Kalenderdatei)</label>' +
        '<div class="tm-msg" id="tmMsg"></div>' +
        '<div class="tm-actions"><button type="submit" class="btn btn-blitz" id="tmGo">Verschieben</button>' +
        '<button type="button" class="ad-danger" id="tmForce" hidden>Trotzdem verschieben</button></div>' +
        '<p class="ad-hint">' + (d.kalender ? 'Der alte Eintrag verschwindet aus dem Google-Kalender, der neue wird angelegt.' : 'Der Google-Kalender ist nicht verbunden.') + ' Eine Karteneinheit bleibt dabei erhalten.</p>' +
        '</form>');
      function los(force) {
        absenden('termin/verschieben', {
          date: b.date, slotId: b.slot_id, neuDate: o.querySelector('#tmDate').value, start: o.querySelector('#tmStart').value,
          minutes: Number(o.querySelector('#tmMin').value), ort: o.querySelector('#tmOrt').value,
          mail: o.querySelector('#tmMail').checked, force: force === true
        }, force === true ? o.querySelector('#tmForce') : o.querySelector('#tmGo'), function (r) {
          return 'Verschoben auf ' + fd(r.date) + ', ' + r.start + ' Uhr.' + kalenderText(r) + (r.mail ? ' Der Kunde hat eine Mail bekommen.' : '');
        }, fertig);
      }
      o.querySelector('#tmForm').onsubmit = function (e) { e.preventDefault(); los(false); };
      o.querySelector('#tmForce').onclick = function () { los(true); };
    }).catch(function (e) { if (e && e.message !== 'abgemeldet') A.note(e.message || 'Das hat nicht geklappt.', true); });
  }

  /* ---------- Von Hand eintragen: ein Termin oder mehrere auf einmal – der Kunde bekommt EINE Mail ---------- */
  var HINWEIS_STANDARD = 'Für deine Rechnung fehlen mir noch ein paar Angaben (z. B. Rechnungsanschrift sowie Name bzw. Firma). Bitte schick sie mir kurz nach – einfach auf diese Mail antworten.';
  function plusTage(iso, n) {
    var p = String(iso).split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  /* vor: { code, art, name, email, phone }  (art: 'karte' | 'bar' | 'gutschein') – neukunde:true = Probetraining für eine neue Person (ohne Karte, ohne Auswahl) */
  function eintragen(vor, fertig) {
    vor = vor || {};
    var neukunde = vor.neukunde === true;
    var intern = vor.intern === true;   /* Kunde ohne eigene E-Mail: interner Schlüssel in vor.email, Feld bleibt leer und gesperrt */
    info = null;   // Karten und Gutscheine frisch holen: online kann inzwischen etwas verkauft worden sein
    laden().then(function (d) {
      var karten = d.cards.slice();
      var gutscheine = neukunde ? [] : (d.gutscheine || []);
      var mitGut = vor.art === 'gutschein';
      var mitKarte = neukunde || mitGut ? false : (vor.code ? true : karten.length > 0 && vor.art !== 'bar');
      var gopt = '<option value="">' + (gutscheine.length ? 'Gutschein wählen …' : 'Kein offener Gutschein') + '</option>' + gutscheine.map(function (g) {
        var wer = g.eingeloest_name || g.recipient_name || (g.probe ? g.buyer_name : '');
        return '<option value="' + esc(g.code) + '"' + (mitGut && g.code === vor.code ? ' selected' : '') + '>' +
          esc((wer ? 'Für ' + wer + ' · ' : '') + (g.probe ? 'Gutschrift' : 'von ' + (g.buyer_name || '–')) + ' · ' + A.eur(g.rest) + ' · ' + g.code) + '</option>';
      }).join('');
      var kopt = '<option value="">Karte wählen …</option>' + karten.map(function (c) {
        return '<option value="' + esc(c.code) + '"' + (c.code === vor.code ? ' selected' : '') + '>' + esc((c.name || c.email || '–') + ' · ' + c.label + ' · ' + c.left + ' von ' + c.total + ' frei · ' + c.code) + '</option>';
      }).join('');
      var rows = [{ date: '', start: '12:00', minutes: 60, ort: 'Solingen' }];
      var hinweisAngefasst = false;
      var o = oeffnen(neukunde ? 'Neuer Kunde' : 'Termine eintragen',
        '<form id="tmForm" class="tm-form">' +
        (neukunde ? '<p class="ad-hint" style="margin:0 0 14px">Der Kunde wird mit seinem ersten Termin angelegt: ein Probetraining. Er erscheint danach im Reiter &bdquo;Kunden&ldquo;.</p>' : '') +
        '<div class="ad-field" id="tmArtF"' + (neukunde ? ' hidden' : '') + '><label for="tmArt">Bezahlung</label><select id="tmArt">' +
        '<option value="karte"' + (mitKarte ? ' selected' : '') + '>Mit Karte (pro Termin eine Einheit)</option>' +
        '<option value="gutschein"' + (mitGut ? ' selected' : '') + '>Mit Gutschein (einlösen)</option>' +
        '<option value="bar"' + (mitKarte || mitGut ? '' : ' selected') + '>Ohne Karte (bar oder privat bezahlt)</option></select></div>' +
        '<div class="ad-field" id="tmGsF" hidden><label for="tmGs">Gutschein</label><select id="tmGs">' + gopt + '</select>' +
        '<div class="ad-sub">Name und E-Mail unten sind die Person, die trainiert. An sie geht die Bestätigung.</div></div>' +
        '<div class="ad-field" id="tmKarteF"><label for="tmKarte">Karte</label><select id="tmKarte">' + kopt + '</select></div>' +
        '<div class="ad-field" id="tmTypF"' + (neukunde ? ' hidden' : '') + '><label for="tmTyp">Art des Termins</label><select id="tmTyp">' +
        '<option value="training"' + (vor.typ === 'probe' ? '' : ' selected') + '>Personal Training</option>' +
        '<option value="probe"' + (vor.typ === 'probe' ? ' selected' : '') + '>Probetraining</option></select></div>' +
        '<div class="ad-field" id="tmPayF" hidden><label for="tmPay">Probetraining bezahlt?</label><select id="tmPay">' +
        '<option value="nein" selected>Nein, noch nicht bezahlt (nur intern vermerkt)</option>' +
        '<option value="ja">Ja, schon bezahlt (bar oder privat)</option></select>' +
        '<div class="ad-sub" id="tmPayHint">Nichts wird berechnet, keine Gutschrift. Der Kunde bekommt nur die Terminbestätigung, du vermerkst „noch nicht bezahlt“ intern.</div></div>' +
        '<div class="ad-field"><label for="tmName">Name</label><input type="text" id="tmName" autocomplete="off" list="tmKunden" value="' + esc(vor.name || '') + '"><datalist id="tmKunden"></datalist></div>' +
        '<div class="ad-field"><label for="tmEmail">E-Mail' + (intern ? '' : ' <span class="ad-meta" style="margin:0">optional</span>') + '</label><input type="email" id="tmEmail" autocomplete="off"' + (intern ? ' disabled placeholder="Kunde ohne E-Mail-Adresse"' : ' placeholder="leer lassen, wenn keine vorhanden"') + ' value="' + (intern ? '' : esc(vor.email || '')) + '"></div>' +
        '<div class="ad-field"><label for="tmPhone">Telefon (optional)</label><input type="tel" id="tmPhone" autocomplete="off" value="' + esc(vor.phone || '') + '"></div>' +
        '<div class="tm-sec"><div class="tm-lab"><span id="tmTermLab">Termine</span> <span id="tmZahl"></span></div><div class="tm-rows" id="tmRows"></div>' +
        '<button type="button" class="ad-mini" id="tmAdd">+ Weiteren Termin</button><div class="tm-sum" id="tmSum"></div>' +
        '<label class="tm-check" id="tmRestF" hidden><input type="checkbox" id="tmRest"> <span>Der Rest ist schon erledigt (bezahlt oder geschenkt) – in der Mail steht dann nichts „noch zu zahlen“</span></label></div>' +
        '<label class="tm-check"><input type="checkbox" id="tmMail" checked> <span id="tmMailT">Kunden <b>eine</b> Mail mit allen Terminen schicken (mit Kalenderdateien)</span></label>' +
        '<div id="tmMailBox">' +
        '<div class="tm-pending" id="tmPend" hidden><label class="tm-check"><input type="checkbox" id="tmPendOn" checked> <span id="tmPendT"></span></label>' +
        '<button type="button" class="ad-mini" id="tmPendNow">Nur diese Termine jetzt per Mail senden</button></div>' +
        '<div class="ad-field"><label for="tmHint">Hinweis in der Mail <span class="ad-meta" style="margin:0">optional</span></label>' +
        '<textarea id="tmHint" rows="3" placeholder="z. B. Rechnungsangaben bitte nachreichen"></textarea></div>' +
        '</div>' +
        '<div class="tm-msg" id="tmMsg"></div>' +
        '<div class="tm-actions"><button type="submit" class="btn btn-blitz" id="tmGo">Eintragen</button>' +
        '<button type="button" class="ad-danger" id="tmForce" hidden>Trotzdem eintragen</button></div>' +
        '<p class="ad-hint" id="tmFoot"></p>' +
        '</form>');
      var art = o.querySelector('#tmArt'), kf = o.querySelector('#tmKarteF'), ks = o.querySelector('#tmKarte');
      var typ = o.querySelector('#tmTyp'), typF = o.querySelector('#tmTypF'), payF = o.querySelector('#tmPayF'), pay = o.querySelector('#tmPay');
      var mailEl = o.querySelector('#tmMail'), hintEl = o.querySelector('#tmHint');
      var gsF = o.querySelector('#tmGsF'), gs = o.querySelector('#tmGs'), restF = o.querySelector('#tmRestF'), restEl = o.querySelector('#tmRest');
      var nameEl = o.querySelector('#tmName'), mailFeld = o.querySelector('#tmEmail'), telEl = o.querySelector('#tmPhone');
      var vomGs = { name: '', email: '' }, kunden = [];
      function gutschein() { return art.value === 'gutschein' ? gutscheine.filter(function (x) { return x.code === gs.value; })[0] : null; }
      var autoKey = '';   /* ohne E-Mail: Kunde wird beim Speichern nur mit Namen angelegt, dieser interne Schlüssel steht dann statt der Adresse */
      function getippt() { return intern ? '' : String(o.querySelector('#tmEmail').value || '').trim(); }
      function emailWert() { return intern ? String(vor.email || '') : (getippt() || autoKey); }
      function ohneMail() { return intern ? vor.mailOk !== true : !getippt(); }
      function schluessel(name) {
        var m = emailWert();
        if (m) return Promise.resolve(m);
        return A.api('kunde2/anlegen', { body: { name: name, email: '', telefon: o.querySelector('#tmPhone').value, geburtsdatum: '' } }).then(function (r) { autoKey = r.key; return autoKey; });
      }

      function karte() { return art.value === 'karte' ? karten.filter(function (x) { return x.code === ks.value; })[0] : null; }
      function istProbe() { return art.value === 'bar' && typ.value === 'probe'; }

      function summe() {
        var c = karte(), g = gutschein(), s = o.querySelector('#tmSum'), n = rows.length;
        o.querySelector('#tmZahl').textContent = istProbe() ? '' : '(' + n + ')';
        restF.hidden = true;
        if (g) {
          var preis = d.training_cents * n, ab = Math.min(g.rest, preis), offen = preis - ab;
          var reicht = g.rest > d.training_cents * (n - 1);
          restF.hidden = !offen || !reicht;
          s.className = 'tm-sum' + (reicht ? '' : ' bad');
          s.textContent = !reicht ? 'Das Guthaben von ' + A.eur(g.rest) + ' reicht nicht für ' + n + ' Termine.'
            : A.eur(ab) + ' werden vom Gutschein abgezogen (' + n + ' × ' + A.eur(d.training_cents) + '). ' +
              (offen ? (restEl.checked ? 'Der Rest ist erledigt.' : A.eur(offen) + ' sind noch zu zahlen.') : g.rest > ab ? 'Danach bleiben ' + A.eur(g.rest - ab) + ' Restguthaben.' : 'Der Gutschein ist damit aufgebraucht.');
        } else if (c) {
          var bad = n > c.left;
          s.className = 'tm-sum' + (bad ? ' bad' : '');
          s.textContent = n + (n === 1 ? ' Einheit wird' : ' Einheiten werden') + ' abgezogen – auf der Karte sind ' + c.left + ' von ' + c.total + ' frei' + (bad ? ' (zu wenig!)' : '') + '.';
        } else { s.className = 'tm-sum'; s.textContent = ''; }
        o.querySelector('#tmGo').textContent = neukunde ? 'Kunde anlegen und Probetraining eintragen'
          : istProbe() ? 'Probetraining eintragen'
          : art.value === 'gutschein' ? (n === 1 ? 'Gutschein einlösen und Termin eintragen' : 'Gutschein einlösen und ' + n + ' Termine eintragen')
          : n === 1 ? 'Termin eintragen' : n + ' Termine eintragen';
      }

      function rowsRender() {
        var box = o.querySelector('#tmRows');
        box.innerHTML = rows.map(function (r, i) {
          return '<div class="tm-row" data-i="' + i + '"><span class="tm-nr">' + (i + 1) + '</span>' +
            '<input type="date" class="r-date" min="' + heute() + '" value="' + esc(r.date) + '" aria-label="Tag ' + (i + 1) + '">' +
            '<input type="time" class="r-start" step="300" value="' + esc(r.start) + '" aria-label="Beginn ' + (i + 1) + '">' +
            '<select class="r-min" aria-label="Dauer ' + (i + 1) + '">' + dauerOptionen(r.minutes) + '</select>' +
            '<select class="r-ort" aria-label="Ort ' + (i + 1) + '">' + ortOptionen(d.orte, r.ort) + '</select>' +
            (rows.length > 1 ? '<button type="button" class="tm-del" data-del="' + i + '" aria-label="Termin ' + (i + 1) + ' entfernen">&times;</button>' : '<span></span>') + '</div>';
        }).join('');
        Array.prototype.forEach.call(box.querySelectorAll('.tm-row'), function (el) {
          var i = Number(el.getAttribute('data-i'));
          el.querySelector('.r-date').oninput = function () { rows[i].date = this.value; };
          el.querySelector('.r-start').oninput = function () { rows[i].start = this.value; };
          el.querySelector('.r-min').onchange = function () { rows[i].minutes = Number(this.value); };
          el.querySelector('.r-ort').onchange = function () { rows[i].ort = this.value; };
          var del = el.querySelector('.tm-del');
          if (del) del.onclick = function () { rows.splice(i, 1); rowsRender(); };
        });
        summe();
      }

      /* Karte/Zahlstatus bestimmt: wartende Mails, Hinweistext */
      function kartenInfo() {
        var c = karte(), pend = o.querySelector('#tmPend');
        if (c && c.mail_offen > 0) {
          pend.hidden = false;
          o.querySelector('#tmPendT').textContent = c.mail_offen + (c.mail_offen === 1 ? ' bisher nicht gemailten Termin' : ' bisher nicht gemailte Termine') + ' dieser Karte in dieselbe Mail aufnehmen';
        } else pend.hidden = true;
        if (!hinweisAngefasst) hintEl.value = c && c.zahlstatus === 'offen' ? HINWEIS_STANDARD : '';
        summe();
      }

      /* Probetraining: ein Termin, eigener Hinweistext, keine gesammelten Mails */
      function probeInfo() {
        var p = istProbe();
        payF.hidden = !p;
        o.querySelector('#tmAdd').hidden = p;
        o.querySelector('#tmTermLab').textContent = p ? 'Termin' : 'Termine';
        o.querySelector('#tmMailT').innerHTML = p ? 'Kunden eine <b>Terminbestätigung</b> per Mail schicken (mit Kalenderdatei)'
          : 'Kunden <b>eine</b> Mail mit allen Terminen schicken (mit Kalenderdateien)';
        o.querySelector('#tmFoot').innerHTML = p
          ? 'Das Probetraining kommt in den Google-Kalender und ist online nicht mehr buchbar. Noch nicht bezahlt: nur ein interner Vermerk, in der Mail steht nichts zur Zahlung. Schon bezahlt: Der Kunde bekommt wie bei der Online-Buchung eine Gutschrift, die auf sein erstes Training angerechnet wird (Code steht in der Mail).'
          : 'Die Termine kommen in den Google-Kalender und sind online nicht mehr buchbar. Ohne Haken bei &bdquo;Mail&ldquo; warten sie, bis du das n&auml;chste Mal eine Mail an den Kunden schickst &ndash; dann gehen alle zusammen raus.';
        if (p) {
          if (rows.length > 1) { rows = rows.slice(0, 1); rowsRender(); }
          o.querySelector('#tmPend').hidden = true;
          if (!hinweisAngefasst) hintEl.value = '';
          hintEl.placeholder = 'z. B. Bitte Sportkleidung und ein Handtuch mitbringen';
        } else {
          hintEl.placeholder = 'z. B. Rechnungsangaben bitte nachreichen';
          kartenInfo();
        }
        summe();
      }

      /* Gutschein gewählt: Name und E-Mail der beschenkten Person vorschlagen, Getipptes nie überschreiben */
      function gsUebernehmen() {
        var g = gutschein();
        var n = g ? (g.eingeloest_name || g.recipient_name || (g.probe ? g.buyer_name : '')) : '';
        var m = g ? (g.eingeloest_email || g.gift_email || (g.probe ? g.recipient_name : '')) : '';
        if (!/@/.test(m) || /@kunde\.invalid$/i.test(m)) m = '';
        if (!intern && (!nameEl.value || nameEl.value === vomGs.name)) { nameEl.value = n; vomGs.name = n; }
        if (!intern && (!mailFeld.value || mailFeld.value === vomGs.email)) { mailFeld.value = m; vomGs.email = m; mailUi(); }
        summe();
      }
      function artWechsel() {
        kf.hidden = art.value !== 'karte';
        gsF.hidden = art.value !== 'gutschein';
        typF.hidden = neukunde || art.value !== 'bar';
        probeInfo();
        if (!istProbe()) kartenInfo();
      }
      art.onchange = function () { artWechsel(); if (art.value === 'gutschein') gsUebernehmen(); };
      gs.onchange = gsUebernehmen;
      restEl.onchange = summe;
      /* Bestehende Kunden zur Auswahl: Name antippen füllt E-Mail und Telefon */
      if (!intern && !neukunde) A.api('kunden/liste').then(function (r) {
        kunden = (r.kunden || []).filter(function (k) { return k.name; });
        o.querySelector('#tmKunden').innerHTML = kunden.map(function (k) {
          return '<option value="' + esc(k.name) + '">' + esc(/@kunde\.invalid$/i.test(k.email) ? (k.phone || 'ohne E-Mail') : k.email) + '</option>';
        }).join('');
      }).catch(function () {});
      nameEl.addEventListener('change', function () {
        var t = kunden.filter(function (k) { return k.name === nameEl.value; });
        if (t.length !== 1) return;
        var k = t[0];
        if (!telEl.value) telEl.value = k.phone || '';
        if (!/@kunde\.invalid$/i.test(k.email) && (!mailFeld.value || mailFeld.value === vomGs.email)) { mailFeld.value = k.email; vomGs.email = k.email; mailUi(); }
      });
      typ.onchange = function () { hinweisAngefasst = false; probeInfo(); if (!istProbe()) kartenInfo(); };
      pay.onchange = function () {
        o.querySelector('#tmPayHint').textContent = pay.value === 'ja' ? 'Der Kunde bekommt eine Gutschrift über den Preis des Probetrainings (wird auf das nächste Training angerechnet, Code steht in der Mail).'
          : 'Nichts wird berechnet, keine Gutschrift. Der Kunde bekommt nur die Terminbestätigung, du vermerkst „noch nicht bezahlt“ intern.';
      };
      ks.onchange = function () {
        var c = karte();
        if (c) {
          if (!o.querySelector('#tmName').value) o.querySelector('#tmName').value = c.name || '';
          if (!intern && !o.querySelector('#tmEmail').value) o.querySelector('#tmEmail').value = c.email || '';
        }
        kartenInfo();
      };
      hintEl.oninput = function () { hinweisAngefasst = true; };
      mailEl.onchange = function () { o.querySelector('#tmMailBox').hidden = !mailEl.checked; };
      o.querySelector('#tmAdd').onclick = function () {
        var l = rows[rows.length - 1];
        rows.push({ date: l.date ? plusTage(l.date, 7) : '', start: l.start, minutes: l.minutes, ort: l.ort });
        rowsRender();
      };

      function meldung(text, schlecht) { var m = o.querySelector('#tmMsg'); m.className = 'tm-msg' + (schlecht ? ' bad' : ''); m.textContent = text; }

      o.querySelector('#tmPendNow').onclick = function () {
        var b = this, mail = String(emailWert() || (karte() || {}).email || '').trim();
        if (!mail) { meldung('Bitte eine E-Mail-Adresse angeben.', true); return; }
        b.disabled = true;
        A.api('termin/mail-senden', { body: { email: mail, hinweis: hintEl.value } }).then(function (r) {
          info = null; schliessen(); A.note('Eine Mail mit ' + r.count + (r.count === 1 ? ' Termin' : ' Terminen') + ' ist raus.');
          if (fertig) fertig(r);
        }).catch(function (e) { b.disabled = false; if (e && e.message === 'abgemeldet') return; meldung((e && e.message) || 'Das hat nicht geklappt.', true); });
      };

      /* Probetraining speichern: eigener Weg im Worker (probe/eintragen) */
      function losProbe(force) {
        var name = String(o.querySelector('#tmName').value || '').trim();
        if (!name) { meldung('Bitte einen Namen angeben.', true); return; }
        if (!pay.value) { meldung('Bitte wählen, ob das Probetraining schon bezahlt wurde.', true); return; }
        var r0 = rows[0];
        if (!r0.date || !r0.start) { meldung('Bitte Tag und Uhrzeit angeben.', true); return; }
        var bezahlt = pay.value === 'ja', mitMail = mailEl.checked && !ohneMail();
        var gob = force === true ? o.querySelector('#tmForce') : o.querySelector('#tmGo'); gob.disabled = true;
        schluessel(name).then(function (mail) {
        absenden('probe/eintragen', {
          name: name, email: mail, phone: o.querySelector('#tmPhone').value,
          date: r0.date, start: r0.start, minutes: Number(r0.minutes), ort: r0.ort,
          bezahlt: bezahlt, mail: mitMail, hinweis: mitMail ? hintEl.value : '', force: force === true
        }, force === true ? o.querySelector('#tmForce') : o.querySelector('#tmGo'), function (r) {
          info = null;
          return (neukunde || autoKey ? 'Kunde angelegt, Probetraining eingetragen: ' : 'Probetraining eingetragen: ') + fd(r.date) + ' ' + r.start + ' Uhr. ' +
            (bezahlt ? 'Bezahlt.' + (r.credit ? ' Gutschrift ' + A.eur(r.credit.amount) + ' (Code ' + r.credit.code + ') ist angelegt.' : r.credit_fehler ? ' Achtung: Die Gutschrift konnte nicht angelegt werden.' : '') : 'Noch nicht bezahlt (intern vermerkt).') +
            kalenderText(r) +
            (r.mail ? ' Der Kunde hat die Terminbestätigung bekommen.' : mitMail ? ' Achtung: Die Mail ging nicht raus.' : ' Keine Mail verschickt.');
        }, fertig);
        }).catch(function (e) { gob.disabled = false; if (e && e.message === 'abgemeldet') return; meldung((e && e.message) || 'Der Kunde konnte nicht angelegt werden.', true); });
      }

      function los(force) {
        if (istProbe()) { losProbe(force); return; }
        var mk = art.value === 'karte', mg = art.value === 'gutschein';
        if (mg && !gs.value) { meldung('Bitte einen Gutschein wählen.', true); return; }
        if (mk && !ks.value) { meldung('Bitte eine Karte wählen oder „Ohne Karte“ einstellen.', true); return; }
        for (var i = 0; i < rows.length; i++) {
          if (!rows[i].date || !rows[i].start) { meldung('Bitte bei Termin ' + (i + 1) + ' Tag und Uhrzeit angeben.', true); return; }
        }
        var c = karte();
        if (c && rows.length > c.left) { meldung('Auf der Karte ' + (c.left === 1 ? 'ist nur noch 1 Einheit' : 'sind nur noch ' + c.left + ' Einheiten') + ' frei.', true); return; }
        var mail = mailEl.checked && !ohneMail(), pendEl = o.querySelector('#tmPend');
        var nm = String(o.querySelector('#tmName').value || '').trim();
        if (!nm) { meldung('Bitte einen Namen angeben.', true); return; }
        var gob2 = force === true ? o.querySelector('#tmForce') : o.querySelector('#tmGo'); gob2.disabled = true;
        schluessel(nm).then(function (schl) {
        absenden('termin/eintragen-mehrere', {
          art: mk ? 'karte' : mg ? 'gutschein' : 'bar', code: mk ? ks.value : mg ? gs.value : '', rest_erledigt: mg && restEl.checked, name: o.querySelector('#tmName').value, email: schl,
          phone: o.querySelector('#tmPhone').value,
          termine: rows.map(function (r) { return { date: r.date, start: r.start, minutes: Number(r.minutes), ort: r.ort }; }),
          mail: mail, hinweis: mail ? hintEl.value : '', mitOffenen: pendEl.hidden ? true : o.querySelector('#tmPendOn').checked, force: force === true
        }, force === true ? o.querySelector('#tmForce') : o.querySelector('#tmGo'), function (r) {
          info = null;   // Karten-Stand hat sich geändert
          return (r.count === 1 ? 'Eingetragen: ' : r.count + ' Termine eingetragen: ') + r.termine.map(function (x) { return fd(x.date) + ' ' + x.start; }).join(', ') + '.' +
            (r.karte ? ' Auf der Karte sind noch ' + r.karte.left + ' von ' + r.karte.total + ' frei.' : '') +
            (r.gutschein ? ' Gutschein eingelöst' + (r.gutschein.rest_cents ? ', Restguthaben ' + A.eur(r.gutschein.rest_cents) : '') + (r.gutschein.offen_cents ? ', noch zu zahlen ' + A.eur(r.gutschein.offen_cents) : '') + '.' : '') + kalenderText(r) +
            (r.mail ? ' Der Kunde hat EINE Mail mit ' + (r.mail_anzahl > 1 ? 'allen ' + r.mail_anzahl + ' Terminen' : 'dem Termin') + ' bekommen.'
              : mail ? ' Achtung: Die Mail ging nicht raus – sie steht aus (Termine unter „Termin eintragen“ später mailen).' : ' Keine Mail verschickt – die Termine warten auf die nächste Mail.');
        }, fertig);
        }).catch(function (e) { gob2.disabled = false; if (e && e.message === 'abgemeldet') return; meldung((e && e.message) || 'Der Kunde konnte nicht angelegt werden.', true); });
      }
      o.querySelector('#tmForm').onsubmit = function (e) { e.preventDefault(); los(false); };
      o.querySelector('#tmForce').onclick = function () { los(true); };
      if (neukunde) { art.value = 'bar'; typ.value = 'probe'; }
      function internMail() {   /* Kunde ohne eigene Adresse: Mail nur, wenn es ein Ziel gibt (Zahler / nachgetragene Adresse) */
        if (!intern) return;
        if (vor.mailOk !== true) {
          mailEl.checked = false; mailEl.disabled = true; o.querySelector('#tmMailBox').hidden = true;
          o.querySelector('#tmMailT').innerHTML = 'Keine Mail: Dieser Kunde hat keine E-Mail-Adresse und keinen Zahler mit Adresse.';
        } else {
          o.querySelector('#tmMailT').innerHTML = 'Terminbestätigung per Mail an den <b>Zahler</b> bzw. die hinterlegte Adresse schicken';
        }
      }
      function mailUi() {   /* ohne getippte Adresse: keine Mail anbieten */
        if (intern) return;
        var leer = !getippt();
        if (leer) {
          mailEl.checked = false; mailEl.disabled = true; o.querySelector('#tmMailBox').hidden = true;
          o.querySelector('#tmMailT').innerHTML = 'Keine Mail: ohne E-Mail-Adresse wird nichts verschickt. Du kannst sie sp&auml;ter im Kundenprofil nachtragen.';
        } else if (mailEl.disabled) {
          mailEl.disabled = false; mailEl.checked = true; o.querySelector('#tmMailBox').hidden = false;
          artWechsel();
        }
      }
      if (!intern) o.querySelector('#tmEmail').addEventListener('input', function () { mailUi();  });
      rowsRender();
      artWechsel();
      internMail();
      mailUi();
      if (mitGut) gsUebernehmen();
      art.addEventListener('change', internMail); typ.addEventListener('change', internMail);
      art.addEventListener('change', mailUi); typ.addEventListener('change', mailUi);
    }).catch(function (e) { if (e && e.message !== 'abgemeldet') A.note(e.message || 'Das hat nicht geklappt.', true); });
  }

  /* ---------- Neuer Kunde (Probetraining für eine neue Person) ---------- */
  function neukunde(fertig) {
    var lastMsg = '';
    eintragen({ neukunde: true }, function (r) {
      var b = document.getElementById('refresh'), m = document.getElementById('msg');
      if (m) lastMsg = m.textContent;
      if (b) b.click();                         // Kalender und „Heute“ neu laden
      if (window.FDKunden && document.querySelector('[data-panel="kunden"]:not([hidden])')) window.FDKunden.open();
      if (lastMsg) setTimeout(function () { A.note(lastMsg); }, 1800);   // „Aktualisiert.“ soll die Meldung nicht überdecken
      if (fertig) fertig(r);
    });
  }

  /* Einstiege: Kachel auf „Heute“ und Knopf im Reiter „Kunden“ (admin.html bleibt unverändert) */
  function einhaengen() {
    var q = document.querySelector('[data-panel="heute"] .hd-quick');
    if (q && !document.getElementById('tileNeukunde')) {
      var t = document.createElement('button');
      t.type = 'button'; t.className = 'hd-tile'; t.id = 'tileNeukunde';
      t.innerHTML = '<b>+</b><span>Neuer Kunde</span>';
      t.onclick = function () { neukunde(); };
      q.appendChild(t);
      q.style.gridTemplateColumns = 'repeat(2,1fr)';
    }
    var ka = document.getElementById('kundenApp');
    if (ka && ka.parentNode && !document.getElementById('kundenNeu')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-blitz'; b.id = 'kundenNeu';
      b.style.cssText = 'width:100%;margin-bottom:14px';
      b.textContent = '+ Neuer Kunde mit Probetraining';
      b.onclick = function () { neukunde(); };
      ka.parentNode.insertBefore(b, ka);
    }
  }
  einhaengen();

  window.FDTermine = { verschieben: verschieben, eintragen: eintragen, neukunde: neukunde };
})();
