/* Menü: Tastatur, Screenreader, Touch.
   Ergänzt das bestehende Menü, ohne die Seiten einzeln anzufassen. */
(function () {
  var nav = document.querySelector('nav');
  var btn = document.querySelector('.menu-btn');
  var links = document.getElementById('navLinks');
  if (!nav || !links) return;
  var mobile = window.matchMedia('(max-width:900px)');

  /* Hamburger-Knopf: Zustand und Beschriftung mit dem Menü synchron halten */
  function syncBtn() {
    if (!btn) return;
    var open = links.classList.contains('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  }
  if (btn) {
    btn.setAttribute('aria-controls', 'navLinks');
    syncBtn();
    new MutationObserver(syncBtn).observe(links, { attributes: true, attributeFilter: ['class'] });
  }

  /* Aufklapp-Punkte (Personal Training, Schwerpunkte, B2B) */
  var subs = [].slice.call(links.querySelectorAll('.has-sub'));
  function isOpen(w) {
    if (mobile.matches) return true; /* am Handy steht die Liste immer offen */
    return w.classList.contains('sub-open') || w.matches(':hover') || w.matches(':focus-within');
  }
  function sync(w) {
    var t = w.querySelector('.sub-toggle');
    if (!t) return;
    var open = isOpen(w) && !w.classList.contains('sub-esc');
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function syncAll() {
    subs.forEach(function (w) {
      var t = w.querySelector('.sub-toggle');
      if (!t) return;
      t.setAttribute('role', 'button');
      t.setAttribute('aria-haspopup', 'true');
      /* Am Handy sind die Überschriften nur Beschriftungen, keine Bedienelemente */
      if (mobile.matches) { t.setAttribute('tabindex', '-1'); t.setAttribute('aria-hidden', 'true'); }
      else { t.removeAttribute('tabindex'); t.removeAttribute('aria-hidden'); }
      sync(w);
    });
  }
  syncAll();
  if (mobile.addEventListener) mobile.addEventListener('change', syncAll);

  subs.forEach(function (w) {
    var t = w.querySelector('.sub-toggle');
    if (!t) return;
    ['mouseenter', 'mouseleave', 'focusin', 'focusout'].forEach(function (ev) {
      w.addEventListener(ev, function () {
        if (ev === 'mouseenter' || ev === 'focusin') w.classList.remove('sub-esc');
        setTimeout(function () { sync(w); }, 0);
      });
    });
    /* Leertaste öffnet wie Enter; Klick/Tippen schaltet um (wichtig für Tablets ohne Hover) */
    t.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); t.click(); }
    });
    t.addEventListener('click', function () { w.classList.remove('sub-esc'); setTimeout(function () { sync(w); }, 0); });
  });

  /* Escape schließt Untermenü bzw. Handy-Menü; Klick daneben schließt das Untermenü */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    var changed = false;
    subs.forEach(function (w) {
      if (w.classList.contains('sub-open') || w.matches(':focus-within') || w.matches(':hover')) {
        var t = w.querySelector('.sub-toggle');
        var inside = w.contains(document.activeElement) && document.activeElement !== t;
        w.classList.remove('sub-open');
        w.classList.add('sub-esc');
        if (inside && t) t.focus();
        sync(w);
        changed = true;
      }
    });
    if (mobile.matches && links.classList.contains('open')) {
      links.classList.remove('open');
      if (btn) { btn.textContent = '☰'; btn.focus(); }
      changed = true;
    }
    if (changed) e.stopPropagation();
  });
  document.addEventListener('click', function (e) {
    subs.forEach(function (w) {
      if (!w.contains(e.target) && w.classList.contains('sub-open')) { w.classList.remove('sub-open'); sync(w); }
    });
  });
})();
