/* Verwaltung – „Zahlen auf einen Blick“. Nutzt Anmeldung und API-Helfer aus admin.html (window.FD_ADMIN).
   Die Werte rechnet der Worker aus (ZAHLEN-HOOK), Umsatz kommt direkt von Stripe. */
(function () {
  var A = window.FD_ADMIN;
  if (!A) return;
  var MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  function esc(x) { return A.esc(x); }
  function mname(m) { return MON[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(2, 4); }
  function fd(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '.' + p[1] + '.' : ''; }
  function fail(e) { if (e && e.message !== 'abgemeldet') A.note(e.message || 'Das hat nicht geklappt.', true); }
  function kachel(wert, label, sub) {
    return '<div class="zl-k"><div class="zl-w">' + wert + '</div><div class="zl-l">' + label + '</div>' + (sub ? '<div class="zl-s">' + sub + '</div>' : '') + '</div>';
  }

  function render(box, z) {
    var m = z.monate, jetzt = m[m.length - 1], vor = m[m.length - 2];
    var max = Math.max.apply(null, m.map(function (x) { return x.umsatz_cents; }).concat([1]));
    var pAnz = 0, pK = 0; m.forEach(function (x) { pAnz += x.probe; pK += x.probe_karte; });
    var hinweis = [];
    if (z.stripe.fehlt) hinweis.push('Stripe ist nicht verbunden, darum fehlt der Umsatz.');
    if (z.stripe.fehler) hinweis.push('Stripe hat gerade nicht geantwortet. Umsatz ist unvollständig.');
    if (z.stripe.unvollstaendig) hinweis.push('Sehr viele Zahlungen: Der Umsatz zeigt nur die ersten 1.500.');
    var h = '<style>.zl-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:6px 0 18px}.zl-k{background:#1C1F26;border:1px solid #2E323B;border-radius:8px;padding:14px}.zl-w{font-size:24px;font-weight:800;color:#ECE9E2}.zl-l{font-size:13px;color:#9AA0AB;margin-top:4px}.zl-s{font-size:12px;color:#767C87;margin-top:2px}'
      + '.zl-bar{display:flex;align-items:flex-end;gap:8px;height:150px;margin:8px 0 4px}.zl-b{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.zl-bi{width:100%;background:#EFB92E;border-radius:4px 4px 0 0;min-height:2px}.zl-bw{font-size:11px;color:#ECE9E2;margin-bottom:4px;white-space:nowrap}.zl-bm{font-size:11px;color:#9AA0AB;margin-top:6px}'
      + '.zl-t{width:100%;border-collapse:collapse;font-size:14px}.zl-t th,.zl-t td{padding:8px 6px;border-bottom:1px solid #2E323B;text-align:right}.zl-t th:first-child,.zl-t td:first-child{text-align:left;white-space:nowrap}.zl-t th{color:#9AA0AB;font-weight:600}</style>'
      + '<div class="ad-resv-hint"' + (hinweis.length ? '' : ' hidden') + '>' + hinweis.map(esc).join('<br>') + '</div>'
      + '<div class="zl-g">'
      + kachel(A.eur(jetzt.umsatz_cents), 'Umsatz ' + mname(jetzt.monat), 'Vormonat ' + A.eur(vor.umsatz_cents))
      + kachel(jetzt.termine, 'PT-Termine ' + mname(jetzt.monat), 'Vormonat ' + vor.termine)
      + kachel(jetzt.neukunden, 'Neue Kunden ' + mname(jetzt.monat), 'Vormonat ' + vor.neukunden)
      + kachel(pAnz ? Math.round(pK / pAnz * 100) + '&nbsp;%' : '–', 'Probetraining → Karte', pK + ' von ' + pAnz + ' (6 Monate)')
      + kachel(z.rechnungen_offen.anzahl, 'Offene Rechnungen', A.eur(z.rechnungen_offen.cents) + (z.rechnungen_offen.ueberfaellig ? ' · ' + z.rechnungen_offen.ueberfaellig + ' überfällig' : ''))
      + kachel(z.abbrueche, 'Abgebrochene Buchungen', 'letzte 14 Tage')
      + '</div>'
      + '<h2>Umsatz pro Monat</h2><p class="ad-hint">Alle bezahlten Stripe-Zahlungen (Personal Training, Karten, Kurse, Gutscheine, Rechnungen) minus Erstattungen. Barzahlungen und Urban Sports Club fehlen.</p>'
      + '<div class="zl-bar">' + m.map(function (x) {
        return '<div class="zl-b"><div class="zl-bw">' + (x.umsatz_cents ? A.eur(x.umsatz_cents).replace(/,00/, '') : '') + '</div><div class="zl-bi" style="height:' + Math.round(x.umsatz_cents / max * 100) + '%"></div><div class="zl-bm">' + mname(x.monat) + '</div></div>';
      }).join('') + '</div>'
      + '<h2 style="margin-top:26px">Monat für Monat</h2><table class="zl-t"><thead><tr><th>Monat</th><th>Umsatz</th><th>PT-Termine</th><th>Neue Kunden</th><th>Probe → Karte</th></tr></thead><tbody>'
      + m.slice().reverse().map(function (x) {
        return '<tr><td>' + mname(x.monat) + '</td><td>' + A.eur(x.umsatz_cents) + '</td><td>' + x.termine + '</td><td>' + x.neukunden + '</td><td>' + (x.probe ? x.probe_karte + ' von ' + x.probe : '–') + '</td></tr>';
      }).join('') + '</tbody></table>'
      + '<h2 style="margin-top:26px">Kurse: Auslastung der letzten 8 Wochen</h2>'
      + (z.kurse.length ? '<table class="zl-t"><thead><tr><th>Kurs</th><th>Termine</th><th>Schnitt</th><th>Auslastung</th></tr></thead><tbody>' + z.kurse.map(function (k) {
        return '<tr><td>' + esc(k.titel) + '</td><td>' + k.termine + '</td><td>' + k.schnitt + ' von ' + k.kap + '</td><td>' + k.quote + '&nbsp;%</td></tr>';
      }).join('') + '</tbody></table><p class="ad-hint">Gezählt werden gebuchte Plätze und gemeldete Urban-Sports-Plätze.</p>' : '<div class="ad-empty">Keine aktiven Kurse.</div>')
      + '<h2 style="margin-top:26px">Karten, die in 30 Tagen ablaufen</h2>'
      + (z.karten_ablaufend.length ? '<div class="ad-list">' + z.karten_ablaufend.map(function (k) {
        return '<div class="ad-card-sm"><div><div class="ad-who">' + esc(k.name || k.email) + ' · ' + esc(k.label) + '</div><div class="ad-meta">' + k.frei + ' Einheit' + (k.frei === 1 ? '' : 'en') + ' frei · gültig bis ' + esc(fd(k.bis)) + ' · ' + esc(k.code) + '</div></div></div>';
      }).join('') + '</div>' : '<div class="ad-empty">Keine.</div>')
      + '<p class="ad-hint" style="margin-top:12px">Karten mit nur noch 1 freien Einheit: <b>' + z.karten_fast_leer + '</b></p>'
      + '<h2 style="margin-top:26px">Wochenmail</h2><div class="ad-card"><div class="ad-field"><label><input type="checkbox" id="zlWm" style="width:auto;margin-right:8px"' + (z.wochenmail ? ' checked' : '') + '>Jeden Montag früh diese Zahlen per Mail an mich</label></div>'
      + '<div class="ad-actions"><button type="button" class="ad-mini" id="zlWmTest">Beispiel jetzt senden</button><button type="button" class="ad-mini" id="zlNeu">Neu berechnen</button></div>'
      + '<div class="ad-meta" style="margin-top:8px">Stand ' + esc(new Date(z.at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })) + '</div></div>';
    box.innerHTML = h;
    box.querySelector('#zlWm').onchange = function () {
      A.api('zahlen/settings', { body: { wochenmail: this.checked } }).then(function () { A.note('Gespeichert.'); }).catch(fail);
    };
    box.querySelector('#zlWmTest').onclick = function () { A.api('zahlen/wochenmail-test', { body: {} }).then(function (r) { A.note('Gesendet an ' + r.an + '.'); }).catch(fail); };
    box.querySelector('#zlNeu').onclick = function () { laden(box, true); };
  }

  function laden(box, neu) {
    box.innerHTML = '<div class="ad-empty">Rechne …</div>';
    return A.api('zahlen/uebersicht' + (neu ? '?neu=1' : '')).then(function (z) { render(box, z); }).catch(fail);
  }
  window.FDZahlen = { open: function (box) { laden(box, false); } };
})();
