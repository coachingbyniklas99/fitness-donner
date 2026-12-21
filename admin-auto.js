/* Verwaltung – „Folge-Mails“ (Probetraining, Bewertung, Karte fast leer) und „Abgebrochene Buchungen“.
   Nutzt Anmeldung und API-Helfer aus admin.html (window.FD_ADMIN). Regeln und Versand liegen im Worker (AUTO-HOOK). */
(function () {
  var A = window.FD_ADMIN;
  if (!A) return;
  var S = { data: null, lauf: null, abbr: null };
  var ARTEN = [
    { id: 'probe', titel: 'Nach dem Probetraining', text: 'Erinnert daran, dass das Probetraining beim Kauf einer Karte angerechnet wird. Geht nur raus, wenn noch keine Karte gekauft und kein weiterer Termin gebucht ist.' },
    { id: 'bewertung', titel: 'Bitte um Google-Bewertung', text: 'Einmal pro Kunde, am Tag nach dem eingestellten Termin. Der Knopf führt direkt zu „Bewertung schreiben“ bei Google.' },
    { id: 'karte', titel: 'Karte fast leer', text: 'Sobald auf einer Personal-Training-Karte nur noch 1 Einheit frei ist: einmalig ein Hinweis mit Link zur gleichen Karte.' },
  ];
  var MODUS = { aus: 'Aus', trocken: 'Trockenlauf (nur auflisten)', live: 'Live (echter Versand)' };

  function esc(x) { return A.esc(x); }
  function fd(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : ''; }
  function ts(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function fail(e) { if (e && e.message !== 'abgemeldet') A.note(e.message || 'Das hat nicht geklappt.', true); }
  function field(id, label, input, hint) {
    return '<div class="ad-field"><label for="' + id + '">' + label + '</label>' + input + (hint ? '<div class="ad-sub">' + hint + '</div>' : '') + '</div>';
  }
  function sel(id, wert) {
    return '<select id="' + id + '">' + Object.keys(MODUS).map(function (k) { return '<option value="' + k + '"' + (k === wert ? ' selected' : '') + '>' + MODUS[k] + '</option>'; }).join('') + '</select>';
  }

  /* ---------------- Folge-Mails ---------------- */
  function laden(box) {
    return A.api('auto/state').then(function (d) { S.data = d; render(box); }).catch(fail);
  }

  function render(box) {
    var d = S.data, s = d.settings, warn = [];
    if (!d.hinweisAb) warn.push('„Werbehinweis live seit“ ist bei der Erinnerungs-Mail nicht eingetragen. Dann bekommen nur Kunden mit eingetragener Einwilligung eine Folge-Mail.');
    if (!d.secret) warn.push('Kein Schlüssel für Abmeldelinks (WV_SECRET oder ADMIN_PASSWORT) – es wird nichts gesendet.');
    var h = '<p class="ad-hint">Drei automatische Mails, die nach einem Termin für die nächste Buchung sorgen. Jede ist einzeln schaltbar. Sie gehen im Morgenlauf (ca. 8 Uhr) raus, höchstens ' + s.maxProTag + ' pro Tag. '
      + 'Es gelten dieselben Regeln wie bei der Erinnerungs-Mail: nur an Kunden, die ab dem ' + (d.hinweisAb ? '<b>' + esc(fd(d.hinweisAb)) + '</b>' : '(nicht eingetragen)') + ' online gebucht haben oder eine Einwilligung haben, nie nach einer Abmeldung. '
      + '<button type="button" class="ad-linkbtn" data-go="erinnerung">Einwilligungen und Abmeldungen</button></p>'
      + '<div class="ad-resv-hint"' + (warn.length ? '' : ' hidden') + '>' + warn.map(esc).join('<br>') + '</div>'
      + '<div class="ad-card"><div class="ad-tagline">Letzter Lauf</div>'
      + (d.last ? '<div class="ad-meta">' + esc(ts(d.last.at)) + ' · ' + (d.last.senden ? 'Versand' : 'Trockenlauf') + ' · ' + (d.last.kandidaten || []).length + ' würden eine Mail bekommen · ' + (d.last.gesendet || []).length + ' gesendet'
        + ((d.last.fehler || []).length ? ' · <span class="ak-warn">' + d.last.fehler.length + ' Hinweise</span>' : '') + '</div>' : '<div class="ad-meta">Noch kein Lauf.</div>')
      + '<div class="ad-actions"><button type="button" class="ad-mini" id="auDry">Trockenlauf jetzt</button></div></div>'
      + '<div id="auLauf"></div>'
      + '<form id="auForm">';
    ARTEN.forEach(function (a) {
      var x = s[a.id];
      h += '<h2 style="margin-top:30px">' + esc(a.titel) + '</h2><p class="ad-hint">' + esc(a.text) + '</p><div class="ad-card">'
        + field('au_' + a.id, 'Modus', sel('au_' + a.id, x.modus));
      if (a.id === 'probe') {
        h += field('auPT', 'Erste Mail nach', '<div class="ad-eur"><input type="number" id="auPT" min="1" max="14" value="' + x.tage + '"><span>Tagen</span></div>')
          + '<div class="ad-field"><label><input type="checkbox" id="auPZ" style="width:auto;margin-right:8px"' + (x.zweite ? ' checked' : '') + '>Zweite, kurze Erinnerung</label></div>'
          + field('auPZT', 'Zweite Mail nach', '<div class="ad-eur"><input type="number" id="auPZT" min="5" max="60" value="' + x.zweiteTage + '"><span>Tagen</span></div>');
      }
      if (a.id === 'bewertung') {
        h += field('auBN', 'Nach dem wievielten Termin', '<div class="ad-eur"><input type="number" id="auBN" min="1" max="10" value="' + x.abTermin + '"><span>. Termin</span></div>', 'Link: <a href="' + esc(d.googleLink) + '" target="_blank" rel="noopener">testen</a>');
      }
      h += '<div class="ad-actions"><button type="button" class="ad-mini" data-vorschau="' + a.id + '">Vorschau</button>'
        + (a.id === 'probe' ? '<button type="button" class="ad-mini" data-vorschau="probe" data-stufe="2">Vorschau 2. Mail</button>' : '')
        + '<button type="button" class="ad-mini" data-test="' + a.id + '">Testmail an mich</button></div></div>';
    });
    h += field('auMax', 'Höchstens so viele Folge-Mails pro Tag', '<div class="ad-eur"><input type="number" id="auMax" min="1" max="100" value="' + s.maxProTag + '"><span>Mails</span></div>')
      + '<button type="submit" class="btn btn-blitz">Speichern</button></form>'
      + '<div id="auVorschau" style="margin-top:24px"></div>';
    box.innerHTML = h;
    if (S.lauf) zeigeLauf(box, S.lauf);
    bind(box);
  }

  function zeigeLauf(box, r) {
    var ziel = box.querySelector('#auLauf'); if (!ziel) return;
    if (r.fehler && !r.kandidaten) { ziel.innerHTML = '<div class="ad-resv-hint">' + esc(String(r.fehler)) + '</div>'; return; }
    var name = { probe: 'Probetraining', bewertung: 'Bewertung', karte: 'Karte fast leer' };
    var k = r.kandidaten || [], u = r.uebersprungen || [];
    ziel.innerHTML = '<h2 style="margin-top:24px">Würden heute eine Mail bekommen (' + k.length + ')</h2><div class="ad-list">'
      + (k.length ? k.map(function (c) { return '<div class="ad-card-sm"><div><div class="ad-who">' + esc(c.name || c.email) + ' · ' + esc(name[c.art]) + '</div><div class="ad-meta">' + esc(c.email) + ' · ' + esc(c.info) + ' · ' + esc(c.grundVersand) + '</div></div></div>'; }).join('') : '<div class="ad-empty">Heute niemand.</div>')
      + '</div>' + (u.length ? '<h2 style="margin-top:20px">Übersprungen (' + u.length + ')</h2><div class="ad-list">' + u.map(function (c) {
        return '<div class="ad-card-sm"><div><div class="ad-who">' + esc(c.name || c.email) + ' · ' + esc(name[c.art]) + '</div><div class="ad-meta">' + esc(c.info) + ' · ' + esc(c.grund) + '</div></div></div>';
      }).join('') + '</div>' : '');
  }

  function bind(box) {
    function v(id) { return box.querySelector('#' + id); }
    box.querySelector('#auForm').onsubmit = function (e) {
      e.preventDefault();
      var neu = { probe: v('au_probe').value, bewertung: v('au_bewertung').value, karte: v('au_karte').value };
      var wirdLive = Object.keys(neu).filter(function (k) { return neu[k] === 'live' && S.data.settings[k].modus !== 'live'; });
      if (wirdLive.length && !window.confirm('Live schalten? Ab dem nächsten Morgenlauf gehen echte Mails an Kunden raus. Hast du Vorschau, Testmail und Trockenlauf geprüft?')) return;
      A.api('auto/settings', { body: { settings: {
        probe: { modus: neu.probe, tage: Number(v('auPT').value), zweite: v('auPZ').checked, zweiteTage: Number(v('auPZT').value) },
        bewertung: { modus: neu.bewertung, abTermin: Number(v('auBN').value) },
        karte: { modus: neu.karte },
        maxProTag: Number(v('auMax').value),
      } } }).then(function () { A.note('Gespeichert.'); return laden(box); }).catch(fail);
    };
    v('auDry').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Läuft …';
      A.api('auto/trockenlauf', { body: {} }).then(function (r) { S.lauf = r; return laden(box); }).catch(fail).then(function () { b.disabled = false; });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-vorschau]'), function (b) {
      b.onclick = function () {
        A.api('auto/vorschau?art=' + b.getAttribute('data-vorschau') + '&stufe=' + (b.getAttribute('data-stufe') || '1')).then(function (r) {
          var z = v('auVorschau');
          z.innerHTML = '<h2>Vorschau</h2><div class="ad-meta" style="margin-bottom:8px">Betreff: <b>' + esc(r.subject) + '</b></div><iframe title="Vorschau der Mail" style="width:100%;height:720px;border:1px solid #2E323B;border-radius:6px;background:#fff" sandbox=""></iframe>';
          z.querySelector('iframe').srcdoc = r.html;
          z.scrollIntoView({ behavior: 'smooth' });
        }).catch(fail);
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-test]'), function (b) {
      b.onclick = function () {
        A.api('auto/testmail', { body: { art: b.getAttribute('data-test') } }).then(function (r) { A.note('Testmail an ' + r.an + ' gesendet.'); }).catch(fail);
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-go]'), function (b) { b.onclick = function () { A.go(b.getAttribute('data-go'), 'folgemails'); }; });
  }

  /* ---------------- Abgebrochene Buchungen ---------------- */
  function waLink(tel, name) {
    var n = String(tel || '').replace(/[^\d+]/g, '');
    if (n.indexOf('00') === 0) n = '+' + n.slice(2);
    if (n.charAt(0) === '0') n = '+49' + n.slice(1);
    n = n.replace(/^\+/, '');
    if (n.length < 8) return '';
    var t = 'Hallo ' + (String(name || '').split(' ')[0] || '') + ', hier ist Niklas von Fitness Donner. Ich habe gesehen, dass deine Buchung bei der Zahlung nicht ganz durchgegangen ist. Kann ich dir helfen?';
    return 'https://wa.me/' + n + '?text=' + encodeURIComponent(t);
  }
  function abbrLaden(box) {
    return A.api('auto/abbrueche').then(function (d) { S.abbr = d; abbrRender(box); }).catch(fail);
  }
  function abbrRender(box) {
    var l = (S.abbr && S.abbr.liste) || [];
    var offen = l.filter(function (a) { return !a.erledigt; }), fertig = l.filter(function (a) { return a.erledigt; });
    function karte(a) {
      var wa = waLink(a.phone, a.name);
      return '<div class="ad-card"><div class="ad-who">' + esc(a.name) + ' · ' + esc(a.art) + (a.cents ? ' · ' + A.eur(a.cents) : '') + '</div>'
        + '<div class="ad-meta">Angefangen ' + esc(ts(a.at)) + (a.termin ? ' · Termin ' + esc(a.termin) : '') + '</div>'
        + '<div class="ad-meta">' + esc(a.email) + (a.phone ? ' · ' + esc(a.phone) : '') + '</div>'
        + '<div class="ad-actions">' + (wa ? '<a class="ad-mini" target="_blank" rel="noopener" href="' + esc(wa) + '">WhatsApp</a>' : '')
        + (a.phone ? '<a class="ad-mini" href="tel:' + esc(String(a.phone).replace(/\s/g, '')) + '">Anrufen</a>' : '')
        + (a.erledigt ? '<span class="ad-meta">erledigt ' + esc(ts(a.erledigt)) + '</span>' : '<button type="button" class="ad-mini" data-erl="' + esc(a.id) + '">Erledigt</button>') + '</div></div>';
    }
    box.innerHTML = '<p class="ad-hint">Hier stehen Personal-Training-Buchungen und Kartenkäufe, bei denen jemand die Zahlung angefangen, aber nicht abgeschlossen hat (älter als 45 Minuten, letzte 14 Tage). Wer danach doch gebucht hat, fällt automatisch raus. Es geht keine automatische Mail raus: Ein kurzer persönlicher Kontakt wirkt besser und braucht keine Werbe-Einwilligung, solange du nur bei der Buchung hilfst.</p>'
      + '<div class="ad-list">' + (offen.length ? offen.map(karte).join('') : '<div class="ad-empty">Gerade keine abgebrochenen Buchungen.</div>') + '</div>'
      + (fertig.length ? '<h2 style="margin-top:24px">Erledigt</h2><div class="ad-list">' + fertig.map(karte).join('') + '</div>' : '');
    Array.prototype.forEach.call(box.querySelectorAll('[data-erl]'), function (b) {
      b.onclick = function () { A.api('auto/abbruch-erledigt', { body: { id: b.getAttribute('data-erl') } }).then(function () { return abbrLaden(box); }).catch(fail); };
    });
  }

  window.FDAuto = {
    open: function (box) { if (!S.data) { box.innerHTML = '<div class="ad-empty">Lädt …</div>'; laden(box); } else render(box); },
    abbrueche: function (box) { box.innerHTML = '<div class="ad-empty">Lädt …</div>'; abbrLaden(box); },
  };
})();
