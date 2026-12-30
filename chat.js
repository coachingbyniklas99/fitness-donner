/**
 * Fitness Donner – Chat-Fenster
 * Eine Datei, kein Zusatz-CSS. Einbinden mit einer Zeile vor </body>:
 *   <script src="chat.js?v=1" defer></script>
 *
 * - Läuft in einem Shadow DOM: style.css der Seite kann nichts verstellen, das Fenster nichts an der Seite.
 * - Nimmt Farben und Schriften der Seite (--panel, --blitz, --bone … und Archivo/Anton), mit festen Rückfallwerten.
 * - Datenschutz: Beim Laden der Seite wird NICHTS an den Chat-Server geschickt. Erst nach "Verstanden" und dem
 *   Absenden einer Nachricht geht eine Anfrage raus.
 * - Der Verlauf bleibt nur im Tab (sessionStorage) und ist beim Schließen des Tabs weg.
 *
 * Anpassen: die Konstanten direkt unter "Einstellungen".
 */
(function () {
  'use strict';

  /* ---------------- Einstellungen ---------------- */
  var TAG = document.currentScript;
  var API = (TAG && TAG.getAttribute('data-api')) || 'https://fitnessdonner-chat.coaching-by-niklas99.workers.dev/api/chat';
  var NAME = 'Donny';
  var WHATSAPP = 'https://wa.me/491776311404';
  var TEL_ANZEIGE = '0177 6311404';
  var TEL_LINK = 'tel:+491776311404';
  var DATENSCHUTZ = '/datenschutz.html#chat';
  /* Leisten, die unten festsitzen und den Knopf verdecken würden (Preise, Gutscheine auf dem Handy): der Knopf rutscht darüber */
  var AUSWEICHEN = '.pz-sticky.show,.gs-sticky.show, .pr-korb';
  var VORSCHLAEGE = [
    'Was kostet das Training?',
    'Wie läuft das Probetraining ab?',
    'Ich will mit Sport anfangen, bin aber unmotiviert',
    'Wo findet das Training statt?'
  ];
  var MAX_ZEICHEN = 500;
  var MAX_VERLAUF = 12;
  var SPEICHER = 'fdChat1';

  /* Nicht in der Verwaltung und nicht doppelt laden */
  if (window.__fdChat || /(^|\/)admin/i.test(location.pathname)) return;
  window.__fdChat = true;

  /* ---------------- Zustand ---------------- */
  var zustand = { offen: false, ok: false, msgs: [], laedt: false };
  try {
    var alt = JSON.parse(sessionStorage.getItem(SPEICHER) || 'null');
    if (alt && Array.isArray(alt.msgs)) {
      zustand.ok = !!alt.ok;
      zustand.msgs = alt.msgs.filter(function (m) { return m && (m.rolle === 'user' || m.rolle === 'assistant') && typeof m.text === 'string'; }).slice(-40);
    }
  } catch (e) { /* Speicher gesperrt: dann eben ohne */ }

  function sichern() {
    try { sessionStorage.setItem(SPEICHER, JSON.stringify({ ok: zustand.ok, msgs: zustand.msgs.slice(-40) })); } catch (e) { /* egal */ }
  }

  /* ---------------- Text -> sicheres HTML ---------------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function linkErlaubt(u) {
    return /^https:\/\/(www\.)?fitnessdonner\.de(\/|$)/i.test(u) || /^https:\/\/wa\.me\/\d+/i.test(u) ||
      /^tel:\+?[\d]+$/i.test(u) || /^mailto:[\w.+-]+@fitnessdonner\.de$/i.test(u);
  }

  function inline(zeile) {
    var h = esc(zeile);
    h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, text, url) {
      var u = url.replace(/&amp;/g, '&');
      if (!linkErlaubt(u)) return text;
      var extern = !/^https:\/\/(www\.)?fitnessdonner\.de/i.test(u);
      return '<a href="' + esc(u) + '"' + (extern ? ' target="_blank" rel="noopener"' : '') + '>' + text + '</a>';
    });
    h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    /* Telefonnummer antippbar machen – aber nicht innerhalb eines Links */
    h = h.replace(/(<a [^>]*>[^<]*<\/a>)|0177[\s ]?6311404/g, function (m, a) {
      return a ? a : '<a href="' + TEL_LINK + '">' + TEL_ANZEIGE + '</a>';
    });
    return h;
  }

  function rendern(text) {
    var bloecke = String(text).replace(/\r/g, '').split(/\n{2,}/);
    return bloecke.map(function (b) {
      var zeilen = b.split('\n').filter(function (z) { return z.trim(); });
      if (!zeilen.length) return '';
      if (zeilen.every(function (z) { return /^\s*[-•*]\s+/.test(z); })) {
        return '<ul>' + zeilen.map(function (z) { return '<li>' + inline(z.replace(/^\s*[-•*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      }
      return '<p>' + zeilen.map(function (z) { return inline(z.replace(/^#+\s*/, '')); }).join('<br>') + '</p>';
    }).join('');
  }

  /* ---------------- Aufbau ---------------- */
  var host = document.createElement('div');
  if (TAG && TAG.hasAttribute('data-mini')) host.setAttribute('data-mini', '');
  host.id = 'fd-chat';
  var root = host.attachShadow({ mode: 'open' });

  root.innerHTML =
    '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    '[hidden]{display:none!important}' +
    '.fd{--bg:var(--panel,#1C1F26);--bg2:var(--panel-2,#22262F);--tx:var(--bone,#ECE9E2);--mu:var(--muted,#9AA0AB);--ac:var(--blitz,#EFB92E);--li:var(--line,rgba(236,233,226,.14));' +
    'font-family:var(--body,"Archivo",Helvetica,Arial,sans-serif);color:var(--tx);font-size:15px;line-height:1.5}' +
    '.start{position:fixed;right:16px;bottom:calc(16px + var(--fd-lift,0px) + env(safe-area-inset-bottom,0px));z-index:9000;display:flex;align-items:center;gap:11px;' +
    'height:58px;padding:0 20px 0 8px;border:0;border-radius:29px;background:#F4F1EA;color:#15171C;font:600 15px/1 var(--body,"Archivo",Helvetica,Arial,sans-serif);' +
    'cursor:pointer;box-shadow:0 8px 26px rgba(0,0,0,.45),0 0 0 2px rgba(21,23,28,.9);transition:transform .15s,bottom .25s ease}' +
    '.start:hover{transform:translateY(-2px)}' +
    '.start:focus-visible,.x:focus-visible,.senden:focus-visible,.chip:focus-visible,.ok:focus-visible,textarea:focus-visible,.neu:focus-visible,.hx:focus-visible{outline:2px solid var(--ac);outline-offset:2px}' +
    ':host([data-bar]) .start,:host([data-bar]) .hinweis{display:none}' +
    '.av{flex:none;width:42px;height:42px;border-radius:50%;background:#15171C;color:var(--ac);display:grid;place-items:center}' +
    '.av svg{width:22px;height:22px}' +
    '.tx{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left}' +
    '.tx b{font-size:15px;font-weight:700;line-height:1}' +
    '.ki-chip{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.04em;background:#15171C;color:var(--ac);padding:3px 5px;border-radius:5px}' +
    '@media(max-width:700px){.start{height:54px;padding:0 16px 0 7px;gap:9px}.av{width:40px;height:40px}.tx b{font-size:14.5px}}' +
    /* Seiten mit eigener Leiste (data-mini am Skript): am Handy nur eine kleine Pille, ohne Hinweisblase */
    '@media(max-width:920px){:host([data-mini]) .start{height:38px;padding:0 9px 0 5px;gap:7px}:host([data-mini]) .hinweis{display:none!important}:host([data-mini]) .av{width:28px;height:28px}:host([data-mini]) .av svg{width:16px;height:16px}:host([data-mini]) .tx b{font-size:12.5px}:host([data-mini]) .ki-chip{font-size:9px;padding:2px 4px}}' +
    /* Handy: Knopf sitzt in der Kopfleiste neben dem Menü (kopfKnopf), unten verdeckt dann nichts mehr */
    '@media(max-width:900px){:host([data-kopf]) .start,:host([data-kopf]) .hinweis{display:none!important}}' +
    '.hinweis{position:fixed;right:16px;bottom:calc(16px + 58px + 14px + var(--fd-lift,0px) + env(safe-area-inset-bottom,0px));z-index:9000;width:min(290px,calc(100vw - 32px));' +
    'background:var(--bg2);border:1px solid var(--ac);border-radius:14px;padding:14px 38px 14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer;animation:hin .35s ease both}' +
    '.hinweis::after{content:"";position:absolute;right:34px;bottom:-8px;width:14px;height:14px;background:var(--bg2);border-right:1px solid var(--ac);border-bottom:1px solid var(--ac);transform:rotate(45deg)}' +
    '.hinweis b{display:block;font-size:15px;margin-bottom:3px}' +
    '.hinweis p{font-size:13.5px;line-height:1.45;color:var(--mu)}' +
    '.hx{position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;background:none;color:var(--mu);font-size:20px;line-height:1;cursor:pointer}' +
    '@keyframes hin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '.fenster{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9001;width:384px;height:min(600px,calc(100dvh - 32px));' +
    'display:flex;flex-direction:column;background:var(--bg);border:1px solid var(--li);border-radius:16px;box-shadow:0 18px 60px rgba(0,0,0,.55);overflow:hidden;' +
    'animation:rein .18s ease-out}' +
    '@keyframes rein{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
    '@media(max-width:700px){.fenster{right:0;left:0;bottom:0;width:100%;height:min(88dvh,680px);border-radius:16px 16px 0 0;border-width:1px 0 0}}' +
    '.kopf{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--li);background:var(--bg2)}' +
    '.logo{width:38px;height:38px;border-radius:50%;background:var(--ac);color:#15171C;display:grid;place-items:center;font:400 20px/1 var(--display,"Anton",Impact,sans-serif);flex:none}' +
    '.titel{flex:1;min-width:0}.titel b{display:block;font-weight:600;font-size:16px;line-height:1.2}' +
    '.titel small{display:block;color:var(--mu);font-size:12px;margin-top:2px}' +
    '.x,.neu{flex:none;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:var(--mu);cursor:pointer;display:grid;place-items:center}' +
    '.x:hover,.neu:hover{background:rgba(236,233,226,.08);color:var(--tx)}' +
    '.x svg,.neu svg{width:20px;height:20px}' +
    '.verlauf{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth}' +
    '.blase{max-width:88%;padding:10px 14px;border-radius:14px;word-wrap:break-word;overflow-wrap:anywhere}' +
    '.blase p+p,.blase ul+p,.blase p+ul{margin-top:8px}' +
    '.blase ul{padding-left:18px}.blase li+li{margin-top:3px}' +
    '.blase a{color:var(--ac);text-decoration:underline;text-underline-offset:2px}' +
    '.ki{align-self:flex-start;background:var(--bg2);border:1px solid var(--li);border-bottom-left-radius:4px}' +
    '.du{align-self:flex-end;background:var(--ac);color:#15171C;border-bottom-right-radius:4px}' +
    '.du a{color:#15171C}' +
    '.fehler{border-color:rgba(239,185,46,.5)}' +
    '.tippt{display:flex;gap:5px;padding:14px 16px}' +
    '.tippt i{width:7px;height:7px;border-radius:50%;background:var(--mu);animation:punkt 1.1s infinite ease-in-out}' +
    '.tippt i:nth-child(2){animation-delay:.15s}.tippt i:nth-child(3){animation-delay:.3s}' +
    '@keyframes punkt{0%,80%,100%{opacity:.3;transform:none}40%{opacity:1;transform:translateY(-3px)}}' +
    '.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}' +
    '.chip{border:1px solid var(--ac);background:transparent;color:var(--ac);border-radius:999px;padding:7px 13px;font-family:inherit;font-size:13.5px;font-weight:500;line-height:1.2;cursor:pointer;text-align:left}' +
    '.chip:hover{background:rgba(239,185,46,.12)}' +
    '.intro{flex:1;overflow-y:auto;padding:22px 20px;display:flex;flex-direction:column;gap:14px}' +
    '.intro h3{font:400 30px/1.05 var(--display,"Anton",Impact,sans-serif);letter-spacing:.01em;text-transform:uppercase}' +
    '.intro p{color:var(--tx)}' +
    '.intro .klein{color:var(--mu);font-size:13px}' +
    '.intro a{color:var(--ac);text-decoration:underline;text-underline-offset:2px}' +
    '.ok{margin-top:4px;border:0;border-radius:10px;background:var(--ac);color:#15171C;padding:14px 18px;font-family:inherit;font-size:15px;font-weight:600;line-height:1;cursor:pointer}' +
    '.ok:hover{filter:brightness(1.07)}' +
    '.direkt{padding:8px 16px;border-top:1px solid var(--li);color:var(--mu);font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}' +
    '.direkt a{color:var(--tx);text-decoration:underline;text-underline-offset:2px}' +
    '.eingabe{display:flex;gap:8px;align-items:flex-end;padding:10px 12px 12px;border-top:1px solid var(--li);background:var(--bg)}' +
    'textarea{flex:1;resize:none;max-height:110px;min-height:44px;border:1px solid var(--li);border-radius:12px;background:var(--bg2);color:var(--tx);padding:11px 13px;font-family:inherit;font-size:16px;line-height:1.35}' +
    'textarea::placeholder{color:var(--mu)}' +
    '.senden{flex:none;width:44px;height:44px;border:0;border-radius:12px;background:var(--ac);color:#15171C;cursor:pointer;display:grid;place-items:center}' +
    '.senden:disabled{opacity:.4;cursor:default}' +
    '.senden svg{width:20px;height:20px}' +
    '@media(prefers-reduced-motion:reduce){.fenster,.tippt i{animation:none}.start{transition:none}.verlauf{scroll-behavior:auto}}' +
    '</style>' +
    '<div class="fd">' +
    '<button class="start" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="Chat mit ' + NAME + ', dem KI-Assistenten, öffnen">' +
    '<span class="av" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M11 3.5l1.9 5.2 5.2 1.9-5.2 1.9L11 17.7l-1.9-5.2L3.9 10.6l5.2-1.9z"/><path d="M18.5 3v4M16.5 5h4M18 15.5v3.5M16.2 17.2h3.6"/></svg></span>' +
    '<span class="tx"><b>Frag ' + NAME + '</b></span><i class="ki-chip">KI</i></button>' +
    '<div class="hinweis" role="status" hidden><button class="hx" type="button" aria-label="Hinweis schließen">&times;</button>' +
    '<b>Hi, ich bin ' + NAME + '.</b><p>Ich bin der KI-Assistent von Fitness Donner und beantworte dir Fragen zu Preisen, Probetraining und Kursen.</p></div>' +
    '<section class="fenster" role="dialog" aria-label="Chat mit ' + NAME + ', dem KI-Assistenten von Fitness Donner" hidden>' +
    '<div class="kopf"><div class="logo" aria-hidden="true"><svg viewBox="27.216 45 138.821 110" width="25" height="20"><path fill="currentColor" d="M42.676 45L126.676 45C160.676 45 169.443 68 164.946 100C164.444 103.574 163.807 107.037 163.026 110.367L127.079 123.205C131.761 118.234 134.505 110.252 135.946 100C138.476 82 134.881 72 120.881 72L66.881 72L64.492 89L104.492 89L101.119 113L61.119 113L57.982 135.318L28.445 146.258ZM158.712 123.88C150.749 142.831 135.948 155 111.216 155L81.216 155L83.312 140.091L110.839 133.973L98.657 153.908L158.712 123.88ZM56.473 146.055L55.216 155L27.216 155L27.571 152.478L56.473 146.055Z"/></svg></div>' +
    '<div class="titel"><b>' + NAME + '</b><small>KI-Assistent von Fitness Donner</small></div>' +
    '<button class="neu" type="button" title="Neues Gespräch" aria-label="Neues Gespräch beginnen" hidden>' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>' +
    '<button class="x" type="button" aria-label="Chat schließen">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
    '<div class="intro" hidden>' +
    '<h3>Fragen? Frag ' + NAME + '.</h3>' +
    '<p>Ich bin der KI-Assistent von Fitness Donner. Ich beantworte Fragen zu Preisen, Probetraining, Kursen und Orten, und ich helfe dir beim Einstieg in Sport und Bewegung.</p>' +
    '<p class="klein">Deine Nachrichten gehen dafür an einen KI-Dienst (Anthropic, USA). Bitte schreib keine Namen, Kontakt- oder Gesundheitsdaten. Der Chat ist ab 16 gedacht, jüngere nutzen ihn bitte gemeinsam mit ihren Eltern. Antworten ohne Gewähr, verbindlich ist Niklas’ Wort. Mehr in der <a href="' + DATENSCHUTZ + '">Datenschutzerklärung</a>.</p>' +
    '<button class="ok" type="button">Verstanden, los geht’s</button>' +
    '<p class="klein">Lieber direkt? <a href="' + WHATSAPP + '" target="_blank" rel="noopener">WhatsApp</a> oder <a href="' + TEL_LINK + '">' + TEL_ANZEIGE + '</a></p>' +
    '</div>' +
    '<div class="verlauf" role="log" aria-live="polite" aria-relevant="additions" hidden></div>' +
    '<div class="direkt" hidden>Lieber persönlich? <a href="' + WHATSAPP + '" target="_blank" rel="noopener">WhatsApp</a> <a href="' + TEL_LINK + '">' + TEL_ANZEIGE + '</a></div>' +
    '<form class="eingabe" hidden>' +
    '<textarea rows="1" maxlength="' + MAX_ZEICHEN + '" placeholder="Deine Frage …" aria-label="Deine Frage"></textarea>' +
    '<button class="senden" type="submit" aria-label="Senden">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7Z"/></svg></button>' +
    '</form></section></div>';

  var $ = function (s) { return root.querySelector(s); };
  var startKnopf = $('.start'), fenster = $('.fenster'), intro = $('.intro'), verlauf = $('.verlauf'),
    direkt = $('.direkt'), form = $('.eingabe'), feld = $('textarea'), sendeKnopf = $('.senden'),
    neuKnopf = $('.neu'), zuKnopf = $('.x'), okKnopf = $('.ok');

  /* ---------------- Anzeige ---------------- */
  function blase(klasse, html) {
    var d = document.createElement('div');
    d.className = 'blase ' + klasse;
    d.innerHTML = html;
    return d;
  }

  function nachUnten() { verlauf.scrollTop = verlauf.scrollHeight; }

  function zeichne() {
    intro.hidden = zustand.ok;
    verlauf.hidden = !zustand.ok;
    direkt.hidden = !zustand.ok;
    form.hidden = !zustand.ok;
    neuKnopf.hidden = !(zustand.ok && zustand.msgs.length);
    if (!zustand.ok) return;

    verlauf.textContent = '';
    verlauf.appendChild(blase('ki', rendern('Hi, ich bin ' + NAME + ', der KI-Assistent von Fitness Donner. Frag mich zu Preisen, Probetraining oder Kursen, oder wie du mit Sport anfängst.')));
    if (!zustand.msgs.length) {
      var chips = document.createElement('div');
      chips.className = 'chips';
      VORSCHLAEGE.forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = v;
        b.addEventListener('click', function () { senden(v); });
        chips.appendChild(b);
      });
      verlauf.appendChild(chips);
    }
    zustand.msgs.forEach(function (m) {
      verlauf.appendChild(m.rolle === 'user' ? blase('du', '<p>' + esc(m.text).replace(/\n/g, '<br>') + '</p>') : blase('ki' + (m.fehler ? ' fehler' : ''), rendern(m.text)));
    });
    if (zustand.laedt) {
      var t = document.createElement('div');
      t.className = 'blase ki tippt'; t.setAttribute('aria-label', NAME + ' schreibt');
      t.innerHTML = '<i></i><i></i><i></i>';
      verlauf.appendChild(t);
    }
    nachUnten();
  }

  function sperre(an) {
    zustand.laedt = an;
    sendeKnopf.disabled = an;
    feld.disabled = false;
  }

  /* ---------------- Senden ---------------- */
  var letzterSend = 0;
  function senden(text) {
    text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_ZEICHEN);
    if (!text || zustand.laedt || Date.now() - letzterSend < 800) return;
    letzterSend = Date.now();
    zustand.msgs.push({ rolle: 'user', text: text });
    feld.value = ''; groesse();
    sperre(true); sichern(); zeichne();

    var abbruch = new AbortController();
    var frist = setTimeout(function () { abbruch.abort(); }, 35000);
    var ablauf = zustand.msgs.filter(function (m) { return !m.fehler; }).slice(-MAX_VERLAUF)
      .map(function (m) { return { rolle: m.rolle, text: m.text }; });

    fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verlauf: ablauf }),
      signal: abbruch.signal, credentials: 'omit', referrerPolicy: 'no-referrer'
    }).then(function (res) {
      return res.json().catch(function () { return {}; });
    }).then(function (d) {
      if (d && d.antwort) zustand.msgs.push({ rolle: 'assistant', text: String(d.antwort) });
      else if (d && d.aus) zustand.msgs.push({ rolle: 'assistant', fehler: true, text: 'Der Chat ist gerade nicht verfügbar. Schreib Niklas bitte direkt per [WhatsApp](' + WHATSAPP + ') oder ruf an: ' + TEL_ANZEIGE + '.' });
      else zustand.msgs.push({ rolle: 'assistant', fehler: true, text: (d && d.fehler) || 'Das hat gerade nicht geklappt. Schreib Niklas bitte direkt per [WhatsApp](' + WHATSAPP + ').' });
    }).catch(function () {
      zustand.msgs.push({ rolle: 'assistant', fehler: true, text: 'Keine Verbindung zum Chat. Versuch es gleich noch einmal oder schreib Niklas per [WhatsApp](' + WHATSAPP + ').' });
    }).then(function () {
      clearTimeout(frist);
      sperre(false); sichern(); zeichne();
      if (zustand.offen) feld.focus();
    });
  }

  function groesse() {
    feld.style.height = 'auto';
    feld.style.height = Math.min(feld.scrollHeight, 110) + 'px';
  }

  /* ---------------- Öffnen und Schließen ---------------- */
  function oeffnen() {
    zustand.offen = true;
    fenster.hidden = false;
    startKnopf.hidden = true;
    startKnopf.setAttribute('aria-expanded', 'true');
    zeichne();
    (zustand.ok ? feld : okKnopf).focus();
  }

  function schliessen() {
    zustand.offen = false;
    fenster.hidden = true;
    startKnopf.hidden = false;
    startKnopf.setAttribute('aria-expanded', 'false');
    (kopfKnopf && kopfKnopf.offsetWidth ? kopfKnopf : startKnopf).focus();
  }

  startKnopf.addEventListener('click', oeffnen);

  /* Handy: kleiner Knopf links neben dem Menüknopf. Der Donny-Knopf in der unteren Leiste der Startseite (.mb-chat) entfällt dafür. */
  var kopfKnopf = null, burger = document.querySelector('.n2-burger');
  if (burger) {
    var kst = document.createElement('style');
    kst.textContent = '.fd-kopf{display:none}@media(max-width:900px){.fd-kopf{display:flex;align-items:center;gap:7px;height:46px;margin-left:auto;padding:0 13px 0 10px;' +
      'border:1px solid var(--line,rgba(236,233,226,.14));background:none;color:var(--bone,#ECE9E2);font:600 14px/1 var(--body,"Archivo",Helvetica,Arial,sans-serif);white-space:nowrap;cursor:pointer}' +
      '.mbar .mb-chat{display:none!important}.fd-kopf svg{width:20px;height:20px;color:var(--blitz,#EFB92E)}.fd-kopf+.n2-burger{margin-left:-10px}}';
    document.head.appendChild(kst);
    kopfKnopf = document.createElement('button');
    kopfKnopf.type = 'button'; kopfKnopf.className = 'fd-kopf';
    kopfKnopf.setAttribute('aria-haspopup', 'dialog');
    kopfKnopf.setAttribute('aria-label', 'Frag ' + NAME + ', den KI-Assistenten');
    kopfKnopf.innerHTML = startKnopf.querySelector('svg').outerHTML + '<span>Frag ' + NAME + '</span>';
    burger.parentNode.insertBefore(kopfKnopf, burger);
    host.setAttribute('data-kopf', '');
    kopfKnopf.addEventListener('click', function () {
      if (burger.getAttribute('aria-expanded') === 'true') burger.click();
      hinweisWeg(true); oeffnen();
    });
  }

  /* Einmaliger Hinweis pro Sitzung: zeigt, dass hier ein KI-Assistent Fragen beantwortet */
  var hinweis = $('.hinweis'), hinweisKey = 'fd-chat-hinweis';
  function hinweisWeg(merken) {
    hinweis.hidden = true;
    if (merken) { try { sessionStorage.setItem(hinweisKey, '1'); } catch (e) {} }
  }
  $('.hx').addEventListener('click', function (e) { e.stopPropagation(); hinweisWeg(true); });
  hinweis.addEventListener('click', function () { hinweisWeg(true); oeffnen(); });
  startKnopf.addEventListener('click', function () { hinweisWeg(true); });
  try {
    if (!sessionStorage.getItem(hinweisKey)) {
      setTimeout(function () { if (startKnopf.hidden || !fenster.hidden) return; hinweis.hidden = false; setTimeout(function () { hinweisWeg(true); }, 10000); }, 10000);
    }
  } catch (e) {}

  zuKnopf.addEventListener('click', schliessen);
  okKnopf.addEventListener('click', function () { zustand.ok = true; sichern(); zeichne(); feld.focus(); });
  neuKnopf.addEventListener('click', function () { zustand.msgs = []; sichern(); zeichne(); feld.focus(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); senden(feld.value); });
  feld.addEventListener('input', groesse);
  feld.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); senden(feld.value); }
  });
  fenster.addEventListener('keydown', function (e) { if (e.key === 'Escape') schliessen(); });

  /* ---------------- Ausweichen vor festen Leisten ---------------- */
  var liftZeit = 0;
  function anheben() {
    var bar = document.querySelector(AUSWEICHEN), h = 0;
    if (bar) {
      var r = bar.getBoundingClientRect();
      if (r.height && r.top < window.innerHeight && r.bottom > window.innerHeight - 100) h = Math.max(0, Math.round(window.innerHeight - r.top));
    }
    host.style.setProperty('--fd-lift', h + 'px');
    leiste();
  }
  function leiste() {
    var b = document.querySelector('.mbar'), an = false;
    if (b) { var cs = getComputedStyle(b); an = cs.display !== 'none' && !b.classList.contains('mb-off'); }
    if (an) host.setAttribute('data-bar', ''); else host.removeAttribute('data-bar');
  }
  function anhebenSpaeter() {
    clearTimeout(liftZeit);
    liftZeit = setTimeout(anheben, 320);      /* die Leiste fährt in 250 ms ein oder aus */
  }
  if (window.MutationObserver) {
    new MutationObserver(anhebenSpaeter).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('resize', anhebenSpaeter);
  window.addEventListener('scroll', anhebenSpaeter, { passive: true });

  /* ---------------- Einhängen ---------------- */
  function einhaengen() {
    document.body.appendChild(host);
    anheben();
    /* Im Druck ausblenden */
    var s = document.createElement('style');
    s.textContent = '@media print{#fd-chat{display:none!important}}';
    document.head.appendChild(s);
  }
  if (document.body) einhaengen();
  else document.addEventListener('DOMContentLoaded', einhaengen);
})();
