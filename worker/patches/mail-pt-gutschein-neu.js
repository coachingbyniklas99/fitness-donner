/* ===== MAIL-PT-GUTSCHEIN-NEU: heller Rahmen fuer Personal-Training-, Gutschein- und Karten-Mails =====
   Die alten Funktionen rufen weiter mailShell(...) auf; apply-pt.js tauscht den Aufruf
   in den Kundenmails gegen mailShellNeu(...) aus. Mails an Niklas selbst bleiben dunkel. */

/** Dunkle Mail-Teile hell umfaerben. Dunkle Gutschein-Karten (mit Goldrand) bleiben unberuehrt. */
function mnHell2(html) {
  html = String(html || '');
  // 1) Geschuetzte Tabellen (Gutschein-Karte) herausnehmen: Tabelle mit #7A6220-Rand oder 548px Breite
  const schutz = [];
  let out = '', i = 0;
  const reTab = /<table\b[^>]*>/gi;
  let m;
  while ((m = reTab.exec(html)) !== null) {
    const tag = m[0];
    if (!/#7A6220|max-width:548px/i.test(tag)) continue;
    // passendes </table> per Tiefenzaehlung finden
    let depth = 1, pos = reTab.lastIndex;
    const re2 = /<table\b|<\/table>/gi;
    re2.lastIndex = pos;
    let m2, ende = -1;
    while ((m2 = re2.exec(html)) !== null) {
      if (m2[0][1] === '/') { depth--; if (depth === 0) { ende = re2.lastIndex; break; } } else depth++;
    }
    if (ende < 0) continue;
    out += hellTeil(html.slice(i, m.index));
    schutz.push(html.slice(m.index, ende));
    out += '\u0001' + (schutz.length - 1) + '\u0002';
    i = ende;
    reTab.lastIndex = ende;
  }
  out += hellTeil(html.slice(i));
  return out.replace(/\u0001(\d+)\u0002/g, (x, n) => schutz[+n]);

  function hellTeil(t) {
    return t
      .replace(/#9AA0AB|#9A9DA6|#9CA3AF/gi, '#6B6F78')
      .replace(/#C9CBD0|#C9CCD3/gi, '#3D4048')
      .replace(/#ECE9E2/gi, '#15171C')
      .replace(/#2E323B/gi, '#E6E2D8')
      .replace(/#22262F|#1B1D24|#1C1F26|#1F232B/gi, '#F7F5EF')
      .replace(/#B8860B/gi, '#B68500')
      .replace(/(^|[^-\w])color:\s*#EFB92E/gi, '$1color:#B68500');
  }
}

/** Schlanker Verschieben-Hinweis: gelber Knopf, eine Zeile darunter (b = null: Hinweis auf die Links neben den Terminen). */
function moveHtmlSchlank(b, env) {
  if (!b) return `<p style="margin:6px 0 0;font-size:13px;color:#9AA0AB">Verschieben: bis zu ${MOVE_HOURS} Stunden vor dem Termin &uuml;ber den Link neben dem Termin.</p>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 6px"><tr><td align="center" bgcolor="#EFB92E" style="background-color:#EFB92E">
      <a href="${esc(moveLink(b, env))}" style="display:block;background-color:#EFB92E;color:#15171C;font-weight:800;text-decoration:none;text-align:center;padding:16px 20px;letter-spacing:.06em;text-transform:uppercase;font-size:15px">Termin verschieben</a>
    </td></tr></table>
    <p style="margin:0 0 6px;font-size:13px;text-align:center;color:#9AA0AB">bis zu ${MOVE_HOURS} Stunden vor dem Termin</p>`;
}

/** Heller Rahmen mit derselben Signatur wie mailShell. */
function mailShellNeu(headline, inner, env, vorschau, opt) {
  const cfg = config(env);
  const host = cfg.siteOrigin.replace('https://', '');
  const F = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";
  const fragen = opt && opt.ohneFragen ? '' : `Fragen? Ruf an oder antworte auf diese Mail: <a href="tel:+491776311404" style="color:#15171C;font-weight:700;text-decoration:none">${esc(cfg.ownerPhone)}</a><br>`;
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(headline)}</title>
</head>
<body style="margin:0;padding:0;background-color:#ECEAE3;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px">${esc(vorschau || headline)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ECEAE3">
  <tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;${F};color:#15171C;font-size:16px;line-height:1.55">
      <tr><td style="padding:0;background-color:#15171C"><img src="${cfg.siteOrigin}/mail/kopf.jpg" width="600" alt="Fitness Donner" style="display:block;width:100%;height:auto;border:0;background-color:#15171C;color:#ECE9E2;font-size:26px;font-weight:800"></td></tr>
      <tr><td style="padding:28px 28px 8px;color:#15171C">
        <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;font-weight:800;color:#15171C">${headline}</h1>
        ${mnHell2(inner)}
      </td></tr>
      <tr><td style="padding:18px 28px 0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E6E2D8"><tr><td style="font-size:0;line-height:0">&nbsp;</td></tr></table>
      </td></tr>
      <tr><td style="padding:14px 28px 26px;font-size:12.5px;line-height:1.7;color:#6B6F78">
        ${fragen}
        ${esc(cfg.ownerName)} &middot; <a href="${cfg.siteOrigin}" style="color:#6B6F78">${esc(host)}</a> &middot;
        <a href="${cfg.siteOrigin}/buchungsbedingungen.html" style="color:#6B6F78">Buchungsbedingungen</a> &middot;
        <a href="${cfg.siteOrigin}/impressum.html" style="color:#6B6F78">Impressum</a> &middot;
        <a href="${cfg.siteOrigin}/datenschutz.html" style="color:#6B6F78">Datenschutz</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}
/* ===== /MAIL-PT-GUTSCHEIN-NEU ===== */
