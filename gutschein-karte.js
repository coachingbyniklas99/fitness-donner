/* Klappkarte: baut das Aussehen (Aussen- und Innenseite) aus den Gutschein-Daten.
   Wird von der Druckseite (gutschein-danke.html) und von der Vorschau auf den Gutscheinseiten benutzt.
   v: design, farbe, hide_price, title, bild, recipient_name, buyer_name, message, amount_formatted, code, expires (ISO) */
(function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmtDate(iso) { var p = String(iso).slice(0, 10).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  var KK_LOGO = function (w) {
    return '<svg width="' + w + '" viewBox="0 0 300 110" xmlns="http://www.w3.org/2000/svg" style="display:block"><text x="150" y="30" text-anchor="middle" font-family="Archivo" font-weight="600" font-size="16" letter-spacing="10" fill="#ECE9E2">FITNESS</text><text x="150" y="84" text-anchor="middle" font-family="Anton" font-size="58" letter-spacing="2" fill="#ECE9E2">DONNER</text><polyline points="60,99 150,99 168,93 186,105 204,95 240,99" fill="none" stroke="#EFB92E" stroke-width="6"/></svg>';
  };

  function build(v) {
    var fest = v.design === 'nik' || v.design === 'xmas';
    var rot = v.farbe === 'rot' || (v.farbe !== 'gruen' && v.design === 'nik');
    var cls = 'kk ' + (fest ? 'fest ' + (rot ? 'k-rot' : 'k-gruen') : 'k-std');
    var hide = v.hide_price === 1 || v.hide_price === '1';
    var occ = v.design === 'nik' ? 'Frohen Nikolaus' : (v.design === 'xmas' ? 'Frohe Weihnachten' : '');
    var kind = (occ ? occ + ' &middot; ' : '') + 'Geschenkgutschein';
    var plain = v.title || 'Personal Training und Kurse';
    var ttl = v.title ? esc(v.title) : 'Personal Training<br>und Kurse';
    var fs = plain.length > 26 ? '12.5mm' : (plain.length > 16 ? '15mm' : '17mm');
    var kb = v.bild === 'kurs';
    var img = kb ? 'gutschein-bild-kurs-kk.webp' : 'gutschein-bild-training-kk.webp';   /* Foto mit eingebautem Auslaufen (Maske druckt auf dem iPhone fehlerhaft) */
    var sub = v.design === 'nik' ? 'Etwas Besonderes f&uuml;r deinen Stiefel' : 'Ein Geschenk f&uuml;r dich';
    var fv = [];
    if (v.recipient_name) fv.push('F&uuml;r <b>' + esc(v.recipient_name) + '</b>');
    if (v.buyer_name) fv.push('von ' + esc(v.buyer_name));
    var wr = '';
    if (v.recipient_name) wr += '<b>Für ' + esc(v.recipient_name) + '</b>\n';
    if (v.message) wr += esc(v.message);
    var einl = hide
      ? 'Melde dich mit dem Code per WhatsApp oder Telefon unter 0177 6311404. Wir finden gemeinsam einen Termin.'
      : 'Melde dich mit dem Code unter 0177 6311404 oder such dir auf fitnessdonner.de/termin-buchen direkt einen Termin aus.';
    var out =
      '<div class="sheet out"><i class="tk t"></i><i class="tk b"></i>' +
        '<div class="pn bk">' + KK_LOGO('62mm') + '<div class="web">fitnessdonner.de</div></div>' +
        '<div class="pn fr"><img class="ph" src="' + img + '" alt="">' +
          '<div class="tx"><div class="kind">' + kind + '</div>' +
          '<h2 class="ttl" style="font-size:' + fs + '">' + ttl + '</h2><div class="sb">' + sub + '</div></div></div>' +
      '</div>';
    var inn =
      '<div class="sheet in"><i class="tk t"></i><i class="tk b"></i>' +
        '<div class="wl"><div class="hd">' + (occ || 'F&uuml;r dich') + '</div>' +
          '<div class="wr"><div class="m">' + wr + '</div>' + (v.buyer_name ? '<div class="vn">von ' + esc(v.buyer_name) + '</div>' : '') + '</div></div>' +
        '<div class="wg"><div class="cd">' +
          '<div class="top"><div class="kind">Geschenkgutschein</div>' + KK_LOGO('30mm') + '</div>' +
          '<h3 class="ttl">' + ttl + '</h3>' +
          (hide ? '' : '<div class="val">' + esc(v.amount_formatted) + '</div>') +
          (fv.length ? '<div class="fv">' + fv.join(' &middot; ') + '</div>' : '') +
          '<div class="cb"><div><div class="lbl">Gutschein-Code</div><div class="code">' + esc(v.code) + '</div></div>' +
          '<div class="mt">G&uuml;ltig bis ' + fmtDate(v.expires) + '<br>fitnessdonner.de</div></div>' +
        '</div>' +
        '<div class="ein"><div class="hd">So l&ouml;st du ihn ein</div><p>' + einl + '</p></div></div>' +
      '</div>';
    return { cls: cls, out: out, inn: inn, html: out + inn };
  }
  window.fdKarte = { build: build };
})();
