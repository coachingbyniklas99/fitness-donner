/* Verwaltung – Körperanalyse im Kundenprofil: Auswertung (PDF) hochladen, ansehen, löschen.
   Hängt sich unter den Kopf des Kundenprofils. Gespeichert und geprüft wird im Worker (/api/admin/analyse/…). */
(function () {
  var A = window.FD_ADMIN;
  if (!A) return;
  var box = document.getElementById('kundenApp');
  if (!box) return;

  var css = document.createElement('style');
  css.textContent =
    '.ka{margin:0 0 22px;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:14px 16px;background:rgba(255,255,255,.03)}' +
    '.ka p{margin:0 0 10px;line-height:1.45;font-size:14px;color:var(--muted,#9AA0AB)}' +
    '.ka label{display:block;margin:0 0 10px;font-size:14px}' +
    '.ka input[type=date],.ka input[type=file]{display:block;margin-top:4px;max-width:100%;font:inherit;color:inherit}' +
    '.ka input[type=date]{padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);color-scheme:dark}' +
    '.ka .ka-check{display:flex;gap:10px;align-items:flex-start;line-height:1.4}' +
    '.ka-zeile{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid rgba(255,255,255,.1)}' +
    '.ka details{font-size:13px;margin:0 0 10px;color:var(--muted,#9AA0AB)}';
  document.head.appendChild(css);

  var WORTLAUT = 'Ich willige ein, dass Fitness Donner die Auswertungen meiner Körperanalyse (Gesundheitsdaten) speichert und mir im Mitgliederbereich auf fitnessdonner.de anzeigt. Das ist freiwillig und ich kann es jederzeit mit Wirkung für die Zukunft widerrufen; dann werden die Auswertungen gelöscht. Ich bin mindestens 16 Jahre alt. Datenschutz: fitnessdonner.de/datenschutz.html#koerperanalyse';

  function esc(x) { return A.esc(x); }
  function tag(iso) { return iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) : ''; }
  function fail(e) { if (e && e.message !== 'abgemeldet') A.note((e && e.message) || 'Das hat nicht geklappt.', true); }
  function zweimal(b, frage, tun) {
    b.onclick = function () {
      if (b.getAttribute('data-sicher') !== '1') {
        var alt = b.textContent; b.setAttribute('data-sicher', '1'); b.textContent = frage;
        setTimeout(function () { b.removeAttribute('data-sicher'); b.textContent = alt; }, 6000);
        return;
      }
      b.disabled = true; tun();
    };
  }

  function sync() {
    var head = box.querySelector('.pf-head');
    if (!head || box.querySelector('#kaBox')) return;
    var email = String(head.getAttribute('data-key') || '').trim();
    var el = document.createElement('div');
    el.id = 'kaBox'; el.className = 'ka';
    head.insertAdjacentElement('afterend', el);
    el.innerHTML = '<div class="pf-h" style="margin-top:0">Körperanalyse</div>';
    if (!email || /@kunde\.invalid$/i.test(email)) { el.innerHTML += '<p>Für die Auswertung braucht der Kunde eine eigene E-Mail-Adresse.</p>'; return; }
    ruf(el, email, 'liste?email=' + encodeURIComponent(email));
  }

  function ruf(el, email, pfad, body) {
    return A.api('analyse/' + pfad, body ? { body: body } : undefined).then(function (d) { zeichnen(el, email, d); }).catch(function (e) {
      Array.prototype.forEach.call(el.querySelectorAll('button'), function (b) { b.disabled = false; });
      fail(e);
    });
  }

  function zeichnen(el, email, d) {
    var ein = d.einwilligung;
    var h = '<div class="pf-h" style="margin-top:0">Körperanalyse <span class="kd-count">' + d.liste.length + '</span></div>'
      + '<p>Sichtbar nach Anmeldung mit <b>' + esc(d.email) + '</b>. Nimm nur die Auswertung der Person, der diese Adresse gehört.</p>'
      + d.liste.map(function (a) {
        return '<div class="ka-zeile"><span>Messung vom <b>' + esc(tag(a.datum)) + '</b></span><span><button type="button" class="ad-mini" data-auf="' + esc(a.id) + '" data-d="' + esc(a.datum) + '">Herunterladen</button> <button type="button" class="ad-mini" data-weg="' + esc(a.id) + '">Löschen</button></span></div>';
      }).join('')
      + '<label>Datum der Messung<input type="date" id="kaDatum"></label>'
      + '<label>PDF aus dem SECA-Programm (höchstens 5 MB)<input type="file" id="kaFile" accept="application/pdf,.pdf"></label>'
      + (ein
        ? '<p>Einwilligung vom ' + esc(tag(ein.at.slice(0, 10))) + (ein.weg === 'schriftlich' ? ' (schriftlich bei dir)' : ' (im Mitgliederbereich angehakt)') + '.</p>'
        : '<p><b>Noch keine Einwilligung.</b> Am einfachsten: Die Person meldet sich im Mitgliederbereich an und setzt den Haken. Oder sie unterschreibt den Text unten.</p>'
          + '<details><summary>Text zum Unterschreiben</summary><p>' + esc(WORTLAUT) + '</p><p>Name, Datum, Unterschrift</p></details>'
          + '<label class="ka-check"><input type="checkbox" id="kaSchrift"> <span>Die unterschriebene Einwilligung liegt mir vor.</span></label>')
      + '<button type="button" class="btn btn-blitz" id="kaHoch">PDF hochladen</button>'
      + (ein ? '<div style="margin-top:12px"><button type="button" class="ad-mini" id="kaWider">Widerruf: alles löschen</button></div>' : '');
    el.innerHTML = h;
    el.querySelector('#kaHoch').onclick = function () {
      var f = el.querySelector('#kaFile').files[0], datum = el.querySelector('#kaDatum').value, s = el.querySelector('#kaSchrift'), knopf = this;
      if (!datum) { A.note('Bitte das Datum der Messung wählen.', true); return; }
      if (!f) { A.note('Bitte eine PDF auswählen.', true); return; }
      if (f.size > 5 * 1024 * 1024) { A.note('Die PDF ist größer als 5 MB.', true); return; }
      if (!ein && !(s && s.checked)) { A.note('Ohne Einwilligung darf nichts gespeichert werden.', true); return; }
      knopf.disabled = true;
      var fr = new FileReader();
      fr.onerror = function () { knopf.disabled = false; A.note('Die Datei ließ sich nicht lesen.', true); };
      fr.onload = function () {
        ruf(el, email, 'hochladen', { email: email, datum: datum, pdf: String(fr.result).split(',')[1] || '', schriftlich: !!(s && s.checked) })
          .then(function () { if (!knopf.isConnected) A.note('Hochgeladen.'); });
      };
      fr.readAsDataURL(f);
    };
    Array.prototype.forEach.call(el.querySelectorAll('[data-auf]'), function (b) {
      b.onclick = function () {
        b.disabled = true;
        A.api('analyse/datei', { body: { email: email, id: b.getAttribute('data-auf') } }).then(function (r) {
          b.disabled = false;
          var bin = atob(r.pdf), u = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          var a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([u], { type: 'application/pdf' }));
          a.download = 'Koerperanalyse-' + b.getAttribute('data-d') + '.pdf';
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        }).catch(function (e) { b.disabled = false; fail(e); });
      };
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-weg]'), function (b) {
      zweimal(b, 'Wirklich löschen?', function () { ruf(el, email, 'loeschen', { email: email, id: b.getAttribute('data-weg') }); });
    });
    var w = el.querySelector('#kaWider');
    if (w) zweimal(w, 'Wirklich alles löschen?', function () { ruf(el, email, 'widerruf', { email: email }); });
  }

  new MutationObserver(sync).observe(box, { childList: true });
  sync();
})();
