/* Kursbuchung – fitnessdonner.de/kurs-buchen.html
   Aufbau wie termin-buchen.html: Schrittleiste mit Punkten, Warenkorb-Leiste, Kasse.
   Ablauf: 1 Kurs (Kursplan, mit Rückfrage) → 2 Karte oder Einzelticket → 3 Kasse → Stripe
   Parameter: ?k=<kurs>&d=<datum> (springt direkt zu Schritt 2), &angebot=<token> (Warteliste),
              &abgebrochen=1 (zurück von Stripe), &p=<anbieterin> (Standard niklas), &embed=1 (iframe) */
var API_BASE = window.FD_API_BASE || 'https://fitnessdonner-gutscheine.coaching-by-niklas99.workers.dev';

(function () {
  var Q = new URLSearchParams(location.search);
  var P = (Q.get('p') || 'niklas').toLowerCase();
  var EMBED = Q.get('embed') === '1';
  var el = function (id) { return document.getElementById(id); };
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  // dabei: Kurse, die mit einer Karte gleich mitgebucht werden ('kurs|datum'), der gewählte ist von Anfang an drin
  var S = { data: null, kurs: null, termin: null, art: '', dabei: [], gutschein: null, angebot: Q.get('angebot') || '', step: 1, hierErn: false };
  var NIKLAS = P === 'niklas' && !EMBED;   // Ernährung und Google-Bewertung gehören nur zu Fitness Donner
  if (EMBED) document.body.classList.add('ku-embed');

  // Kurse + Ernährung: Das Gespräch läuft über Foodiary, der Link steht nach der Kursbuchung auf der Bestätigungsseite
  function ernSetzen(an) { try { if (an) sessionStorage.setItem('fd_dazu', 'ernaehrung'); else sessionStorage.removeItem('fd_dazu'); } catch (e) {} }
  function ernDabei() { try { return NIKLAS && sessionStorage.getItem('fd_dazu') === 'ernaehrung'; } catch (e) { return false; } }
  if (Q.get('dazu') !== 'ernaehrung' && Q.get('abgebrochen') !== '1') ernSetzen(false);
  if (Q.get('dazu') === 'ernaehrung') ernSetzen(true);
  el('googleStern').hidden = !NIKLAS;

  /* ---------- Hilfen ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function eur(c) { var v = (c / 100).toFixed(2).replace('.', ','); return (v.slice(-3) === ',00' ? v.slice(0, -3) : v) + ' €'; }
  function dobj(iso) { return new Date(iso + 'T12:00:00Z'); }
  function dk(iso) { var d = dobj(iso); return WD[d.getUTCDay()] + ' ' + ('0' + d.getUTCDate()).slice(-2) + '.' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '.'; }
  function dl(iso) { return dk(iso) + iso.slice(0, 4); }
  var WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function lang(iso) { var d = dobj(iso); return WDL[d.getUTCDay()] + ', ' + d.getUTCDate() + '. ' + MON[d.getUTCMonth()]; }
  function kurz(iso) { var d = lang(iso); return d.slice(0, 2) + d.slice(d.indexOf(',')); }
  function haken() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; }
  function fail(t) { var e = el('error'); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); groesse(); }
  function clearError() { el('error').hidden = true; }
  function hinweis(html) { el('notice').innerHTML = html || ''; el('notice').hidden = !html; }
  function store(fn) { try { return fn(window.sessionStorage); } catch (e) { return null; } }
  function rid() { var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  var HOLD = store(function (s) { var h = s.getItem('fd_kurs_hold'); if (!h) { h = rid(); s.setItem('fd_kurs_hold', h); } return h; }) || rid();
  function api(path, body) {
    return fetch(API_BASE + '/api/kurse' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined)
      .then(function (r) { return r.json().then(function (d) { return { s: r.status, d: d }; }); });
  }
  function groesse() {
    if (!EMBED || !window.parent || window.parent === window) return;
    try { window.parent.postMessage({ fdKurse: { hoehe: document.documentElement.scrollHeight } }, '*'); } catch (e) {}
  }
  if (EMBED && window.ResizeObserver) new ResizeObserver(groesse).observe(document.body);

  function saveDraft() {
    store(function (s) {
      s.setItem('fd_kurs', JSON.stringify({ u: location.search, step: S.step, k: S.kurs && S.kurs.id, d: S.termin && S.termin.datum, art: S.art, dabei: S.dabei,
        name: el('name').value, email: el('email').value, phone: el('phone').value, gutschein: el('gutschein').value }));
    });
  }
  function loadDraft() { var raw = store(function (s) { return s.getItem('fd_kurs'); }); try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }

  /* ---------- Schritte ---------- */
  function scrollOben() {
    var sec = document.querySelector('.tk-section');
    if (!sec) return;
    var navh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navh')) || 0;
    var top = sec.getBoundingClientRect().top + window.scrollY - navh - el('stepBar').offsetHeight;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
  var NAMEN = ['Kurs', 'Karte', 'Kasse'];
  function voll() { return !!S.termin && S.termin.frei < 1; }
  function frei(n) { return n === 1 || (n === 2 ? !!S.termin : !!S.termin && !!S.art); }
  function renderBar() {
    var box = el('stepInner');
    box.innerHTML = '';
    NAMEN.forEach(function (name, i) {
      var n = i + 1, b = document.createElement('button');
      b.type = 'button';
      b.className = 'tk-step' + (n === S.step ? ' is-now' : '') + (n < S.step ? ' is-done' : '');
      b.setAttribute('data-goto', n);
      if (n === S.step) b.setAttribute('aria-current', 'step');
      b.disabled = n > S.step && !frei(n);
      b.innerHTML = '<span class="n">' + n + '</span><span class="l">' + (n === 2 && S.art === 'tageskarte' ? 'Ticket' : name) + '</span>';
      b.onclick = function () { goStep(n); };
      box.appendChild(b);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-nr]'), function (e) { e.textContent = 'Schritt ' + e.getAttribute('data-nr') + ' von ' + NAMEN.length; });
  }
  function goStep(n) {
    if (!frei(n)) n = S.termin ? 2 : 1;
    S.step = n;
    Array.prototype.forEach.call(document.querySelectorAll('.tk-panel'), function (p) { p.hidden = Number(p.getAttribute('data-panel')) !== n; });
    clearError();
    neu();
    saveDraft();
    if (!EMBED) scrollOben();
  }
  /** Alles neu zeichnen, was von der Auswahl abhängt */
  function neu() {
    renderBar();
    if (S.step === 2) renderAngebot();
    if (S.step === 3) renderKasse();
    renderKorb();
    groesse();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (b) { b.onclick = function () { goStep(Number(b.getAttribute('data-back'))); }; });
  el('weiter').onclick = function () { goStep(S.step + 1); };
  el('kurz').onclick = function () { el('korbBox').scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  /* ---------- Rückfrage und grüner Haken (wie bei der Terminwahl fürs Training) ---------- */
  var sheetZu = null;
  function sheet(o) {
    var box = el('sheet');
    box.classList.toggle('is-ok', !!o.ok);
    el('sheetE').textContent = o.e;
    el('sheetH').textContent = o.h;
    el('sheetP').textContent = o.p;
    el('sheetJa').textContent = o.ja;
    el('sheetJa').onclick = o.jaFn;
    el('sheetNein').textContent = o.nein;
    el('sheetNein').onclick = sheetWeg;
    if (box.hidden) { sheetZu = document.activeElement; box.hidden = false; document.documentElement.classList.add('tk-modal-open'); }
    el('sheetJa').focus({ preventScroll: true });
  }
  function sheetWeg() {
    el('sheet').hidden = true;
    document.documentElement.classList.remove('tk-modal-open');
    if (sheetZu && document.contains(sheetZu)) sheetZu.focus({ preventScroll: true });
    sheetZu = null;
  }
  el('sheetBg').onclick = sheetWeg;
  document.addEventListener('keydown', function (e) {
    if (el('sheet').hidden) return;
    if (e.key === 'Escape') return sheetWeg();
    if (e.key !== 'Tab') return;
    e.preventDefault();   // Fokus bleibt im Fenster
    (document.activeElement === el('sheetJa') ? el('sheetNein') : el('sheetJa')).focus();
  });
  function weiterZu(n) { return function () { sheetWeg(); goStep(n); }; }
  function fragen(k, t) {
    var wo = k.titel + ', ' + t.start + '\u2013' + t.ende + ' Uhr', da = S.termin && S.kurs.id === k.id && S.termin.datum === t.datum;
    var nimm = function () { if (!da) waehle(k.id, t.datum); hinweis(''); planZeigen(t.datum); neu(); saveDraft(); };
    // Eingebettet ist der Rahmen so hoch wie die Seite, ein Fenster in der Mitte wäre oft nicht zu sehen
    if (EMBED) { nimm(); return goStep(2); }
    if (t.frei < 1) return sheet({ e: 'Dieser Kurs ist ausgebucht', h: lang(t.datum), p: wo, ja: 'Auf die Warteliste', nein: 'Anderen Kurs w\u00e4hlen', jaFn: function () { nimm(); weiterZu(2)(); } });
    var ok = function () { sheet({ ok: true, e: 'Kurs ausgew\u00e4hlt', h: lang(t.datum), p: wo, ja: 'Weiter zur Karte', nein: 'Anderen Kurs w\u00e4hlen', jaFn: weiterZu(2) }); };
    if (da) return ok();
    sheet({ e: 'Diesen Kurs nehmen?', h: lang(t.datum), p: wo + ', ' + k.ort, ja: 'Ja, Kurs ausw\u00e4hlen', nein: 'Anderer Kurs', jaFn: function () { nimm(); ok(); } });
  }

  function waehle(kursId, datum) {
    var k = S.data.kurse.filter(function (x) { return x.id === kursId; })[0];
    var t = k && k.termine.filter(function (x) { return x.datum === datum; })[0];
    if (!k || !t || t.abgesagt || t.buchbar === false) return false;
    S.kurs = k; S.termin = t; S.gutschein = null;
    S.dabei = terminDazu() ? [k.id + '|' + datum] : [];
    if (S.art === 'tageskarte' && !ticketFrei()) S.art = '';
    el('wlDone').hidden = true;
    return true;
  }
  /** Lässt sich der gewählte Termin beim Kartenkauf gleich mitbuchen? (karte_termin: der Server kann es) */
  function terminDazu() { return !!(S.data.karte_termin && S.termin && !S.termin.abgesagt && S.termin.buchbar !== false && S.termin.frei > 0); }
  function ticketFrei() { var pr = S.kurs.produkte.tageskarte; return !!(pr && pr.aktiv && S.termin.frei > 0 && S.termin.tageskarte_offen); }

  /* ---------- Schritt 2: Karte oder Einzelticket ---------- */
  /** ISO-Zeitpunkt → Datum in Berlin (Freischaltung gilt ab 00:00 Uhr deutscher Zeit) */
  function berlinTag(iso) {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso))
        .reduce(function (a, x) { a[x.type] = x.value; return a; }, {});
      return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function istKarte() { return !!S.art && S.art !== 'tageskarte'; }
  function karten() { return ['karte5', 'karte10'].filter(function (a) { return S.kurs.produkte[a] && S.kurs.produkte[a].aktiv; }); }
  function proKurs(a) { var p = S.kurs.produkte[a]; return p.cents / p.termine; }
  function kachel(art, name, cents, text, flag, zu) {
    var on = S.art === art;
    return '<button type="button" class="tk-type' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-art="' + art + '"' + (zu ? ' disabled' : '') + '>' + (flag ? '<span class="tk-flag">' + flag + '</span>' : '')
      + '<div class="tk-type-name">' + esc(name) + '</div><div class="tk-type-price">' + eur(cents) + '</div><div class="tk-type-desc">' + text + '</div></button>';
  }
  function renderAngebot() {
    var k = S.kurs, t = S.termin, ks = karten(), ticket = k.produkte.tageskarte, html = '';
    el('aKurs').textContent = k.titel + ', ' + kurz(t.datum) + ', ' + t.start + ' Uhr';
    var bester = Math.min.apply(null, ks.map(proKurs));
    ks.forEach(function (a) {
      var p = k.produkte[a];
      html += kachel(a, p.label, p.cents, p.termine + ' Kurse nach Wahl, ' + eur(proKurs(a)) + ' pro Kurs', ks.length > 1 && proKurs(a) === bester ? 'Bester Preis' : '');
    });
    if (ticket && ticket.aktiv && !voll()) {
      html += ticketFrei() ? kachel('tageskarte', ticket.label, ticket.cents, 'Nur dieser Kurs' + (t.frei <= 3 ? ', noch ' + t.frei + (t.frei === 1 ? ' Platz' : ' Plätze') : ''))
        : kachel('tageskarte', ticket.label, ticket.cents, 'Buchbar ab ' + kurz(berlinTag(t.tageskarte_ab)) + ', Karten haben Vorrang', '', true);
    }
    el('angebote').innerHTML = html;
    el('angebote').classList.toggle('ku-drei', el('angebote').children.length > 2);
    Array.prototype.forEach.call(el('angebote').querySelectorAll('[data-art]'), function (b) {
      b.onclick = function () { S.art = b.getAttribute('data-art'); S.angebot = ''; S.gutschein = null; hinweis(''); neu(); saveDraft(); };
    });
    el('wlBox').hidden = !voll();
    el('oderKarte').hidden = !voll() || !html;
    if (voll()) warteliste();
    renderKurse();
  }

  /* Mit der Karte gleich mitbuchen: der gewählte Kurs und, wenn der Server es kann, bis zu zwei weitere */
  var kwZahl = 4;
  function dabeiMax() { return S.data.karte_termine_max || 1; }
  function alleKurse() {
    var out = [];
    S.data.kurse.forEach(function (k) {
      if (k.anbieterin !== S.kurs.anbieterin) return;
      k.termine.forEach(function (t) { if (t.buchbar !== false && !t.abgesagt && t.frei > 0) out.push({ id: k.id + '|' + t.datum, kurs: k.id, titel: k.titel, datum: t.datum, start: t.start, ende: t.ende, frei: t.frei }); });
    });
    return out.sort(function (a, b) { return (a.datum + a.start).localeCompare(b.datum + b.start); });
  }
  function dabei() { return istKarte() && S.data.karte_termin ? alleKurse().filter(function (x) { return S.dabei.indexOf(x.id) >= 0; }).slice(0, dabeiMax()) : []; }
  function renderKurse() {
    var an = istKarte() && S.data.karte_termin, max = dabeiMax(), da = an ? dabei().map(function (x) { return x.id; }) : [], alle = an ? alleKurse() : [];
    if (max < 2) alle = alle.filter(function (x) { return S.termin && x.id === S.kurs.id + '|' + S.termin.datum; });
    el('kursWahl').hidden = !alle.length;
    if (!alle.length) return;
    el('kwH').textContent = max < 2 ? 'Dein Kurs ist gleich mitgebucht' : da.length ? 'Gleich weitere Kurse sichern?' : 'Gleich die ersten Kurse sichern?';
    el('kwP').textContent = max < 2 ? 'Alle weiteren buchst du später im Mitgliederbereich oder per WhatsApp.' : 'Bis zu ' + max + ' kannst du jetzt schon mitbuchen. Alle weiteren buchst du später im Mitgliederbereich oder per WhatsApp.';
    // Der gewählte Kurs steht oben, auch wenn er erst in ein paar Wochen ist
    var eigen = S.termin ? S.kurs.id + '|' + S.termin.datum : '';
    var liste = alle.filter(function (x) { return x.id === eigen; }).concat(alle.filter(function (x) { return x.id !== eigen; }));
    el('kwListe').innerHTML = liste.filter(function (x, i) { return i < kwZahl || da.indexOf(x.id) >= 0; }).map(function (x) {
      var on = da.indexOf(x.id) >= 0;
      return '<button type="button" class="tk-kw-k' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-kw="' + esc(x.id) + '"' + (!on && da.length >= max ? ' disabled' : '') + '>'
        + '<span class="z"><b>' + esc(kurz(x.datum)) + '</b><span>' + esc(x.start + '\u2013' + x.ende) + ' Uhr</span></span><span class="n">' + esc(x.titel) + (x.frei <= 3 ? '<small>noch ' + x.frei + (x.frei === 1 ? ' Platz' : ' Plätze') + '</small>' : '') + '</span>'
        + '<span class="w">' + (on ? haken() + 'Dabei' : 'Dazu') + '</span></button>';
    }).join('');
    el('kwMehr').hidden = liste.length <= kwZahl;
    Array.prototype.forEach.call(el('kwListe').querySelectorAll('[data-kw]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-kw'), w = dabei().map(function (x) { return x.id; }), i = w.indexOf(id);
        if (i >= 0) w.splice(i, 1); else w.push(id);
        S.dabei = w;
        neu(); saveDraft();
      };
    });
  }
  el('kwMehr').onclick = function () { kwZahl += 8; renderKurse(); groesse(); };

  /* ---------- Warenkorb: speist die Leiste unten und die Liste an der Kasse ---------- */
  function produkt() { return S.kurs.produkte[S.art]; }
  function rabatt() { return S.gutschein ? S.gutschein.discount_cents : 0; }
  function posten() {
    var out = [], k = S.kurs, t = S.termin;
    if (k && S.art) {
      var p = produkt(), da = dabei(), bild = /^preis-|\.webp$/.test(k.bild || '') ? k.bild : 'preis-kurse-640.webp';
      if (istKarte()) out.push({ t: p.label + ' Kurse', p: p.cents, zu: 2, bild: 'preis-kurse-640.webp',
        s: [p.termine + ' Kurse nach Wahl'].concat(da.map(function (x) { return kurz(x.datum) + ', ' + x.start + ' Uhr: ' + x.titel; })),
        nach: da.length ? 'Weitere Kurse buchst du im Mitgliederbereich oder per WhatsApp' : 'Noch kein Kurs gebucht. Das machst du danach im Mitgliederbereich oder per WhatsApp' });
      else out.push({ t: p.label + ' ' + k.titel, p: p.cents, zu: 2, bild: bild, s: [kurz(t.datum) + ', ' + t.start + '\u2013' + t.ende + ' Uhr', k.ort + (k.adresse ? ', ' + k.adresse : ''), 'mit ' + k.anbieterin] });
      if (rabatt()) out.push({ t: 'Gutschein ' + S.gutschein.code, s: [], p: -rabatt() });
    } else if (k && !voll()) out.push({ t: k.titel + ', ' + kurz(t.datum), s: [], p: 0 });
    if (ernDabei()) out.push({ t: 'Erstgespräch Ernährung', p: 0, weg: 'ern', bild: 'preis-ekurs-640.webp', s: ['30 Minuten online, über meinen Partner Foodiary', 'Die Zeit suchst du direkt nach der Buchung aus'] });
    return out;
  }
  function offen() { return S.art ? Math.max(0, produkt().cents - rabatt()) : 0; }
  function renderKorb() {
    var liste = posten(), n = liste.filter(function (x) { return !(x.p < 0); }).length, fertig = frei(S.step + 1);
    el('korb').hidden = S.step === 3 || !S.data || !S.data.kurse.length || (S.step === 1 && !S.termin) || (S.step === 2 && voll() && !S.art);
    el('korbZahl').textContent = 'Dein Warenkorb' + (n > 1 ? ' (' + n + ')' : '');
    el('korbWas').textContent = liste.map(function (x) { return x.t; }).join(' + ') || 'Noch leer';
    el('korbPreis').textContent = eur(offen());
    el('weiter').disabled = !fertig;
    el('weiter').textContent = S.step === 1 ? (voll() ? 'Zur Warteliste' : 'Weiter zur Karte') : fertig ? 'Zur Kasse' : 'Karte wählen';
  }

  /* ---------- Warteliste ---------- */
  function warteliste() {
    el('wlText').textContent = String(S.data.texte.warteliste_info || '').replace('ein festes Zeitfenster', S.data.warteliste_stunden + ' Stunden Zeit');
    el('wlOkText').textContent = 'Ich bin einverstanden, dass meine Angaben für die Warteliste dieses Termins gespeichert und nach dem Termin gelöscht werden.';
    if (!el('wlName').value) el('wlName').value = el('name').value;
    if (!el('wlMail').value) el('wlMail').value = el('email').value;
    if (!el('wlPhone').value) el('wlPhone').value = el('phone').value;
  }
  el('wlBtn').onclick = function () {
    clearError();
    el('wlBtn').disabled = true;
    api('/warteliste', { p: P, kurs: S.kurs.id, datum: S.termin.datum, name: el('wlName').value, email: el('wlMail').value, phone: el('wlPhone').value, datenschutz_ok: el('wlOk').checked })
      .then(function (r) {
        el('wlBtn').disabled = false;
        if (r.s !== 200) { fail(r.d.error || 'Das hat nicht geklappt.'); return; }
        el('wlDone').textContent = r.d.schon ? 'Du stehst schon auf der Warteliste – du bekommst eine Mail, sobald ein Platz frei wird.'
          : 'Eingetragen' + (r.d.position ? ' (Platz ' + r.d.position + ')' : '') + '. Du bekommst gleich eine Bestätigung per Mail.';
        el('wlDone').hidden = false;
        groesse();
      }).catch(function () { el('wlBtn').disabled = false; fail('Keine Verbindung.'); });
  };

  /* ---------- Schritt 3: Kasse ---------- */
  function renderKasse() {
    var liste = posten(), p = produkt(), karte = istKarte(), summe = offen();
    el('korbListe').innerHTML = liste.map(function (x) {
      return '<div class="tk-po' + (x.p < 0 ? ' is-ab' : '') + '">' + (x.bild ? '<img src="' + esc(x.bild) + '" alt="" width="64" height="64" loading="lazy">' : '')
        + '<div class="tk-po-t"><b>' + esc(x.t) + '</b>' + x.s.concat(x.nach || []).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('')
        + (x.zu || x.weg ? '<div class="tk-po-k">' + (x.zu ? '<button type="button" data-zu="' + x.zu + '">ändern</button>' : '<button type="button" data-raus="1">entfernen</button>') + '</div>' : '')
        + '</div><div class="tk-po-p">' + (x.p < 0 ? '\u2212' + eur(-x.p) : eur(x.p)) + '</div></div>';
    }).join('');
    Array.prototype.forEach.call(el('korbListe').querySelectorAll('button'), function (b) {
      b.onclick = function () { if (b.getAttribute('data-zu')) return goStep(Number(b.getAttribute('data-zu'))); S.hierErn = false; ernSetzen(false); neu(); };
    });
    el('orderList').innerHTML = (karte ? [S.data.gueltig_monate + ' Monate gültig, Vorrang vor Einzeltickets', 'Absage bis ' + (S.data.absage_stunden || 24) + ' Stunden vorher: Einheit wird gutgeschrieben'] : ['Dein Platz ist mit der Zahlung fest gebucht'])
      .map(function (x) { return '<li>' + x + '</li>'; }).join('');
    el('regelnListe').innerHTML = ((karte ? S.data.texte.regeln_karte : S.data.texte.regeln_ticket) || S.data.texte.regeln || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('');
    if (el('gutschein').value) el('gsBox').open = true;
    var aus = !karte && p.widerruf_ausgeschlossen;
    el('widerrufLabel').textContent = aus ? S.data.texte.widerruf_aus_check : S.data.texte.widerruf_an_check;
    el('sumValue').textContent = eur(summe);
    el('payBtn').textContent = summe <= 0 ? 'Verbindlich buchen' : karte ? 'Zahlungspflichtig kaufen' : 'Zahlungspflichtig buchen';
    el('secure').hidden = summe <= 0;
    el('kurzWas').textContent = liste[0].t + (ernDabei() ? ' + 1 weiteres' : '');
    el('kurzPreis').textContent = eur(summe);
    if (S.angebot) hinweis('<b>Dein Platz von der Warteliste ist für dich reserviert.</b> Buche ihn jetzt mit einem Einzelticket. Das Angebot gilt bis zur Uhrzeit aus deiner Mail.');
    renderVorschlaege();
  }
  function renderVorschlaege() {
    var v = [], k5 = S.kurs.produkte.karte5, t = S.kurs.produkte.tageskarte;
    if (S.art === 'tageskarte' && !S.angebot && terminDazu() && k5 && k5.aktiv && proKurs('karte5') < t.cents) {
      v.push({ id: 'karte5', bild: 'preis-kurse-640.webp', t: 'Lieber gleich die 5er-Karte?', s: eur(proKurs('karte5')) + ' statt ' + eur(t.cents) + ' pro Kurs. Dein Kurs bleibt drin.', k: 'Wechseln, ' + eur(k5.cents) });
    }
    if (NIKLAS && (S.hierErn || !ernDabei())) {
      v.push({ id: 'ern', an: ernDabei(), bild: 'preis-ekurs-640.webp', t: 'Erstgespräch Ernährung', s: '30 Minuten online, kostenlos und unverbindlich.', k: ernDabei() ? '✓ Dabei, entfernen' : 'Dazu, 0 €' });
    }
    el('vorBox').hidden = !v.length;
    el('vorListe').innerHTML = v.map(function (x) {
      return '<div class="tk-vk' + (x.an ? ' on' : '') + '" data-v="' + x.id + '"><img src="' + x.bild + '" alt="" width="96" height="96" loading="lazy"><div class="tk-vk-t"><b>' + x.t + '</b><span>' + x.s + '</span></div>'
        + '<div class="tk-vk-k"><button type="button"' + (x.an ? ' class="weg"' : '') + '>' + x.k.replace(/ €/, '&nbsp;€') + '</button></div></div>';
    }).join('');
    Array.prototype.forEach.call(el('vorListe').querySelectorAll('button'), function (b) {
      b.onclick = function () {
        if (b.closest('.tk-vk').getAttribute('data-v') === 'ern') { S.hierErn = !ernDabei(); ernSetzen(S.hierErn); }
        else { S.art = 'karte5'; S.gutschein = null; el('gsMsg').textContent = ''; S.dabei = [S.kurs.id + '|' + S.termin.datum]; }
        neu(); saveDraft();
      };
    });
  }
  el('gsBtn').onclick = function () {
    var code = el('gutschein').value.trim();
    if (!code) { S.gutschein = null; el('gsMsg').textContent = ''; neu(); return; }
    el('gsMsg').textContent = 'Moment …';
    api('/gutschein', { p: P, code: code, preis_cents: produkt().cents }).then(function (r) {
      if (!r.d.ok) { S.gutschein = null; el('gsMsg').textContent = r.d.error; neu(); return; }
      S.gutschein = r.d;
      el('gsMsg').innerHTML = '<span style="color:var(--blitz)">' + eur(r.d.discount_cents) + ' werden angerechnet'
        + (r.d.rest_cents > r.d.discount_cents ? ' – Restguthaben danach ' + eur(r.d.rest_cents - r.d.discount_cents) : '') + '.</span>';
      neu();
    }).catch(function () { el('gsMsg').textContent = 'Keine Verbindung.'; });
  };

  el('form').onsubmit = function (e) {
    e.preventDefault();
    clearError();
    if (!el('widerrufOk').checked) {
      var wb = el('consentBox'), wf = wb.parentNode.querySelector('.tk-fehl');
      if (!wf) { wf = document.createElement('p'); wf.className = 'tk-fehl'; wf.setAttribute('role', 'alert'); wb.parentNode.insertBefore(wf, wb.nextSibling); el('widerrufOk').addEventListener('change', function () { if (wf.parentNode) wf.parentNode.removeChild(wf); }); }
      wf.textContent = 'Setz hier bitte noch das Häkchen, dann geht es zur Zahlung.';
      wb.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    var btn = el('payBtn'), alt = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Moment …';
    saveDraft();
    var p = produkt();
    var body = { p: P, kurs: S.kurs.id, art: S.art, name: el('name').value, email: el('email').value, phone: el('phone').value, hold: HOLD };
    if (S.art === 'tageskarte') body.datum = S.termin.datum;
    else {
      var da = dabei().map(function (x) { return { kurs: x.kurs, datum: x.datum }; });
      if (da.length) body.erster_termin = da[0];
      if (da.length > 1) body.weitere_termine = da.slice(1);
    }
    if (S.gutschein) body.gutschein = S.gutschein.code;
    if (S.angebot) body.angebot = S.angebot;
    if (S.art !== 'tageskarte' || !p.widerruf_ausgeschlossen) body.vorzeitig = true; else body.widerruf_ok = true;
    api('/checkout', body).then(function (r) {
      if (r.s === 200 && r.d.status === 'payment' && r.d.url) {
        try { (EMBED ? window.top : window).location.href = r.d.url; } catch (err) { window.open(r.d.url, '_blank'); }
        return;
      }
      btn.disabled = false;
      btn.textContent = alt;
      if (r.s === 200 && r.d.status === 'confirmed') {
        store(function (s) { s.removeItem('fd_kurs'); });
        var abs = new URL('kurs-buchung.html?p=' + encodeURIComponent(P) + '&o=' + encodeURIComponent(r.d.o) + '&t=' + encodeURIComponent(r.d.t), location.href).href;
        try { (EMBED ? window.top : window).location.href = abs; } catch (err) { location.href = abs; }
        return;
      }
      fail(r.d.error || 'Das hat nicht geklappt. Bitte versuch es noch einmal.');
      if (r.d.voll) neuLaden(function () { goStep(2); });
      else if (r.d.termin_weg) {   // nur der vergebene Kurs fliegt raus, die Karte und die übrigen bleiben im Warenkorb
        var bleibt = S.dabei.filter(function (x) { return r.d.weg && x !== r.d.weg; });
        neuLaden(function () { S.dabei = bleibt; neu(); saveDraft(); });
      }
    }).catch(function () { btn.disabled = false; btn.textContent = alt; fail('Keine Verbindung. Bitte prüfe dein Internet und versuch es noch einmal.'); });
  };

  /* ---------- Laden ---------- */
  function planZeigen(tag) {
    window.FDKursplan.start(el('plan'), {
      daten: S.data, tag: tag, knopf: 'Ausw&auml;hlen',
      gewaehlt: S.termin ? S.kurs.id + '|' + S.termin.datum : '',
      onBuchen: fragen,
      onRender: groesse,
    });
  }
  function neuLaden(dann) {
    api('?p=' + encodeURIComponent(P)).then(function (r) {
      if (r.s === 200) {
        S.data = r.d;
        var kid = S.kurs && S.kurs.id, d = S.termin && S.termin.datum;
        if (kid && d) waehle(kid, d);
        planZeigen(d);
      }
      if (dann) dann();
    });
  }

  function start() {
    api('?p=' + encodeURIComponent(P)).then(function (r) {
      el('loading').hidden = true;
      S.data = r.s === 200 ? r.d : { kurse: [], stoerung: true };
      var draft = loadDraft();
      if (draft) { el('name').value = draft.name || ''; el('email').value = draft.email || ''; el('phone').value = draft.phone || ''; el('gutschein').value = draft.gutschein || ''; }
      var k = Q.get('k'), d = Q.get('d'), zurueck = Q.get('abgebrochen') === '1';
      var alt = draft && draft.k && draft.d && (zurueck || draft.u === location.search) ? draft : null;   // zurück von Stripe oder Seite neu geladen
      if (alt) { k = alt.k; d = alt.d; }
      if (!(k && d && waehle(k, d))) {
        if (k && d && S.data.kurse.length) hinweis('<b>Dieser Kurs lässt sich nicht mehr buchen.</b> Such dir einfach einen anderen aus.');
        planZeigen(d || '');
        return goStep(1);
      }
      planZeigen(d);
      if (S.angebot) { S.art = 'tageskarte'; return goStep(3); }
      if (!alt) return goStep(2);
      if (alt.art && S.kurs.produkte[alt.art] && (alt.art !== 'tageskarte' || ticketFrei())) S.art = alt.art;
      if (alt.dabei) S.dabei = alt.dabei;
      if (zurueck) hinweis('<b>Zahlung abgebrochen.</b> Deine Auswahl ist noch da.');
      goStep(zurueck ? 3 : alt.step || 1);
    }).catch(function () { el('loading').hidden = true; S.data = { kurse: [], stoerung: true }; planZeigen(''); goStep(1); });
  }

  // Wer von der Zahlseite zurückkommt (auch per Zurück-Taste), gibt zuerst seine Reservierung frei
  fetch(API_BASE + '/api/kurse/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hold: HOLD }) })
    .catch(function () {}).then(start);
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
