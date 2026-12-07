/* Gutschein-Seite, Handy: Knopf "Vorschau" links neben "Frag Donny".
   - erscheint nur, wenn die echte Vorschau aus dem Bild gescrollt ist (und das Formular noch im Bild ist)
   - oeffnet ein Fenster von unten mit der aktuellen Karte (Foto, Farbe, Texte), schliesst per Tippen daneben,
     Wischen nach unten, Esc oder X
   - aendert nichts am Formular; ohne dieses Skript bleibt alles wie bisher */
(function () {
  var wrap = document.querySelector('.gs-vwrap');
  var form = document.getElementById('gsForm');
  if (!wrap || !form || !('IntersectionObserver' in window) || !window.matchMedia) return;
  var mq = window.matchMedia('(max-width:920px)');
  var KEY = 'fdPvTip';

  var css = document.createElement('style');
  css.textContent =
    '.fd-pv-pill{position:fixed;right:16px;bottom:calc(16px + var(--pv-lift,0px) + env(safe-area-inset-bottom,0px));z-index:8990;display:flex;align-items:center;gap:8px;height:54px;padding:0 18px 0 14px;' +
    'background:#15171C;color:#F5D061;border:2px solid #EFB92E;border-radius:27px;font:700 14.5px/1 "Archivo",Helvetica,Arial,sans-serif;cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.45);' +
    'transition:bottom .25s ease;animation:fdPvIn .25s ease both}' +
    '.fd-pv-pill[hidden]{display:none}' +
    '.fd-pv-pill svg{width:22px;height:22px;flex:none}' +
    '.fd-pv-pill:focus-visible{outline:2px solid #F5D061;outline-offset:3px}' +
    '.fd-pv-tip{position:absolute;right:0;bottom:calc(100% + 12px);white-space:nowrap;padding:10px 14px;background:#22262F;color:#ECE9E2;border:1px solid #EFB92E;border-radius:12px;font-weight:600;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.45);pointer-events:none;animation:fdPvIn .3s ease both}' +
    '.fd-pv-tip::after{content:"";position:absolute;right:30px;bottom:-7px;width:12px;height:12px;background:#22262F;border-right:1px solid #EFB92E;border-bottom:1px solid #EFB92E;transform:rotate(45deg)}' +
    '@keyframes fdPvIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '.fd-pv-ov{position:fixed;inset:0;z-index:9500;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,9,12,.74);animation:fdPvFade .2s ease both}' +
    '.fd-pv-ov[hidden]{display:none}' +
    '@keyframes fdPvFade{from{opacity:0}to{opacity:1}}' +
    '.fd-pv-sheet{display:flex;flex-direction:column;width:100%;max-width:560px;max-height:92dvh;background:#15171C;border:1px solid #3A3F4A;border-bottom:0;border-radius:16px 16px 0 0;box-shadow:0 -18px 60px rgba(0,0,0,.55);animation:fdPvUp .28s cubic-bezier(.2,.8,.2,1) both;transition:transform .2s ease}' +
    '@keyframes fdPvUp{from{transform:translateY(100%)}to{transform:none}}' +
    '.fd-pv-drag{flex:none;touch-action:none;cursor:grab}' +
    '.fd-pv-grab{display:flex;justify-content:center;padding:10px 0 2px}' +
    '.fd-pv-grab i{width:42px;height:5px;border-radius:3px;background:#4A505C}' +
    '.fd-pv-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 10px 10px 20px;color:#ECE9E2;font:700 16px/1.3 "Archivo",Helvetica,Arial,sans-serif}' +
    '.fd-pv-x{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:#262A33;color:#ECE9E2;font-size:24px;line-height:1;cursor:pointer}' +
    '.fd-pv-x:focus-visible,.fd-pv-ok:focus-visible{outline:2px solid #F5D061;outline-offset:2px}' +
    '.fd-pv-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:0 18px;-webkit-overflow-scrolling:touch}' +
    '.fd-pv-body .gs-vwrap{padding-top:22px}' +
    '.fd-pv-foot{flex:none;padding:10px 18px calc(14px + env(safe-area-inset-bottom,0px))}' +
    '.fd-pv-ok{display:block;width:100%;min-height:52px;border:0;background:#EFB92E;color:#15171C;font:800 15px/1 "Archivo",Helvetica,Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}' +
    '@media(min-width:921px){.fd-pv-pill,.fd-pv-ov{display:none!important}}' +
    '@media print{.fd-pv-pill,.fd-pv-ov{display:none!important}}' +
    '@media(prefers-reduced-motion:reduce){.fd-pv-pill,.fd-pv-tip,.fd-pv-ov,.fd-pv-sheet{animation:none!important;transition:none!important}}';
  document.head.appendChild(css);

  var pill = document.createElement('button');
  pill.type = 'button'; pill.className = 'fd-pv-pill'; pill.hidden = true;
  pill.setAttribute('aria-haspopup', 'dialog');
  pill.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Vorschau</span>';
  document.body.appendChild(pill);

  var ov = document.createElement('div');
  ov.className = 'fd-pv-ov'; ov.hidden = true;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Vorschau deines Gutscheins');
  ov.innerHTML = '<div class="fd-pv-sheet"><div class="fd-pv-drag"><div class="fd-pv-grab"><i></i></div>' +
    '<div class="fd-pv-head"><span>So sieht dein Gutschein aus</span><button type="button" class="fd-pv-x" aria-label="Vorschau schließen">&times;</button></div></div>' +
    '<div class="fd-pv-body"></div><div class="fd-pv-foot"><button type="button" class="fd-pv-ok">Weiter gestalten</button></div></div>';
  document.body.appendChild(ov);
  var sheet = ov.querySelector('.fd-pv-sheet'), body = ov.querySelector('.fd-pv-body'), xBtn = ov.querySelector('.fd-pv-x');

  /* ---- Lage: links neben dem Chat-Knopf, gleiche Hoehe (Leiste unten schiebt beide hoch) ---- */
  var host = null, mo = null, tipShown = false, tipEl = null;
  function chatHost() {
    if (!host) {
      host = document.getElementById('fd-chat');
      if (host && window.MutationObserver) { mo = new MutationObserver(place); mo.observe(host, { attributes: true, attributeFilter: ['style', 'data-bar'] }); }
    }
    return host;
  }
  function place() {
    var h = chatHost(), w = 0, lift = '0px';
    if (h) {
      lift = h.style.getPropertyValue('--fd-lift') || '0px';
      var st = h.shadowRoot && h.shadowRoot.querySelector('.start');
      if (st && !h.hasAttribute('data-bar') && h.style.display !== 'none') w = st.getBoundingClientRect().width;
    }
    pill.style.setProperty('--pv-lift', lift);
    pill.style.right = (w > 0 ? 16 + w + 10 : 16) + 'px';
  }

  /* ---- Sichtbarkeit ---- */
  var vis = true, inForm = false, open = false, timer = 0;
  function update() {
    var show = mq.matches && inForm && !vis && !open;
    if (show === !pill.hidden) return;
    pill.hidden = !show;
    if (show) {
      place();
      timer = setInterval(place, 500);
      hint();
    } else { clearInterval(timer); }
  }
  new IntersectionObserver(function (en) { vis = en[0].intersectionRatio >= 0.1; update(); }, { threshold: [0, 0.1, 0.25] }).observe(wrap);
  new IntersectionObserver(function (en) { inForm = en[0].isIntersecting; update(); }).observe(form);
  (mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener(onMq));
  function onMq() { if (!mq.matches && open) close(); update(); }
  window.addEventListener('resize', place);

  /* ---- einmaliger Hinweis ---- */
  function hint() {
    if (tipShown) return;
    var done = false;
    try { done = localStorage.getItem(KEY) === '1'; } catch (e) {}
    if (done) { tipShown = true; return; }
    var h = chatHost();
    if (h && h.shadowRoot && h.shadowRoot.querySelector('.hinweis')) return;   /* der Chat zeigt gerade selbst einen Hinweis */
    tipShown = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    tipEl = document.createElement('div'); tipEl.className = 'fd-pv-tip'; tipEl.textContent = 'So sieht dein Gutschein aus';
    pill.appendChild(tipEl);
    setTimeout(function () { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); }, 5200);
  }

  /* ---- Fenster ---- */
  var prevOverflow = '';
  function build() {
    var c = wrap.cloneNode(true);
    c.removeAttribute('id');
    [].forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    [].forEach.call(c.querySelectorAll('.gs-pv-btn,.gs-pv-sub,.xm-lights'), function (n) { n.parentNode.removeChild(n); });
    body.innerHTML = ''; body.appendChild(c); body.scrollTop = 0;
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function openSheet() {
    build();
    open = true; update();
    ov.hidden = false; sheet.style.transform = '';
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    var h = chatHost(); if (h) h.style.display = 'none';
    document.addEventListener('keydown', onKey);
    xBtn.focus();
  }
  function close() {
    if (!open) return;
    open = false; ov.hidden = true; body.innerHTML = '';
    document.documentElement.style.overflow = prevOverflow;
    var h = chatHost(); if (h) h.style.display = '';
    document.removeEventListener('keydown', onKey);
    update();
    if (!pill.hidden) pill.focus();
  }
  pill.addEventListener('click', function () { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); openSheet(); });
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
