/* Wischbare Reihen: Pfeile und Punkte über jeder Reihe mit data-wischen="Name".
   Passt alles nebeneinander, bleibt die Steuerung ausgeblendet. */
(function () {
  function pfeil(text, d) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', text);
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    return b;
  }
  document.querySelectorAll('[data-wischen]').forEach(function (t) {
    var ks = [].slice.call(t.children), nav = document.createElement('div'), pkt = document.createElement('div'), jetzt = 0;
    var zur = pfeil('Zurück', 'M15 5l-7 7 7 7'), vor = pfeil('Weiter', 'M9 5l7 7-7 7');
    nav.className = 'ws-nav'; pkt.className = 'ws-pkt'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', t.dataset.wischen);
    pkt.setAttribute('aria-hidden', 'true');
    ks.forEach(function () { pkt.appendChild(document.createElement('i')); });
    nav.appendChild(zur); nav.appendChild(pkt); nav.appendChild(vor);
    t.parentNode.insertBefore(nav, t);
    function links(i) { return ks[i].offsetLeft - ks[0].offsetLeft; }
    function zu(i) {
      var ruhig = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
      t.scrollTo({ left: links(Math.max(0, Math.min(ks.length - 1, i))), behavior: ruhig ? 'auto' : 'smooth' });
    }
    function stand() {
      var max = t.scrollWidth - t.clientWidth; nav.hidden = max < 8; if (nav.hidden) return;
      jetzt = 0;
      ks.forEach(function (k, i) { if (Math.abs(links(i) - t.scrollLeft) < Math.abs(links(jetzt) - t.scrollLeft)) jetzt = i; });
      if (t.scrollLeft > max - 4) jetzt = ks.length - 1;
      [].forEach.call(pkt.children, function (p, i) { p.className = i === jetzt ? 'an' : ''; });
      zur.disabled = jetzt === 0; vor.disabled = jetzt === ks.length - 1;
    }
    zur.addEventListener('click', function () { zu(jetzt - 1); });
    vor.addEventListener('click', function () { zu(jetzt + 1); });
    t.addEventListener('scroll', function () { clearTimeout(t._w); t._w = setTimeout(stand, 50); }, { passive: true });
    window.addEventListener('resize', stand);
    window.addEventListener('load', stand);
    stand();
  });
})();
