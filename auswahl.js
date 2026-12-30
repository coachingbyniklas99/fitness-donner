/* „Womit fangen wir an?“: Personal Training, Kurse, Ernährung einzeln oder zusammen wählen.
   Mit Personal Training geht alles in einer Buchung (termin-buchen.html, eine Zahlung über Stripe).
   termin-buchen.html fängt das Ereignis "auswahl" ab und bleibt auf der Seite. */
(function () {
  var NAME = { pt: 'Personal Training', analyse: 'Körperanalyse', kurse: 'Kursen', ernaehrung: 'Ernährung' };
  var VOR = { pt: 'Personal Training ist schon gewählt.', analyse: 'Die Körperanalyse ist schon gewählt.', kurse: 'Kurse sind schon gewählt.', ernaehrung: 'Ernährung ist schon gewählt.' };
  // ?wahl=kurse: von einer Bereichsseite gekommen, deren Bereich ist angehakt
  var vor = (new URLSearchParams(location.search).get('wahl') || '').split(',').filter(function (x) { return NAME[x]; });
  function wieder() { var n = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; return !!n && (n.type === 'reload' || n.type === 'back_forward'); }
  Array.prototype.forEach.call(document.querySelectorAll('.aw'), function (box) {
    var go = box.querySelector('.aw-go');
    var felder = Array.prototype.slice.call(box.querySelectorAll('.aw-k input'));
    function wahl() { return felder.filter(function (f) { return f.checked; }).map(function (f) { return f.value; }); }
    function zeichnen() {
      var w = wahl();
      go.disabled = !w.length;
      go.textContent = w.length ? w[0] === 'ernaehrung' && vor[0] === 'ernaehrung' ? 'Kostenloses Erstgespräch buchen'
        : 'Weiter mit ' + (w.length === felder.length ? 'allen vieren' : w.length === 3 ? 'drei Bereichen' : w.map(function (x) { return NAME[x]; }).join(' + ')) : 'Wähl deine Bereiche';
    }
    if (vor.length) {
      if (!wieder()) felder.forEach(function (f) { f.checked = vor.indexOf(f.value) >= 0; });
      box.querySelector('h2').textContent = 'Noch etwas dazu?';
      box.querySelector('.aw-hin').textContent = (vor.length === 1 ? VOR[vor[0]] : 'Deine Bereiche sind schon gewählt.') + ' Nimm dazu, was du magst, oder geh direkt weiter.';
    }
    felder.forEach(function (f) { f.addEventListener('change', zeichnen); });
    go.addEventListener('click', function () {
      var w = wahl();
      if (!w.length) return;
      var e = new CustomEvent('auswahl', { bubbles: true, cancelable: true, detail: w });
      if (!box.dispatchEvent(e)) return;
      location.href = window.fdAuswahlZiel(w);
    });
    window.addEventListener('pageshow', zeichnen);   // Zurück-Taste: Haken stehen noch, Text nachziehen
    zeichnen();
  });
})();
window.fdAuswahlZiel = function (w) {
  var hat = function (x) { return w.indexOf(x) >= 0; }, q = new URLSearchParams(location.search);
  var dazu = w.filter(function (x) { return x !== 'pt' && x !== 'analyse'; });
  if (hat('pt') || hat('analyse')) {
    return 'termin-buchen.html?bereich=pt' + (!hat('pt') ? '&art=analyse' : hat('analyse') ? '&analyse=1' : '') + (dazu.length ? '&dazu=' + dazu.join(',') : '');
  }
  if (hat('kurse')) {   // Kursweg, ein auf der Kursseite gewählter Termin geht mit
    var p = [];
    if (q.get('k') && q.get('d')) p.push('k=' + encodeURIComponent(q.get('k')), 'd=' + encodeURIComponent(q.get('d')));
    if (hat('ernaehrung')) p.push('dazu=ernaehrung');
    return 'kurs-buchen.html' + (p.length ? '?' + p.join('&') : '');
  }
  return q.get('wahl') === 'ernaehrung' ? 'https://niklas-fci48037.foodiary.app/termin/erstgespraech' : 'ernaehrung.html';
};
