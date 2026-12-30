/* „Womit fangen wir an?“: Personal Training, Kurse, Ernährung einzeln oder zusammen wählen.
   Mit Personal Training geht alles in einer Buchung (termin-buchen.html, eine Zahlung über Stripe).
   termin-buchen.html fängt das Ereignis "auswahl" ab und bleibt auf der Seite. */
(function () {
  var NAME = { pt: 'Personal Training', kurse: 'Kurse', ernaehrung: 'Ernährung' };
  Array.prototype.forEach.call(document.querySelectorAll('.aw'), function (box) {
    var go = box.querySelector('.aw-go');
    var felder = Array.prototype.slice.call(box.querySelectorAll('.aw-k input'));
    function wahl() { return felder.filter(function (f) { return f.checked; }).map(function (f) { return f.value; }); }
    function zeichnen() {
      var w = wahl();
      go.disabled = !w.length;
      go.textContent = w.length ? 'Weiter mit ' + (w.length === 3 ? 'allen dreien' : w.map(function (x) { return NAME[x]; }).join(' + ')) : 'Wähl deine Bereiche';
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
  var dazu = w.filter(function (x) { return x !== 'pt'; });
  if (w.indexOf('pt') >= 0) return 'termin-buchen.html?bereich=pt' + (dazu.length ? '&dazu=' + dazu.join(',') : '');
  if (w.length === 2) return 'kurse.html?dazu=ernaehrung#kursplan';
  return w[0] === 'kurse' ? 'kurse.html#kursplan' : 'ernaehrung.html';
};
