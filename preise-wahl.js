/* preise.html: alle Preise offen, Pakete auswählen und zusammen buchen (30.12.2026).
   Preise kommen aus dem Buchungssystem (/api/slots, /api/kurse), im HTML stehen dieselben Werte als Rückfall.
   Mit Personal Training geht alles in einer Buchung (termin-buchen.html). PLUS und PRO starten mit dem kostenlosen
   Erstgespräch, Vertrag und Zahlung laufen dort über Foodiary, deshalb zählen sie hier mit 0 €. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var NB = '\u00a0';
  var ERST = 'https://niklas-fci48037.foodiary.app/termin/erstgespraech';
  var P = {
    probe: { t: 'Probetraining', c: 3900 }, training: { t: 'Einzelstunde', c: 11900 },
    karte4: { t: '4er-Karte', c: 43600 }, karte8: { t: '8er-Karte', c: 79200 }, analyse: { t: 'Körperanalyse', c: 3900 },
    karte5: { t: '5er-Karte Kurse', c: 8000 }, karte10: { t: '10er-Karte Kurse', c: 14000 },
    ern: { t: 'Erstgespräch Ernährung', c: 0 }, plus: { t: 'Erstgespräch zu Coaching PLUS', c: 0 }, pro: { t: 'Erstgespräch zu Coaching PRO', c: 0 }
  };
  var wahl = { pt: '', analyse: false, kurse: '', ern: '' };
  function eur(c) { var v = (c / 100).toFixed(2).replace('.', ','); return (v.slice(-3) === ',00' ? v.slice(0, -3) : v) + NB + '€'; }
  function istKarte() { return wahl.pt === 'karte4' || wahl.pt === 'karte8'; }
  function text(sel, t) { Array.prototype.forEach.call(document.querySelectorAll(sel), function (e) { e.textContent = t; }); }

  var felder = Array.prototype.slice.call(document.querySelectorAll('.pr-k input'));
  function zeichnen() {
    if (istKarte()) wahl.analyse = false;
    felder.forEach(function (f) { f.checked = f.name === 'analyse' ? wahl.analyse : wahl[f.name] === f.value; });
    $('koerperanalyse').hidden = istKarte() || P.analyse.c <= 0;   // steckt in den Karten schon drin
    text('[data-ka]', (wahl.pt ? '+' : '') + eur(P.analyse.c));
    text('[data-ka-t]', wahl.pt === 'probe' ? 'Direkt vor oder nach deinem Probetraining, im Forged Studio.' : wahl.pt === 'training' ? 'Direkt vor oder nach deiner Einzelstunde, im Forged Studio.'
      : 'Einzeln oder zusammen mit dem Probetraining, im Forged Studio.');
    var rein = [];
    if (wahl.pt) rein.push(P[wahl.pt]);
    if (wahl.analyse) rein.push(P.analyse);
    if (wahl.kurse) rein.push(P[wahl.kurse]);
    if (wahl.ern) rein.push(P[wahl.ern]);
    var summe = rein.reduce(function (a, x) { return a + x.c; }, 0);
    $('prKorb').hidden = !rein.length;
    $('prZahl').textContent = 'Deine Auswahl' + (rein.length > 1 ? ' (' + rein.length + ')' : '');
    $('prWas').textContent = rein.map(function (x) { return x.t; }).join(' + ');
    $('prSumme').textContent = summe ? eur(summe) : 'kostenlos';
    var pt = wahl.pt || wahl.analyse;
    $('prGo').textContent = pt ? (istKarte() ? 'Weiter zur Buchung' : 'Weiter zum Termin') : wahl.kurse ? 'Weiter zu den Kursen' : 'Kostenloses Erstgespräch buchen';
    document.body.classList.toggle('pr-an', !!rein.length);   // chat.js: „Frag Donny“ rückt über die Leiste
  }
  function ziel() {
    var dazu = [wahl.kurse ? 'kurse' : '', wahl.ern ? 'ernaehrung' : ''].filter(Boolean);
    if (wahl.pt || wahl.analyse) {
      return 'termin-buchen.html?von=preise&bereich=pt&art=' + (wahl.pt || 'analyse') + (wahl.pt && wahl.analyse ? '&analyse=1' : '')
        + (dazu.length ? '&dazu=' + dazu.join(',') : '') + (wahl.kurse ? '&kurskarte=' + wahl.kurse : '');
    }
    if (wahl.kurse) return wahl.ern ? 'kurs-buchen.html?dazu=ernaehrung' : 'kurs-buchen.html';
    return ERST;
  }
  // Je Bereich ein Paket, noch einmal tippen nimmt es wieder heraus
  felder.forEach(function (f) {
    f.addEventListener('click', function () {
      if (f.name === 'analyse') wahl.analyse = f.checked;
      else wahl[f.name] = wahl[f.name] === f.value ? '' : f.value;
      if (f.name === 'ern') kasseFuer(wahl.ern === 'pro' ? 'epro' : wahl.ern === 'plus' ? 'eplus' : wahl.ern === 'ern' ? '' : 'ekurs');
      zeichnen();
    });
  });
  // Kassenfeld immer passend zum Programm, die Kasse selbst gilt für alle drei
  function kasseFuer(id) {
    if (!id) return;
    Array.prototype.forEach.call(document.querySelectorAll('.pr-kasse .kz'), function (k) { k.hidden = k.dataset.kasse !== id; });
  }
  $('prGo').addEventListener('click', function () { location.href = ziel(); });

  // Am Handy: ein Bereich nach dem anderen, je Gruppe ein Paket sichtbar (am Rechner steht alles offen)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.pr-tabs button'));
  function tab(id) {
    tabs.forEach(function (b) {
      var an = b.dataset.tab === id;
      b.setAttribute('aria-pressed', an);
      $(b.dataset.tab).classList.toggle('is-an', an);
    });
  }
  tabs.forEach(function (b) {
    b.addEventListener('click', function () { tab(b.dataset.tab); if ($('preise').getBoundingClientRect().top < 0) $('preise').scrollIntoView(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-gruppe]'), function (g) {
    var kn = Array.prototype.slice.call(g.querySelectorAll('.pr-seg button')), ka = Array.prototype.slice.call(g.querySelectorAll('.pr-k'));
    g.zeige = function (n) {
      if (g.closest('#ernaehrung')) kasseFuer(['ekurs', 'eplus', 'epro'][n]);
      kn.forEach(function (b, x) { b.setAttribute('aria-pressed', x === n); });
      ka.forEach(function (t, x) { t.classList.toggle('is-an', x === n); });
    };
    kn.forEach(function (b, n) {
      b.addEventListener('click', function () {
        g.zeige(n);
        // Ist aus der Gruppe schon etwas gewählt, wechselt die Auswahl mit
        var neu = ka[n].querySelector('input');
        if (neu && ka.some(function (t) { var f = t.querySelector('input'); return f && f.value === wahl[f.name]; })) { wahl[neu.name] = neu.value; zeichnen(); }
      });
    });
  });
  function zeigePaket(wert) {
    felder.forEach(function (f) {
      var g = f.value === wert && f.closest('[data-gruppe]');
      if (g) g.zeige(Array.prototype.indexOf.call(g.querySelectorAll('.pr-k'), f.closest('.pr-k')));
    });
  }

  // Einstieg über Anker, auch über die alten
  var MAP = { '#k-probe': 'probe', '#k-einzel': 'training', '#k-4er': 'karte4', '#k-8er': 'karte8' };
  function anker(erst) {
    var h = location.hash, id = MAP[h] || h === '#koerperanalyse' ? 'personal-training' : h.slice(1);
    if (!tabs.some(function (b) { return b.dataset.tab === id; })) { if (erst) tab('personal-training'); return; }
    tab(id);
    if (MAP[h]) { wahl.pt = MAP[h]; zeigePaket(MAP[h]); zeichnen(); }
    setTimeout(function () { (h === '#koerperanalyse' ? $('koerperanalyse') : $(id)).scrollIntoView(); }, 60);
  }
  $('preise').classList.add('is-tabs');
  anker(true);
  window.addEventListener('hashchange', function () { anker(); });
  window.addEventListener('pageshow', zeichnen);
  zeichnen();

  // Preise aus dem Buchungssystem
  var API = window.FD_API_BASE || 'https://fitnessdonner-gutscheine.coaching-by-niklas99.workers.dev';
  function setze(k, c) { P[k].c = c; text('[data-p="' + k + '"]', eur(c)); }
  fetch(API + '/api/slots').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.prices) return;
    if (d.prices.probe) setze('probe', d.prices.probe);
    if (d.prices.training) setze('training', d.prices.training);
    if (d.prices.analyse > 0) setze('analyse', d.prices.analyse);
    else if (d.prices.analyse === 0) { P.analyse.c = 0; wahl.analyse = false; }
    ['karte4', 'karte8'].forEach(function (k) {
      var c = (d.cards || {})[k]; if (!c) return;
      P[k].c = c.total_cents;
      text('[data-p="' + k + '"]', eur(c.unit_cents));
      text('[data-ges="' + k + '"]', eur(c.total_cents));
      var spar = c.sessions * d.prices.training - c.total_cents;
      text('[data-spar="' + k + '"]', spar > 0 ? ', du sparst ' + eur(spar) : '');
    });
    zeichnen();
  }).catch(function () {});
  fetch(API + '/api/kurse?p=niklas').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    var p = d && d.kurse && d.kurse.length && d.kurse[0].produkte; if (!p) return;
    if (p.tageskarte && p.tageskarte.aktiv) text('[data-p="ticket"]', eur(p.tageskarte.cents));
    ['karte5', 'karte10'].forEach(function (k) {
      if (!p[k] || !p[k].aktiv) return;
      setze(k, p[k].cents);
      text('[data-je="' + k + '"]', eur(Math.round(p[k].cents / p[k].termine)));
    });
    zeichnen();
  }).catch(function () {});
})();
