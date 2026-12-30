/* Kursbuchung – fitnessdonner.de/kurs-buchen.html
   Ablauf: 1 Termin (Kursplan) → 2 Angebot (10er, 5er, Einzelticket) → 3 Daten → Stripe
   Parameter: ?k=<kurs>&d=<datum> (springt direkt zu Schritt 2), &angebot=<token> (Warteliste),
              &abgebrochen=1 (zurück von Stripe), &p=<anbieterin> (Standard niklas), &embed=1 (iframe) */
var API_BASE = window.FD_API_BASE || 'https://fitnessdonner-gutscheine.coaching-by-niklas99.workers.dev';

(function () {
  var Q = new URLSearchParams(location.search);
  var P = (Q.get('p') || 'niklas').toLowerCase();
  var EMBED = Q.get('embed') === '1';
  var el = function (id) { return document.getElementById(id); };
  var WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var S = { data: null, kurs: null, termin: null, art: '', mitTermin: true, gutschein: null, angebot: Q.get('angebot') || '', step: 1 };
  if (EMBED) document.body.classList.add('ku-embed');

  // Kurse + Ernährung: Das Gespräch läuft über Foodiary, der Link steht nach der Kursbuchung auf der Bestätigungsseite
  try {
    if (Q.get('dazu') === 'ernaehrung') sessionStorage.setItem('fd_dazu', 'ernaehrung');
    else if (Q.get('abgebrochen') !== '1') sessionStorage.removeItem('fd_dazu');
    el('dazuErn').hidden = sessionStorage.getItem('fd_dazu') !== 'ernaehrung';
  } catch (e) {}

  /* ---------- Hilfen ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function eur(c) { var v = (c / 100).toFixed(2).replace('.', ','); return (v.slice(-3) === ',00' ? v.slice(0, -3) : v) + ' €'; }
  function dobj(iso) { return new Date(iso + 'T12:00:00Z'); }
  function dk(iso) { var d = dobj(iso); return WD[d.getUTCDay()] + ' ' + ('0' + d.getUTCDate()).slice(-2) + '.' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '.'; }
  function dl(iso) { return dk(iso) + iso.slice(0, 4); }
  function fail(t) { var e = el('error'); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); groesse(); }
  function clearError() { el('error').hidden = true; }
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
      s.setItem('fd_kurs', JSON.stringify({ k: S.kurs && S.kurs.id, d: S.termin && S.termin.datum, art: S.art, mit: S.mitTermin,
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
  function goStep(n) {
    if (n >= 2 && !S.termin) return;
    if (n >= 3 && !S.art) return;
    S.step = n;
    document.documentElement.classList.toggle('ku-weiter', n > 1);
    Array.prototype.forEach.call(document.querySelectorAll('.tk-panel'), function (p) { p.hidden = Number(p.getAttribute('data-panel')) !== n; });
    Array.prototype.forEach.call(document.querySelectorAll('.tk-step'), function (b) {
      var s = Number(b.getAttribute('data-goto'));
      b.classList.toggle('is-now', s === n);
      b.classList.toggle('is-done', s < n);
    });
    if (n === 2) renderAngebot();
    if (n === 3) renderDaten();
    clearError();
    if (!EMBED && n > 1) scrollOben();
    groesse();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (b) { b.onclick = function () { goStep(Number(b.getAttribute('data-back'))); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.tk-step'), function (b) { b.onclick = function () { goStep(Number(b.getAttribute('data-goto'))); }; });

  function waehle(kursId, datum) {
    var k = S.data.kurse.filter(function (x) { return x.id === kursId; })[0];
    var t = k && k.termine.filter(function (x) { return x.datum === datum; })[0];
    if (!k || !t) return false;
    S.kurs = k; S.termin = t; S.art = ''; S.gutschein = null; S.mitTermin = true;
    el('wlBox').hidden = true;
    return true;
  }
  function startdatum(datum) { return (S.kurs.startdaten || []).filter(function (x) { return x.datum === datum; })[0]; }

  /** Lässt sich der gewählte Termin beim Kartenkauf gleich mitbuchen? (karte_termin: der Server kann es) */
  function terminDazu() { return !!(S.data.karte_termin && S.termin && !S.termin.abgesagt && S.termin.buchbar !== false && S.termin.frei > 0); }

  /* ---------- Schritt 2: Angebot ---------- */
  function pill(t) {
    if (t.abgesagt) return '<span class="kp-pill">Fällt aus</span>';
    if (t.frei < 1) return '<span class="kp-pill voll">Ausgebucht</span>';
    if (t.frei <= 3) return '<span class="kp-pill knapp">Noch ' + t.frei + (t.frei === 1 ? ' Platz' : ' Plätze') + '</span>';
    return '<span class="kp-pill gut">' + t.frei + ' Plätze frei</span>';
  }
  /** ISO-Zeitpunkt → Datum in Berlin (Freischaltung gilt ab 00:00 Uhr deutscher Zeit) */
  function berlinTag(iso) {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(iso))
        .reduce(function (a, x) { a[x.type] = x.value; return a; }, {});
      return p.year + '-' + p.month + '-' + p.day;
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function tageTxt(n) { return n + (Number(n) === 1 ? ' Tag' : ' Tage'); }
  var ICO_KARTE = '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="14" width="30" height="22" rx="3"/><path d="M12 9h30v22"/><path d="M6 22h30"/></svg>';
  var ICO_TICKET = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 15h38v6a3 3 0 0 0 0 6v6H5v-6a3 3 0 0 0 0-6z"/><path d="M30 15v18" stroke-dasharray="2 4"/></svg>';
  function punkte(a) { return '<ul class="ku-pkt">' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function karte(o) {
    return '<article class="ku-ang' + (o.erstes ? ' erstes' : '') + (o.zu ? ' zu' : '') + '">'
      + (o.flag ? '<span class="ku-flag">' + o.flag + '</span>' : '')
      + '<div class="ku-ico">' + o.icon + '</div>'
      + '<div class="ku-tag">' + o.tag + '</div>'
      + '<h3 class="ku-ang-name">' + o.name + '</h3>'
      + '<div class="ku-ang-preis">' + eur(o.cents) + '<small>' + o.einheit + '</small></div>'
      + punkte(o.punkte)
      + '<div class="ku-ang-aktion">' + (o.aktion || '') + '</div></article>';
  }
  function kartenAngebot(art) {
    var k = S.kurs, pr = k.produkte[art];
    if (!pr || !pr.aktiv) return '';
    var n = pr.termine;
    return karte({ name: pr.label, tag: 'Ohne feste Termine', icon: ICO_KARTE, cents: pr.cents, einheit: eur(Math.round(pr.cents / n)) + ' pro Kurs', erstes: art === 'karte10',
      flag: art === 'karte10' ? 'Bester Preis' : '',
      punkte: (terminDazu() ? ['Dein Termin am ' + dk(S.termin.datum) + ' ist gleich dabei'] : []).concat([n + ' Kurse frei wählbar, ' + S.data.gueltig_monate + ' Monate gültig', 'Vorrang vor Einzeltickets',
        'Absage bis ' + (S.data.absage_stunden || 24) + ' Std. vorher: wird gutgeschrieben']),
      aktion: '<button type="button" class="btn ' + (art === 'karte10' ? 'btn-blitz' : 'btn-ghost') + '" data-art="' + art + '">' + esc(pr.label) + ' wählen</button>' });
  }
  function einzelAngebot() {
    var k = S.kurs, t = S.termin, pr = k.produkte.tageskarte;
    if (!pr || !pr.aktiv) return '';
    var o = { name: pr.label, tag: 'Nur dieser Termin', icon: ICO_TICKET, cents: pr.cents, einheit: 'für diesen Termin' };
    if (t.frei < 1) {
      o.punkte = ['Dieser Termin ist ausgebucht', 'Warteliste: Mail, sobald ein Platz frei wird', S.data.warteliste_stunden + ' Stunden Zeit zum Buchen'];
      o.aktion = '<button type="button" class="btn btn-ghost" id="wlAuf">Auf die Warteliste</button>';
    } else if (!t.tageskarte_offen) {
      var ab = berlinTag(t.tageskarte_ab);
      o.zu = true;
      o.punkte = ['Buchbar ab ' + dk(ab), 'Bis dahin haben Karten Vorrang'];
      o.aktion = '<button type="button" class="btn btn-ghost" disabled>Ab ' + dk(ab) + '</button>';
    } else {
      o.punkte = ['Ein Kurs, ein Termin'].concat(t.frei <= 3 ? ['Noch ' + t.frei + (t.frei === 1 ? ' Platz' : ' Plätze') + ' frei'] : []);
      o.aktion = '<button type="button" class="btn btn-ghost" data-art="tageskarte">Einzelticket wählen</button>';
    }
    return karte(o);
  }
  function renderAngebot() {
    var k = S.kurs, t = S.termin;
    el('aKurs').textContent = k.titel;
    el('aTermin').textContent = dl(t.datum) + ', ' + t.start + '–' + t.ende + ' Uhr';
    el('aMeta').textContent = k.ort + ' · mit ' + k.anbieterin;
    var studio = /forged/i.test(k.ort || '');
    var datei = studio ? 'newforge-studio-1000.webp' : (k.bild || '');
    var fig = el('aBild');
    fig.hidden = !datei;
    if (datei) fig.innerHTML = '<img src="' + esc(datei) + '"' + (studio ? ' srcset="newforge-studio-640.webp 640w, newforge-studio-1000.webp 1000w" sizes="(min-width:900px) 860px, 100vw"' : '')
      + ' alt="' + esc(k.ort) + '" width="1000" height="625" loading="lazy">';
    el('aPill').innerHTML = pill(t);
    el('angebote').innerHTML = kartenAngebot('karte10') + kartenAngebot('karte5') + einzelAngebot();
    Array.prototype.forEach.call(el('angebote').querySelectorAll('[data-art]'), function (b) {
      b.onclick = function () { S.art = b.getAttribute('data-art'); S.angebot = ''; goStep(3); };
    });
    Array.prototype.forEach.call(el('angebote').querySelectorAll('[data-start]'), function (b) {
      b.onclick = function () { waehle(S.kurs.id, b.getAttribute('data-start')); renderAngebot(); scrollOben(); };
    });
    var wl = el('wlAuf');
    if (wl) wl.onclick = zeigWarteliste;
    groesse();
  }

  /* ---------- Warteliste ---------- */
  function zeigWarteliste() {
    var k = S.kurs, t = S.termin;
    el('wlText').innerHTML = '<b style="color:var(--bone)">' + esc(dl(t.datum)) + ', ' + esc(t.start) + '–' + esc(t.ende) + ' Uhr</b> ist ausgebucht. '
      + esc(S.data.texte.warteliste_info).replace('festes Zeitfenster', S.data.warteliste_stunden + ' Stunden Zeit');
    el('wlOkText').textContent = 'Ich bin einverstanden, dass meine Angaben für die Warteliste dieses Termins gespeichert und nach dem Termin gelöscht werden.';
    el('wlDone').hidden = true;
    el('wlBox').hidden = false;
    if (!el('wlName').value) el('wlName').value = el('name').value;
    if (!el('wlMail').value) el('wlMail').value = el('email').value;
    el('wlBox').scrollIntoView({ block: 'center', behavior: 'smooth' });
    groesse();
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

  /* ---------- Schritt 3: Daten ---------- */
  function termineDerWahl() {
    return S.art === 'tageskarte' ? [S.termin.datum] : [];
  }
  function produkt() { return S.kurs.produkte[S.art]; }
  function rabatt() { return S.gutschein ? S.gutschein.discount_cents : 0; }
  function renderDaten() {
    var k = S.kurs, ts = termineDerWahl(), p = produkt();
    var istKarte = S.art !== 'tageskarte';
    el('s3Sub').innerHTML = istKarte ? esc(p.label) + ' · ' + p.termine + ' Kurse frei wählbar'
      : esc(k.titel) + ' · ' + esc(dl(ts[0]));
    var dazu = istKarte && terminDazu();
    var wann = dl(S.termin.datum) + ', ' + S.termin.start + ' Uhr';
    el('mitBox').hidden = !istKarte;
    el('mitWahl').hidden = !dazu;
    el('mitOhne').hidden = dazu;
    if (dazu) {
      el('mitTermin').checked = S.mitTermin;
      el('mitLabel').innerHTML = '<b>' + esc(k.titel) + ' am ' + esc(wann) + ' gleich mitbuchen.</b> Dafür nutzt du 1 von ' + p.termine + ' Einheiten.';
    } else if (istKarte) {
      el('mitOhne').innerHTML = '<b>Dein Termin am ' + esc(dk(S.termin.datum)) + ' ist mit dem Kauf noch nicht gebucht.</b> Deine Kurse buchst du danach im Mitgliederbereich.';
    }
    var items = istKarte ? [
      '<b style="color:var(--bone)">' + esc(p.label) + '</b> · ' + eur(p.cents),
      dazu && S.mitTermin ? 'Erster Kurs: ' + esc(k.titel) + ', ' + esc(wann) + ' – wird gleich mitgebucht'
        : 'Noch kein Termin gebucht',
      p.termine + ' Kurse nach freier Wahl' + (dazu && S.mitTermin ? ', die weiteren buchst du' : ' – du buchst sie nach dem Kauf') + ' im Mitgliederbereich',
      'Gilt für alle Kurse von ' + esc(k.anbieterin),
      'Gültig ' + S.data.gueltig_monate + ' Monate',
      'Absage bis ' + (S.data.absage_stunden || 24) + ' Stunden vor Kursbeginn: Einheit wird gutgeschrieben, danach verfällt sie'
    ] : [
      '<b style="color:var(--bone)">' + esc(k.titel) + '</b>, ' + esc(k.wochentag_name) + 's ' + esc(k.start) + '–' + esc(k.ende) + ' Uhr',
      'Ort: ' + esc(k.ort) + (k.adresse ? ', ' + esc(k.adresse) : ''),
      'Anbieterin: ' + esc(k.anbieterin),
      esc(p.label) + ' · ' + eur(p.cents),
      'Termin: ' + ts.map(dl).join(', ')
    ];
    if (rabatt()) items.push('Gutschein ' + esc(S.gutschein.code) + ': −' + eur(rabatt()));
    el('orderList').innerHTML = items.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    el('regeln').innerHTML = '<details><summary>So läuft es: Absagen, Gültigkeit, Ersatz</summary><ul>' + ((istKarte ? S.data.texte.regeln_karte : S.data.texte.regeln_ticket) || S.data.texte.regeln).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></details>';
    if (el('gutschein').value) el('gsBox').open = true;
    var aus = istKarte ? false : p.widerruf_ausgeschlossen;
    el('widerrufText').textContent = aus ? S.data.texte.widerruf_aus_vorher : '';
    el('widerrufText').hidden = !aus;
    el('widerrufLabel').textContent = aus ? S.data.texte.widerruf_aus_check : S.data.texte.widerruf_an_check;
    var offen = Math.max(0, p.cents - rabatt());
    el('sumValue').textContent = eur(offen);
    el('payBtn').textContent = offen > 0 ? 'Zahlungspflichtig buchen' : 'Verbindlich buchen';
    el('secure').hidden = offen <= 0;
    if (S.angebot) {
      var n = el('notice');
      n.innerHTML = '<b>Dein Platz von der Warteliste ist für dich reserviert.</b> Buche ihn jetzt mit einem Einzelticket – das Angebot gilt bis zur Uhrzeit aus deiner Mail.';
      n.hidden = false;
    }
    groesse();
  }
  el('mitTermin').onchange = function () { S.mitTermin = el('mitTermin').checked; renderDaten(); };
  el('gsBtn').onclick = function () {
    var code = el('gutschein').value.trim();
    if (!code) { S.gutschein = null; el('gsMsg').textContent = ''; renderDaten(); return; }
    el('gsMsg').textContent = 'Moment …';
    api('/gutschein', { p: P, code: code, preis_cents: produkt().cents }).then(function (r) {
      if (!r.d.ok) { S.gutschein = null; el('gsMsg').textContent = r.d.error; renderDaten(); return; }
      S.gutschein = r.d;
      el('gsMsg').innerHTML = '<span style="color:var(--blitz)">' + eur(r.d.discount_cents) + ' werden angerechnet'
        + (r.d.rest_cents > r.d.discount_cents ? ' – Restguthaben danach ' + eur(r.d.rest_cents - r.d.discount_cents) : '') + '.</span>';
      renderDaten();
    }).catch(function () { el('gsMsg').textContent = 'Keine Verbindung.'; });
  };

  el('form').onsubmit = function (e) {
    e.preventDefault();
    clearError();
    if (!el('widerrufOk').checked) {
      var wb = el('widerrufBox'), wf = wb.querySelector('.tk-fehl');
      if (!wf) { wf = document.createElement('p'); wf.className = 'tk-fehl'; wf.setAttribute('role', 'alert'); wb.appendChild(wf); el('widerrufOk').addEventListener('change', function () { if (wf.parentNode) wf.parentNode.removeChild(wf); }); }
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
    else if (S.mitTermin && terminDazu()) body.erster_termin = { kurs: S.kurs.id, datum: S.termin.datum };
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
      else if (r.d.termin_weg) { var art = S.art; neuLaden(function () { S.art = art; S.mitTermin = false; if (S.termin) S.termin.frei = 0; renderDaten(); }); }
    }).catch(function () { btn.disabled = false; btn.textContent = alt; fail('Keine Verbindung. Bitte prüfe dein Internet und versuch es noch einmal.'); });
  };

  /* ---------- Laden ---------- */
  function planZeigen(tag) {
    window.FDKursplan.start(el('plan'), {
      daten: S.data, tag: tag,
      onBuchen: function (k, t) { if (waehle(k.id, t.datum)) goStep(2); },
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
      var k = Q.get('k'), d = Q.get('d');
      if (Q.get('abgebrochen') === '1' && draft && draft.k && draft.d) { k = draft.k; d = draft.d; }
      planZeigen(d || '');
      goStep(1);
      if (k && d && waehle(k, d)) {
        if (S.angebot) { S.art = 'tageskarte'; goStep(3); return; }
        if (Q.get('abgebrochen') === '1' && draft && draft.art) {
          S.art = draft.art;
          var n = el('notice');
          n.innerHTML = '<b>Zahlung abgebrochen.</b> Deine Auswahl ist noch da – die reservierten Plätze sind wieder freigegeben.';
          n.hidden = false;
          if (termineDerWahl().length) { goStep(3); return; }
          S.art = '';
        }
        goStep(2);
      }
    }).catch(function () { el('loading').hidden = true; S.data = { kurse: [], stoerung: true }; planZeigen(''); goStep(1); });
  }

  // Wer von der Zahlseite zurückkommt (auch per Zurück-Taste), gibt zuerst seine Reservierung frei
  fetch(API_BASE + '/api/kurse/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hold: HOLD }) })
    .catch(function () {}).then(start);
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
