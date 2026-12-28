/* Klappkarte: baut das Aussehen (Aussen- und Innenseite) aus den Gutschein-Daten.
   Wird von der Druckseite (gutschein-danke.html) und von der Vorschau auf den Gutscheinseiten benutzt.
   v: design, farbe, hide_price, title, bild, recipient_name, buyer_name, message, amount_formatted, code, expires (ISO) */
(function () {
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmtDate(iso) { var p = String(iso).slice(0, 10).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  var KK_LOGO = function (w) {
    return '<svg width="' + w + '" viewBox="0 0 300 110" xmlns="http://www.w3.org/2000/svg" style="display:block"><path class="fd-k" transform="translate(-1.2 -4.3) scale(.5955)" fill="#EFB92E" d="M42.676 45L126.676 45C160.676 45 169.443 68 164.946 100C164.444 103.574 163.807 107.037 163.026 110.367L127.079 123.205C131.761 118.234 134.505 110.252 135.946 100C138.476 82 134.881 72 120.881 72L66.881 72L64.492 89L104.492 89L101.119 113L61.119 113L57.982 135.318L28.445 146.258ZM158.712 123.88C150.749 142.831 135.948 155 111.216 155L81.216 155L83.312 140.091L110.839 133.973L98.657 153.908L158.712 123.88ZM56.473 146.055L55.216 155L27.216 155L27.571 152.478L56.473 146.055Z"/><text x="115" y="34" font-family="Archivo" font-weight="600" font-size="16" letter-spacing="15.4" fill="#ECE9E2">FITNESS</text><text x="112" y="88" font-family="Anton" font-size="58" letter-spacing="1" fill="#ECE9E2">DONNER</text></svg>';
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
