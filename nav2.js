/* Menü neu: Aufklappen (Tipp/Enter/Leertaste), Esc, Handy-Panel */
(function () {
  var nav = document.querySelector('nav.n2'); if (!nav) return;
  var burger = nav.querySelector('.n2-burger'), items = [].slice.call(nav.querySelectorAll('.n2-item.has-sub'));
  var mobile = window.matchMedia('(max-width:900px)');
  function setOpen(it, on) {
    it.classList.toggle('open', on);
    var b = it.querySelector('.n2-top'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function closeAll(except) { items.forEach(function (it) { if (it !== except) setOpen(it, false); }); }
  items.forEach(function (it) {
    var b = it.querySelector('.n2-top');
    b.addEventListener('click', function (e) { e.preventDefault(); var on = !it.classList.contains('open'); closeAll(it); setOpen(it, on); });
    if (!mobile.matches) { /* Maus: beim Hover offen, Tipp bleibt für Tablets */ }
    it.addEventListener('mouseleave', function () { if (!mobile.matches) setOpen(it, false); });
  });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); setPanel(false); } });
  function setPanel(on) {
    if (on) nav.style.setProperty('--n2-b', Math.round(nav.getBoundingClientRect().bottom) + 'px');
    nav.classList.toggle('open', on);
    document.documentElement.classList.toggle('n2-lock', on && mobile.matches);
    if (burger) { burger.setAttribute('aria-expanded', on ? 'true' : 'false'); burger.setAttribute('aria-label', on ? 'Menü schließen' : 'Menü öffnen'); }
    if (!on) closeAll();
  }
  if (burger) burger.addEventListener('click', function () { setPanel(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && mobile.matches) setPanel(false); });
  var onChange = function () { setPanel(false); closeAll(); };
  if (mobile.addEventListener) mobile.addEventListener('change', onChange);
  /* aktuelle Seite markieren */
  var here = location.pathname.split('/').pop() || 'index.html';
  [].slice.call(nav.querySelectorAll('.n2-top[href]')).forEach(function (a) { if (a.getAttribute('href').split('#')[0] === here) a.classList.add('is-here'); });
  items.forEach(function (it) {
    var hit = [].slice.call(it.querySelectorAll('.n2-sub a')).some(function (a) { var h = a.getAttribute('href'); return h.indexOf('#') < 0 && h.split('/').pop() === here; });
    if (hit) it.querySelector('.n2-top').classList.add('is-here');
  });
})();
