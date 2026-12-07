/* Gutschein-Seite: Vorschau-Fenster mit den drei Versionen, die der Käufer bekommt.
   Reiter: Gutschein (Karte live, = PDF und Mail) | Klappkarte (Aussen + Innen, live) | Auspacken (öffnet die Demo)
   - Öffnen: jedes Element mit data-fd-preview="gutschein|klappkarte|auspacken" oder window.fdOpenPreview(reiter)
   - Am Handy fährt das Fenster von unten hoch (Wischen nach unten, Tippen daneben, X oder Esc schliessen), am Desktop liegt es mittig
   - Liest nur aus dem Formular, ändert nichts. Ohne dieses Skript bleibt alles wie bisher. */
(function () {
  var wrap = document.querySelector('.gs-vwrap');
  var form = document.getElementById('gsForm');
  if (!wrap || !form) return;

  var css = document.createElement('style');
  css.textContent =
    '.fd-pv-ov{position:fixed;inset:0;z-index:9500;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,9,12,.76);animation:fdPvFade .2s ease both}' +
    '.fd-pv-ov[hidden]{display:none}' +
    '@keyframes fdPvFade{from{opacity:0}to{opacity:1}}' +
    '@keyframes fdPvUp{from{transform:translateY(100%)}to{transform:none}}' +
    '.fd-pv-sheet{display:flex;flex-direction:column;width:100%;max-width:600px;max-height:94dvh;background:#15171C;border:1px solid #3A3F4A;border-bottom:0;border-radius:16px 16px 0 0;box-shadow:0 -18px 60px rgba(0,0,0,.55);animation:fdPvUp .28s cubic-bezier(.2,.8,.2,1) both;transition:transform .2s ease;font-family:"Archivo",Helvetica,Arial,sans-serif;color:#ECE9E2}' +
    '.fd-pv-drag{flex:none;touch-action:none}' +
    '.fd-pv-grab{display:flex;justify-content:center;padding:10px 0 0}' +
    '.fd-pv-grab i{width:42px;height:5px;border-radius:3px;background:#4A505C}' +
    '.fd-pv-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 10px 8px 20px;font:700 17px/1.3 "Archivo",Helvetica,Arial,sans-serif}' +
    '.fd-pv-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:#262A33;color:#ECE9E2;font-size:24px;line-height:1;cursor:pointer}' +
    '.fd-pv-tabs{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:0 18px 12px}' +
    '.fd-pv-tab{min-height:44px;padding:6px 4px;border:1px solid #3A3F4A;background:#1C1F26;color:#C9CBD0;font:700 14px/1.15 "Archivo",Helvetica,Arial,sans-serif;cursor:pointer}' +
    '.fd-pv-tab[aria-selected="true"]{border-color:#EFB92E;background:rgba(239,185,46,.12);color:#F5D061;box-shadow:inset 0 0 0 1px #EFB92E}' +
    '.fd-pv-x:focus-visible,.fd-pv-ok:focus-visible,.fd-pv-tab:focus-visible,.fd-pv-go:focus-visible{outline:2px solid #F5D061;outline-offset:2px}' +
    '.fd-pv-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 18px;-webkit-overflow-scrolling:touch}' +
    '.fd-pv-body .gs-vwrap{padding-top:18px}' +
    '.fd-pv-cap{margin:6px 0 14px;font-size:14px;line-height:1.5;color:#B4B8C0}' +
    '.fd-pv-cap b{color:#ECE9E2}' +
    '.fd-kk-l{margin:14px 0 6px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#F5D061}' +
    '.fd-kk-w{position:relative;width:100%;overflow:hidden;background:#fff;border:1px solid #3A3F4A;box-shadow:0 8px 24px rgba(0,0,0,.4)}' +
    '.fd-kk-w>.kkp{position:absolute;left:0;top:0;transform-origin:0 0}' +
    '.fd-pv-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:54px;margin:8px 0 18px;border:1.5px solid #EFB92E;background:transparent;color:#F5D061;font:700 15px/1 "Archivo",Helvetica,Arial,sans-serif;cursor:pointer}' +
    '.fd-pv-go:hover{background:#EFB92E;color:#15171C}' +
    '.fd-pv-go svg{width:20px;height:20px}' +
    '.fd-pv-foot{flex:none;padding:10px 18px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid #2E323B}' +
    '.fd-pv-all{display:flex;gap:8px;align-items:flex-start;margin:0 0 10px;font-size:13px;line-height:1.45;color:#C9CBD0}' +
    '.fd-pv-all b{color:#F5D061}' +
    '.fd-pv-ok{display:block;width:100%;min-height:50px;border:0;background:#EFB92E;color:#15171C;font:800 15px/1 "Archivo",Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}' +
    '@media(min-width:921px){.fd-pv-ov{align-items:center}.fd-pv-sheet{max-width:680px;max-height:92vh;border-bottom:1px solid #3A3F4A;border-radius:12px;animation:fdPvFade .2s ease both}.fd-pv-grab{display:none}.fd-pv-head{padding-top:14px}}' +
    '@media print{.fd-pv-ov{display:none!important}}' +
    '@media(prefers-reduced-motion:reduce){.fd-pv-ov,.fd-pv-sheet{animation:none!important;transition:none!important}}';
  document.head.appendChild(css);

  var ov = document.createElement('div');
  ov.className = 'fd-pv-ov'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Vorschau deines Gutscheins');
  ov.innerHTML =
    '<div class="fd-pv-sheet"><div class="fd-pv-drag"><div class="fd-pv-grab"><i></i></div>' +
    '<div class="fd-pv-head"><span>Deine drei Versionen</span><button type="button" class="fd-pv-x" aria-label="Vorschau schließen">&times;</button></div></div>' +
    '<div class="fd-pv-tabs" role="tablist" aria-label="Version wählen">' +
      '<button type="button" class="fd-pv-tab" role="tab" data-t="gutschein">Gutschein</button>' +
      '<button type="button" class="fd-pv-tab" role="tab" data-t="klappkarte">Klappkarte</button>' +
      '<button type="button" class="fd-pv-tab" role="tab" data-t="auspacken">Auspacken</button></div>' +
    '<div class="fd-pv-body">' +
      '<div class="fd-pv-p" data-p="gutschein" role="tabpanel"></div>' +
      '<div class="fd-pv-p" data-p="klappkarte" role="tabpanel"></div>' +
      '<div class="fd-pv-p" data-p="auspacken" role="tabpanel"></div></div>' +
    '<div class="fd-pv-foot"><p class="fd-pv-all"><b>&#10003;</b><span>Alle drei Versionen bekommst du per E-Mail &ndash; auch wenn der Gutschein direkt an die beschenkte Person geht.</span></p>' +
    '<button type="button" class="fd-pv-ok">Weiter gestalten</button></div></div>';
  document.body.appendChild(ov);
  var sheet = ov.querySelector('.fd-pv-sheet'), xBtn = ov.querySelector('.fd-pv-x');
  var tabs = [].slice.call(ov.querySelectorAll('.fd-pv-tab'));
  var panels = {};
  [].forEach.call(ov.querySelectorAll('.fd-pv-p'), function (p) { panels[p.dataset.p] = p; });

  var EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var cur = 'gutschein';

  /* ---- Inhalte ---- */
  function fillGutschein() {
    var c = wrap.cloneNode(true);
    c.removeAttribute('id');
    [].forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    [].forEach.call(c.querySelectorAll('.gs-pv-btn,.gs-pv-sub,.xm-lights,.gs-v-note'), function (n) { n.parentNode.removeChild(n); });
    panels.gutschein.innerHTML = '';
    panels.gutschein.appendChild(c);
    var cap = document.createElement('p'); cap.className = 'fd-pv-cap';
    cap.innerHTML = '<b>So sieht dein Gutschein aus</b> &ndash; in der E-Mail und als PDF-Datei. Den echten Code bekommst du direkt nach der Zahlung.';
    panels.gutschein.appendChild(cap);
  }
  function state() {
    if (window.fdFormState) return window.fdFormState();
    return { design: window.fdDesign ? window.fdDesign() : '', farbe: window.fdFarbe ? window.fdFarbe() : '', hide_price: 0, title: '', bild: '', recipient_name: '', buyer_name: '', message: '', amount_formatted: '', code: 'FD-····-····', expires: '2029-12-31' };
  }
  function fillKarte() {
    var p = panels.klappkarte;
    if (!window.fdKarte) { p.innerHTML = '<p class="fd-pv-cap">Die Vorschau der Klappkarte ist gerade nicht verfügbar.</p>'; return; }
    var r = window.fdKarte.build(state());
    var cls = r.cls.replace(/^kk /, 'kkp ');
    p.innerHTML =
      '<p class="fd-pv-cap"><b>Zum Selbstausdrucken</b> &ndash; als eigene PDF-Datei im Anhang. A4 quer, beidseitig drucken und in der Mitte falten. Innen ist Platz f&uuml;r eine Widmung.</p>' +
      '<div class="fd-kk-l">Au&szlig;en</div><div class="fd-kk-w"><div class="' + cls + '">' + r.out + '</div></div>' +
      '<div class="fd-kk-l">Innen</div><div class="fd-kk-w"><div class="' + cls + '">' + r.inn + '</div></div>';
  }
  function scaleKarte() {
    [].forEach.call(panels.klappkarte.querySelectorAll('.fd-kk-w'), function (w) {
      var k = w.firstChild, s0 = k.firstChild;
      if (!s0) return;
      k.style.transform = 'none';
      var sw = s0.offsetWidth, sh = s0.offsetHeight;
      if (!sw) return;
      var s = w.clientWidth / sw;
      k.style.width = sw + 'px';
      k.style.transform = 'scale(' + s + ')';
      w.style.height = Math.round(sh * s) + 'px';
    });
  }
  function fillAuspacken() {
    panels.auspacken.innerHTML =
      '<p class="fd-pv-cap"><b>Zum Auspacken</b> &ndash; der digitale Gutschein. Die beschenkte Person packt ihn am Bildschirm selbst aus. Du bekommst den Link in deiner E-Mail und kannst ihn weiterschicken.</p>' +
      '<button type="button" class="fd-pv-go">' + EYE + '<span>Auspacken ansehen</span></button>';
    panels.auspacken.querySelector('.fd-pv-go').addEventListener('click', function () {
      var b = document.querySelector('.gs-pv-btn');
      if (b) b.click();
    });
  }

  function show(t) {
    if (!panels[t]) t = 'gutschein';
    cur = t;
    tabs.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.t === t ? 'true' : 'false'); });
    Object.keys(panels).forEach(function (k) { panels[k].hidden = k !== t; });
    ov.querySelector('.fd-pv-body').scrollTop = 0;
    if (t === 'klappkarte') { requestAnimationFrame(scaleKarte); }
  }
  tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.t); }); });
  window.addEventListener('resize', function () { if (!ov.hidden && cur === 'klappkarte') scaleKarte(); });

  /* ---- Öffnen / Schliessen ---- */
  var host = null, prevOverflow = '', opener = null;
  function chatHost() { return host || (host = document.getElementById('fd-chat')); }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function open(t, from) {
    fillGutschein(); fillKarte(); fillAuspacken();
    opener = from || document.activeElement;
    ov.hidden = false; sheet.style.transform = '';
    show(t || 'gutschein');
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    var h = chatHost(); if (h) h.style.display = 'none';
    document.addEventListener('keydown', onKey);
    xBtn.focus();
  }
  function close() {
    if (ov.hidden) return;
    ov.hidden = true;
    [].forEach.call(Object.keys(panels), function (k) { panels[k].innerHTML = ''; });
    document.documentElement.style.overflow = prevOverflow;
    var h = chatHost(); if (h) h.style.display = '';
    document.removeEventListener('keydown', onKey);
    if (opener && opener.focus) { try { opener.focus(); } catch (e) {} }
  }
  window.fdOpenPreview = function (t) { open(t); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fd-preview]');
    if (b) { e.preventDefault(); open(b.getAttribute('data-fd-preview') || 'gutschein', b); }
  });
  xBtn.addEventListener('click', close);
  ov.querySelector('.fd-pv-ok').addEventListener('click', close);
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });

  /* ---- Wischen nach unten (Griff und Kopfzeile) ---- */
  var y0 = null, dy = 0;
  sheet.addEventListener('touchstart', function (e) {
    if (!e.target.closest('.fd-pv-drag') || e.target.closest('.fd-pv-x')) return;
    y0 = e.touches[0].clientY; dy = 0; sheet.style.transition = 'none';
  }, { passive: true });
  sheet.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    sheet.style.transform = 'translateY(' + dy + 'px)';
  }, { passive: true });
  function end() {
    if (y0 === null) return;
    sheet.style.transition = '';
    if (dy > 90) close(); else sheet.style.transform = '';
    y0 = null;
  }
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
})();
