/* ================================================================== */
/* Neues Mail-Design (hell, Kopfbild mit Logo) – MAIL-NEU-HOOK         */
/* Gilt zunaechst fuer Kursbestaetigung und Kurskarte (Anbieterin Niklas). */
/* Alle anderen Mails und Anbieterinnen behalten das bisherige Layout.   */
/* ================================================================== */

/** Alte, dunkle Bausteine (Regeln, Widerruf) fuer den hellen Hintergrund umfaerben. */
function mnHell(html) {
  return String(html || '')
    .replace(/#9AA0AB/gi, '#6B6F78')
    .replace(/#ECE9E2/gi, '#15171C')
    .replace(/#2E323B/gi, '#E6E2D8');
}

/**
 * Heller Mail-Rahmen. m = { kicker, titel, intro, box, button: {text, href}, zusatz, hinweise, klein, vorschau }
 * Alles in m ausser kicker/titel/intro/button.text ist fertiges HTML (dort selbst escapen).
 */
function mnShell(env, m) {
  const cfg = config(env);
  const host = cfg.siteOrigin.replace('https://', '');
  const F = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif";
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(m.vorschau || 'Fitness Donner')}</title>
</head>
<body style="margin:0;padding:0;background-color:#ECEAE3;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px">${esc(m.vorschau || m.titel)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ECEAE3">
  <tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFFFF;${F};color:#15171C;font-size:16px;line-height:1.5">
      <tr><td style="padding:0;background-color:#15171C"><img src="${cfg.siteOrigin}/mail/kopf.jpg" width="600" alt="Fitness Donner" style="display:block;width:100%;height:auto;border:0;background-color:#15171C;color:#ECE9E2;font-size:26px;font-weight:800"></td></tr>
      <tr><td style="padding:28px 28px 6px">
        <div style="font-size:13px;font-weight:700;color:#B68500;letter-spacing:1px">${esc(m.kicker)}</div>
        <div style="font-size:28px;font-weight:800;line-height:1.2;margin:6px 0 10px;color:#15171C">${m.titel}</div>
        <div style="font-size:16px;line-height:1.5;color:#3D4048">${m.intro}</div>
      </td></tr>
      <tr><td style="padding:14px 28px 4px">${m.box}</td></tr>
      <tr><td align="center" style="padding:22px 28px 4px">
        ${m.button ? `<a href="${esc(m.button.href)}" style="display:block;background-color:#EFB92E;color:#15171C;text-decoration:none;font-weight:800;font-size:16px;letter-spacing:.5px;padding:16px 20px;text-transform:uppercase">${esc(m.button.text)}</a>` : ''}
        ${m.zusatz ? `<div style="font-size:13px;line-height:1.5;color:#6B6F78;margin-top:10px">${m.zusatz}</div>` : ''}
      </td></tr>
      <tr><td style="padding:18px 28px 4px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E6E2D8">
          <tr><td style="padding:16px 0 0;font-size:14px;line-height:1.6;color:#3D4048">${m.hinweise}</td></tr>
        </table>
      </td></tr>
      ${m.klein ? `<tr><td style="padding:14px 28px 0"><div style="background-color:#F7F5EF;padding:12px 14px">${m.klein}</div></td></tr>` : ''}
      <tr><td style="padding:16px 28px 26px;font-size:12.5px;line-height:1.7;color:#6B6F78">
        Fragen? Ruf an oder antworte auf diese Mail: <a href="tel:+491776311404" style="color:#15171C;font-weight:700;text-decoration:none">${esc(cfg.ownerPhone)}</a><br>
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

/** Anhaenge mit den festen PDFs (liegen auf der Webseite unter /pdf): Kursregeln immer, Widerrufsbelehrung wo ein Widerrufsrecht besteht. */
function mnPdfs(env, o, mitWiderruf) {
  const cfg = config(env);
  const liste = [{ path: `${cfg.siteOrigin}/pdf/Kursregeln-Fitness-Donner.pdf`, filename: 'Kursregeln Fitness Donner.pdf' }];
  if (mitWiderruf && !o.widerruf_ausgeschlossen) liste.push({ path: `${cfg.siteOrigin}/pdf/Widerrufsbelehrung-Fitness-Donner.pdf`, filename: 'Widerrufsbelehrung Fitness Donner.pdf' });
  return liste;
}

/** Kleingedrucktes: nur noch der Hinweis auf die PDF-Anhaenge; bei Kursen mit festen Terminen (kein Widerrufsrecht) bleibt der kurze Hinweis dazu in der Mail. */
function mnKlein(env, p, o, mitWiderruf) {
  const ps = 'margin:0;font-size:12px;line-height:1.55;color:#6B6F78';
  const pdf = mitWiderruf && !o.widerruf_ausgeschlossen ? 'die Kursregeln und die Widerrufsbelehrung mit Muster-Widerrufsformular' : 'die Kursregeln';
  const kopf = `<p style="${ps}"><b style="color:#15171C">Im Anhang (PDF):</b> ${pdf}. Bitte bewahre sie auf.</p>`;
  const widerruf = mitWiderruf && o.widerruf_ausgeschlossen ? mnHell(kursWiderrufHtml(env, p, o)).replace(/margin-top:(10|26)px/g, 'margin-top:8px') : '';
  return kopf + widerruf;
}

async function kursMailBestaetigung(env, p, kurs, o) {
  if (p.id !== 'niklas') return kursMailBestaetigungAlt(env, p, kurs, o);
  const termine = kursTermineDerBestellung(kurs, o);
  const karte = o.art === 'karte5' || o.art === 'karte10';
  const vor = esc(firstName(o.kunde.name));
  const viele = termine.length > 1;
  const bezahlt = o.art === 'kartebuchung' ? `Bezahlt mit Karte ${esc(o.karte_code)}`
    : o.art === 'inklusiv' ? 'Inklusive (Personal-Training-Karte)'
    : o.offen_cents > 0 ? `${esc(o.label || KURS_LABEL[o.art] || o.art)} &middot; ${fmtEur(o.offen_cents)} bezahlt`
    : `${esc(o.label || KURS_LABEL[o.art] || o.art)} &middot; bereits beglichen`;
  const zeilen = termine.map((t) => `<tr>
        <td style="padding:2px 0;font-size:${viele ? 16 : 22}px;font-weight:800;line-height:1.3;color:#15171C">${esc(kursDatumLang(t.datum))} &middot; ${esc(t.start)}${t.ende ? '&ndash;' + esc(t.ende) : ''} Uhr</td>
        <td align="right" style="padding:2px 0 2px 10px;font-size:12px;white-space:nowrap"><a href="${esc(kursGoogleLink(p, kurs, t))}" style="color:#6B6F78">+ Google</a></td>
      </tr>`).join('');
  const box = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F5EF;border-left:5px solid #EFB92E">
      <tr><td style="padding:18px 20px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${zeilen}</table>
        <div style="font-size:17px;font-weight:700;margin-top:10px;color:#15171C">${esc(kurs.titel)}</div>
        <div style="font-size:15px;line-height:1.45;color:#3D4048;margin-top:4px">${esc(kurs.ort)}${kurs.adresse ? '<br>' + esc(kurs.adresse) : ''}</div>
        <div style="font-size:14px;line-height:1.5;color:#6B6F78;margin-top:12px;border-top:1px solid #E6E2D8;padding-top:10px">${bezahlt}${o.gutschein && o.gutschein.cents ? `<br>Gutschein ${esc(o.gutschein.code)} &middot; ${fmtEur(o.gutschein.cents)} angerechnet` : ''}${karte ? `<br>Karte gültig bis ${fmtDate(o.gueltig_bis)}` : ''}</div>
      </td></tr>
    </table>`;
  const absage = o.art === 'kartebuchung'
    ? `<b>Absagen:</b> bis ${KARTE_ABSAGE_H} Stunden vor Beginn kostenlos über &bdquo;Termin verwalten&ldquo;, die Einheit wird deiner Karte gutgeschrieben.<br><b>Kurzfristiger:</b> im Mitgliederbereich gegen ${fmtEur(KARTE_GEBUEHR_CENTS)} Gebühr, die Einheit wird trotzdem gutgeschrieben.`
    : `<b>Kannst du nicht?</b> Gib deinen Platz über &bdquo;Termin verwalten&ldquo; frei. Eine Erstattung gibt es dafür nicht, aber jemand von der Warteliste freut sich.`;
  const html = mnShell(env, {
    kicker: 'KURS GEBUCHT',
    titel: viele ? `Deine ${termine.length} Termine stehen, ${vor}.` : `Du bist dabei, ${vor}.`,
    intro: viele ? 'Deine Plätze sind reserviert.' : 'Dein Platz ist reserviert.',
    box,
    button: { text: 'Termin verwalten', href: kursLink(p, o) },
    zusatz: 'Die Kalenderdatei hängt an dieser Mail: einmal antippen, dann steht der Termin im Kalender.',
    hinweise: `${absage}<br><b>Am Vortag</b> bekommst du eine kurze Erinnerung.`,
    klein: mnKlein(env, p, o, o.art !== 'kartebuchung'),
    vorschau: `${kurs.titel} · ${kursDatumLang(termine[0].datum)} ${termine[0].start} Uhr`,
  });
  await kursSendMail(env, p, {
    to: o.kunde.email,
    subject: `Kurs bestätigt: ${kurs.titel} (${termine.length > 1 ? termine.length + ' Termine ab ' + fmtDate(termine[0].datum) : fmtDate(termine[0].datum)})`,
    html,
    attachments: [kursIcs(env, p, kurs, termine, o.id)].concat(mnPdfs(env, o, o.art !== 'kartebuchung')),
  });
}

async function kursMailKarte(env, p, o, card) {
  if (p.id !== 'niklas') return kursMailKarteAlt(env, p, o, card);
  const vor = esc(firstName(o.kunde.name));
  const kachel = (gross, klein) => `<td align="center" style="background-color:#F7F5EF;padding:12px 4px"><div style="font-size:19px;font-weight:800;color:#15171C;line-height:1.2">${gross}</div><div style="font-size:12px;color:#6B6F78">${klein}</div></td>`;
  const box = `<table role="presentation" width="100%" cellpadding="0" cellspacing="6" border="0">
      <tr>${kachel(String(card.anzahl), 'Einheiten')}${kachel(fmtDate(card.bis), 'gültig bis')}${kachel(o.offen_cents > 0 ? fmtEur(o.offen_cents) : 'beglichen', 'bezahlt')}</tr>
    </table>
    <div style="font-size:13px;line-height:1.5;color:#6B6F78;margin-top:6px">Karte ${esc(card.code)}${o.gutschein && o.gutschein.cents ? ` &middot; Gutschein ${esc(o.gutschein.code)} &middot; ${fmtEur(o.gutschein.cents)} angerechnet` : ''}</div>`;
  const html = mnShell(env, {
    kicker: 'KURSKARTE',
    titel: `Deine ${esc(o.label)} ist da, ${vor}.`,
    intro: 'Du buchst Kurse frei nach Wahl, ohne feste Termine. Das geht im Mitgliederbereich: Melde dich dort mit deiner E-Mail-Adresse an.',
    box,
    button: { text: 'Zum Mitgliederbereich', href: kursPortalLink(p, card) },
    zusatz: 'Bewahre diese Mail auf. Die Kartennummer brauchst du, wenn du uns wegen deiner Karte schreibst.',
    hinweise: `<b>Absagen:</b> bis ${KARTE_ABSAGE_H} Stunden vor Kursbeginn kostenlos, die Einheit wird deiner Karte gutgeschrieben.<br><b>Kurzfristiger:</b> im Mitgliederbereich gegen ${fmtEur(KARTE_GEBUEHR_CENTS)} Gebühr, die Einheit wird trotzdem gutgeschrieben.<br><b>Als App aufs Handy:</b> Nach dem Anmelden zeigt dir der Mitgliederbereich, wie du ihn auf den Startbildschirm legst.`,
    klein: mnKlein(env, p, o, true),
    vorschau: `${o.label} · Code ${card.code}`,
  });
  await kursSendMail(env, p, {
    to: o.kunde.email,
    subject: `Deine ${o.label} – Code ${card.code}`,
    html,
    attachments: mnPdfs(env, o, true),
  });
}
