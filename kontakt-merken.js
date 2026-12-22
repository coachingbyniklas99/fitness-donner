/* Eingaben merken (termin-buchen.html, kurs-buchen.html)
   Nur wenn die Person das Häkchen setzt: Name, E-Mail und Telefon bleiben in diesem Browser
   (localStorage "fd_kontakt"), damit sie beim nächsten Mal schon dastehen. Es gibt keine
   Übertragung an einen Server. Ohne Häkchen wird nichts gespeichert, und ein altes Speichern
   wird gelöscht. Die Freitext-Notiz wird nie gespeichert. */
(function () {
  'use strict';
  var KEY = 'fd_kontakt';
  var FELDER = ['name', 'email', 'phone'];
  function lesen() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function schreiben(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) {} }

  var phone = document.getElementById('phone');
  if (!phone || !document.getElementById('name') || !document.getElementById('email')) return;
  var feld = phone.closest('.gs-field') || phone.parentNode;

  var st = document.createElement('style');
  st.textContent = '.km{display:flex;align-items:flex-start;gap:12px;margin:-4px 0 18px;font-size:14px;color:#c9cbd0;cursor:pointer;line-height:1.4}' +
    '.km input{flex:0 0 22px;width:22px;height:22px;margin:0;accent-color:#EFB92E}';
  document.head.appendChild(st);

  var gespeichert = lesen();
  var lab = document.createElement('label');
  lab.className = 'km';
  lab.innerHTML = '<input type="checkbox" id="merken"><span>Name, E-Mail und Telefon auf diesem Ger&auml;t merken &ndash; nur hier, nicht bei mir gespeichert.</span>';
  feld.parentNode.insertBefore(lab, feld.nextSibling);
  var box = lab.querySelector('input');
  box.checked = !!gespeichert;

  function werte() {
    var o = {};
    FELDER.forEach(function (id) { o[id] = (document.getElementById(id).value || '').trim(); });
    return o;
  }
  function sichern() { if (box.checked) schreiben(werte()); }

  function fuellen() {
    if (!gespeichert) return;
    FELDER.forEach(function (id) {
      var f = document.getElementById(id);
      if (f && !f.value && gespeichert[id]) {
        f.value = gespeichert[id];
        f.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }
  fuellen();
  window.addEventListener('load', function () { setTimeout(fuellen, 400); });

  box.addEventListener('change', function () { if (box.checked) schreiben(werte()); else { schreiben(null); gespeichert = null; } });
  FELDER.forEach(function (id) { document.getElementById(id).addEventListener('input', sichern); });
  var form = phone.form;
  if (form) form.addEventListener('submit', sichern);
})();
