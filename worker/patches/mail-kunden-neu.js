/* ================================================================== */
/* Neues Mail-Design fuer die uebrigen Kurs-Mails an KUNDEN             */
/* MAIL-KUNDEN-HOOK. Setzt mail-neu-block.js (mnShell) voraus.          */
/* Nur Anbieterin Niklas; alle anderen behalten das alte Layout (*Alt). */
/* Betroffen: Erinnerung, Kurs faellt aus, Erstattung veranlasst,       */
/* Warteliste, Platz frei (Nachruecken), Absage mit Kurskarte.          */
/* ================================================================== */

/** Heller Kasten mit goldenem Rand. zeilen = fertiges HTML (Zeilen aus mnZeile / eigene Divs). */
function mnKasten(zeilen) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F5EF;border-left:5px solid #EFB92E">
      <tr><td style="padding:18px 20px">${zeilen}</td></tr>
    </table>`;
}

/** Zeile Beschriftung + Wert im Kasten. */
function mnZeile(label, wert) {
  return `<div style="font-size:15px;line-height:1.5;color:#3D4048;margin-top:6px"><span style="color:#6B6F78">${label}</span> &middot; ${wert}</div>`;
}

/** Termin gross (Datum und Uhrzeit), darunter Kurs und Ort. */
function mnTermin(kurs, datum, start, ende) {
  return `<div style="font-size:22px;font-weight:800;line-height:1.3;color:#15171C">${esc(kursDatumLang(datum))}</div>
        <div style="font-size:18px;font-weight:700;line-height:1.3;color:#15171C;margin-top:2px">${esc(start)}${ende ? '&ndash;' + esc(ende) : ''} Uhr</div>
        <div style="font-size:17px;font-weight:700;margin-top:10px;color:#15171C">${esc(kurs.titel)}</div>
        <div style="font-size:15px;line-height:1.45;color:#3D4048;margin-top:4px">${esc(kurs.ort)}${kurs.adresse ? '<br>' + esc(kurs.adresse) : ''}</div>`;
}

/** Zweiter, heller Button unter dem gelben (mnShell kennt nur einen Button). */
function mnButton2(text, href) {
  return `<a href="${esc(href)}" style="display:block;border:2px solid #15171C;color:#15171C;text-decoration:none;font-weight:800;font-size:15px;letter-spacing:.5px;padding:13px 20px;text-transform:uppercase">${esc(text)}</a>`;
}

const MN_KLEINPS = 'margin:0;font-size:12px;line-height:1.55;color:#6B6F78';

/** Erinnerung am Vortag. */
async function kursMailErinnerung(env, p, kurs, t, seat, o) {
  if (p.id !== 'niklas') return kursMailErinnerungAlt(env, p, kurs, t, seat, o);
  const vor = esc(firstName(seat.name));
  const karte = !!(o && o.art === 'kartebuchung');
  const box = mnKasten(`${mnTermin(kurs, t.datum, t.start, t.ende)}
        <div style="font-size:14px;line-height:1.5;color:#6B6F78;margin-top:12px;border-top:1px solid #E6E2D8;padding-top:10px">Mitbringen: Hallenschuhe, Handtuch, Trinkflasche<br>Bitte sei etwa 10 Minuten vorher da.</div>`);
  const hinweise = !o ? 'Wir sehen uns morgen!'
    : karte ? `<b>Kannst du nicht?</b> Bis ${KARTE_ABSAGE_H} Stunden vor Beginn sagst du kostenlos über &bdquo;Termin verwalten&ldquo; ab, die Einheit wird deiner Karte gutgeschrieben. Kurzfristiger geht es im Mitgliederbereich gegen ${fmtEur(KARTE_GEBUEHR_CENTS)} Gebühr, die Einheit wird dann ebenfalls gutgeschrieben.`
    : '<b>Kannst du nicht?</b> Gib deinen Platz über &bdquo;Termin verwalten&ldquo; frei, dann kann jemand von der Warteliste nachrücken. Eine Erstattung gibt es dafür nicht.';
  const html = mnShell(env, {
    kicker: 'MORGEN IST KURS',
    titel: `Bis morgen, ${vor}!`,
    intro: 'Kurze Erinnerung an deinen Kurs. Ich freue mich auf dich.',
    box,
    button: o ? { text: 'Termin verwalten', href: kursLink(p, o) } : null,
    hinweise,
    klein: `<p style="${MN_KLEINPS}">Diese Erinnerung gehört zu deiner Kursbuchung. Magst du keine Erinnerungen, antworte kurz auf diese Mail.</p>`,
    vorschau: `${kurs.titel} · morgen ${t.start} Uhr`,
  });
  await kursSendMail(env, p, { to: seat.email, subject: `Morgen ${t.start} Uhr: ${kurs.titel}`, html });
}

/** Kurs faellt aus (mit Ersatztermin oder Erstattung). */
async function kursMailAbsage(env, p, kurs, o, datum, absage, ersatzTermin) {
  if (p.id !== 'niklas') return kursMailAbsageAlt(env, p, kurs, o, datum, absage, ersatzTermin);
  const t = kursTerminAm(kurs, datum) || { datum, start: kurs.start };
  const link = kursLink(p, o);
  const ersatz = absage.modus === 'ersatz' && ersatzTermin;
  const vor = esc(firstName(o.kunde.name));
  const mitGeld = (o.preis_cents || 0) > 0 && o.art !== 'kartebuchung' && o.art !== 'inklusiv';   // nur bezahlte Plaetze werden erstattet
  const mitKarte = o.art === 'kartebuchung';
  const grund = absage.grund ? `<div style="font-size:15px;line-height:1.5;color:#3D4048;margin-top:12px;border-top:1px solid #E6E2D8;padding-top:10px">${esc(absage.grund)}</div>` : '';
  const box = ersatz
    ? mnKasten(`<div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#6B6F78">ENTFÄLLT</div>
        <div style="font-size:16px;line-height:1.4;color:#6B6F78;text-decoration:line-through;margin-top:2px">${esc(kursDatumLang(datum))} &middot; ${esc(t.start)} Uhr</div>
        <div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#B68500;margin-top:14px">DEIN ERSATZTERMIN</div>
        ${mnTermin(kurs, ersatzTermin.datum, ersatzTermin.start, ersatzTermin.ende)}${grund}`)
    : mnKasten(`<div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#6B6F78">ENTFÄLLT</div>
        <div style="font-size:20px;font-weight:800;line-height:1.3;color:#15171C;margin-top:2px">${esc(kursDatumLang(datum))} &middot; ${esc(t.start)} Uhr</div>
        <div style="font-size:17px;font-weight:700;margin-top:8px;color:#15171C">${esc(kurs.titel)}</div>${grund}`);
  const html = mnShell(env, {
    kicker: 'KURS FÄLLT AUS',
    titel: ersatz ? `Ich habe dir einen Ersatztermin reserviert, ${vor}.` : `Der Kurs fällt leider aus, ${vor}.`,
    intro: ersatz
      ? `Der Kurs ${esc(kurs.titel)} am ${esc(kursDatumLang(datum))} muss ausfallen.`
      : `Der Kurs ${esc(kurs.titel)} am ${esc(kursDatumLang(datum))} um ${esc(t.start)} Uhr muss ausfallen. Es tut mir leid.`,
    box,
    button: ersatz ? { text: 'Ersatztermin passt', href: `${link}&aktion=ersatz&d=${datum}` } : null,
    zusatz: ersatz
      ? `${mitGeld ? `<div style="margin-top:2px">${mnButton2('Lieber Geld zurück', `${link}&aktion=erstattung&d=${datum}`)}</div>` : ''}<div style="margin-top:12px">Meldest du dich nicht, bleibt dein Platz am Ersatztermin für dich reserviert.</div>`
      : '',
    hinweise: ersatz
      ? (mitGeld ? 'Passt dir der Ersatztermin nicht, kannst du stattdessen die Erstattung für diesen Termin wählen &ndash; bis zum Beginn des Ersatztermins.'
        : mitKarte ? 'Deine Einheit ist auf den Ersatztermin übertragen, es wird nichts zusätzlich abgebucht. Passt er dir nicht, gib den Platz über &bdquo;Termin verwalten&ldquo; frei, die Einheit wird deiner Karte gutgeschrieben.'
        : 'Passt dir der Ersatztermin nicht, melde dich kurz bei mir.')
      : mitGeld
        ? `<b>Du musst nichts tun.</b> Den Anteil für diesen Termin bekommst du zurück${o.gutschein && o.gutschein.cents ? ' &ndash; was mit Gutschein bezahlt war, geht zurück auf den Gutschein' : ''}. Sobald die Erstattung veranlasst ist, bekommst du eine Bestätigung.`
        : mitKarte ? '<b>Du musst nichts tun.</b> Die Einheit ist wieder auf deiner Karte gutgeschrieben, du kannst sie für einen anderen Kurs nutzen.'
        : '<b>Du musst nichts tun.</b> Dieser Termin wird dir nicht berechnet.',
    vorschau: `${kurs.titel} am ${fmtDate(datum)} fällt aus`,
  });
  await kursSendMail(env, p, {
    to: o.kunde.email,
    subject: `Kurs am ${fmtDate(datum)} fällt aus – ${ersatz ? 'Ersatztermin für dich' : 'Erstattung'}`,
    html,
  });
}

/** Erstattung ist veranlasst. */
async function kursMailErstattet(env, p, kurs, o, e) {
  if (p.id !== 'niklas') return kursMailErstattetAlt(env, p, kurs, o, e);
  const vor = esc(firstName(o.kunde.name));
  const kachel = (gross, klein) => `<td align="center" style="background-color:#F7F5EF;padding:14px 8px"><div style="font-size:22px;font-weight:800;color:#15171C;line-height:1.2">${gross}</div><div style="font-size:12px;color:#6B6F78">${klein}</div></td>`;
  const kacheln = []
    .concat(e.cents_bar ? [kachel(fmtEur(e.cents_bar), 'zurück aufs Zahlungsmittel')] : [])
    .concat(e.cents_gutschein ? [kachel(fmtEur(e.cents_gutschein), `zurück auf Gutschein ${esc(o.gutschein ? o.gutschein.code : '')}`)] : []);
  const box = `<table role="presentation" width="100%" cellpadding="0" cellspacing="6" border="0"><tr>${kacheln.join('')}</tr></table>
    <div style="font-size:13px;line-height:1.5;color:#6B6F78;margin-top:6px">${esc(kurs.titel)} &middot; ${esc(kursDatumLang(e.datum))}</div>`;
  const html = mnShell(env, {
    kicker: 'ERSTATTUNG',
    titel: `Deine Erstattung ist veranlasst, ${vor}.`,
    intro: `Für den ausgefallenen Termin am ${esc(kursDatumLang(e.datum))} bekommst du dein Geld zurück.`,
    box,
    hinweise: 'Je nach Bank dauert die Gutschrift ein paar Tage.',
    vorschau: `Erstattung für ${kurs.titel} am ${fmtDate(e.datum)}`,
  });
  await kursSendMail(env, p, { to: o.kunde.email, subject: `Erstattung für ${kurs.titel} am ${fmtDate(e.datum)}`, html });
}

/** Bestaetigung: Warteliste. */
async function kursMailWarteliste(env, p, kurs, t, w) {
  if (p.id !== 'niklas') return kursMailWartelisteAlt(env, p, kurs, t, w);
  const vor = esc(firstName(w.name));
  const austragen = `${p.site}/kurs-buchung.html?p=${esc(p.id)}&amp;w=${esc(w.token)}`;
  const html = mnShell(env, {
    kicker: 'WARTELISTE',
    titel: `Du stehst auf der Warteliste, ${vor}.`,
    intro: 'Sobald ein Platz frei wird, bekommst du sofort eine Mail und kannst ihn buchen.',
    box: mnKasten(mnTermin(kurs, t.datum, t.start, t.ende)),
    hinweise: `${esc(KURS_TEXTE.warteliste_info)}<br>Doch kein Interesse mehr? <a href="${austragen}" style="color:#15171C;font-weight:700">Von der Warteliste austragen</a>`,
    vorschau: `Warteliste: ${kurs.titel} am ${fmtDate(t.datum)}`,
  });
  await kursSendMail(env, p, { to: w.email, subject: `Warteliste: ${kurs.titel} am ${fmtDate(t.datum)}`, html });
}

/** Platz frei: Nachruecken von der Warteliste. */
async function kursMailAngebot(env, p, kurs, t, w, preisCents) {
  if (p.id !== 'niklas') return kursMailAngebotAlt(env, p, kurs, t, w, preisCents);
  const link = `${p.site}/kurs-buchen.html?p=${encodeURIComponent(p.id)}&k=${encodeURIComponent(kurs.id)}&d=${encodeURIComponent(t.datum)}&angebot=${encodeURIComponent(w.token)}`;
  const bis = new Date(w.angebot_bis);
  const bisText = berlinStamp(bis).slice(0, -7) + ' Uhr';
  const vor = esc(firstName(w.name));
  const box = mnKasten(`<div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#B68500">FÜR DICH RESERVIERT BIS</div>
        <div style="font-size:20px;font-weight:800;line-height:1.3;color:#15171C;margin:2px 0 14px">${esc(bisText)}</div>
        ${mnTermin(kurs, t.datum, t.start, t.ende)}`);
  const html = mnShell(env, {
    kicker: 'PLATZ FREI',
    titel: `Ein Platz ist frei geworden, ${vor}!`,
    intro: `Bei ${esc(kurs.titel)} ist ein Platz frei. Ich halte ihn für dich, bis du ihn gebucht hast oder die Frist abläuft.`,
    box,
    button: { text: `Platz buchen · ${fmtEur(preisCents)}`, href: link },
    zusatz: 'Danach geht der Platz an die nächste Person auf der Warteliste.',
    hinweise: 'Du willst doch nicht? Dann musst du nichts tun. Nach Ablauf der Frist wird der Platz automatisch weitergegeben.',
    vorschau: `Platz frei: ${kurs.titel} am ${fmtDate(t.datum)}, reserviert bis ${bisText}`,
  });
  await kursSendMail(env, p, {
    to: w.email,
    subject: `Platz frei: ${kurs.titel} am ${fmtDate(t.datum)} – bis ${berlinStamp(bis).slice(0, -7)} Uhr sichern`,
    html,
  });
}

/** Absage mit Kurskarte: Einheit gutgeschrieben, mit Gebuehr gutgeschrieben oder verfallen. */
async function kursMailKarteAbsage(env, p, card, g, mitGutschrift) {
  if (p.id !== 'niklas') return kursMailKarteAbsageAlt(env, p, card, g, mitGutschrift);
  const st = kursKarteStand(card);
  const vor = esc(firstName(card.kunde.name));
  const status = mitGutschrift ? 'Einheit gutgeschrieben' : 'Einheit verfallen';
  const text = mitGutschrift
    ? (g.gebuehr_cents
      ? `Du hast kurzfristig abgesagt und die Gebühr von ${fmtEur(g.gebuehr_cents)} bezahlt. Die Einheit steht wieder auf deiner Karte.`
      : 'Du hast rechtzeitig abgesagt, die Einheit steht wieder auf deiner Karte.')
    : `Die Absage kam weniger als ${KARTE_ABSAGE_H} Stunden vor Kursbeginn, deshalb verfällt die Einheit.`;
  const kachel = (gross, klein) => `<td align="center" style="background-color:#F7F5EF;padding:12px 4px"><div style="font-size:19px;font-weight:800;color:#15171C;line-height:1.2">${gross}</div><div style="font-size:12px;color:#6B6F78">${klein}</div></td>`;
  const box = `${mnKasten(`<div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#6B6F78">FREIGEGEBEN</div>
        <div style="font-size:20px;font-weight:800;line-height:1.3;color:#15171C;margin-top:2px">${esc(kursDatumLang(g.datum))} &middot; ${esc(g.start)} Uhr</div>
        <div style="font-size:17px;font-weight:700;margin-top:8px;color:#15171C">${esc(g.kurs_titel)}</div>
        <div style="font-size:15px;line-height:1.5;color:#3D4048;margin-top:10px;border-top:1px solid #E6E2D8;padding-top:10px"><b>${status}.</b> ${text}</div>`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="6" border="0" style="margin-top:4px">
      <tr>${kachel(String(st.frei), 'Einheiten frei')}${kachel(String(st.gesamt), 'Einheiten gesamt')}${kachel(fmtDate(card.bis), 'gültig bis')}</tr>
    </table>`;
  const html = mnShell(env, {
    kicker: 'PLATZ FREIGEGEBEN',
    titel: `Dein Platz ist freigegeben, ${vor}.`,
    intro: mitGutschrift ? 'Deine Absage ist angekommen.' : 'Deine Absage ist angekommen, aber leider zu kurzfristig.',
    box,
    button: { text: 'Neuen Kurs buchen', href: kursPortalLink(p, card) },
    hinweise: mitGutschrift
      ? `<b>Absagen:</b> bis ${KARTE_ABSAGE_H} Stunden vor Kursbeginn kostenlos. Kurzfristiger geht es im Mitgliederbereich gegen ${fmtEur(KARTE_GEBUEHR_CENTS)} Gebühr, die Einheit wird dann trotzdem gutgeschrieben.`
      : 'Wenn es einen besonderen Grund gibt, schreib mir kurz, dann finden wir eine Lösung.',
    vorschau: `${g.kurs_titel} · ${status}`,
  });
  await kursSendMail(env, p, {
    to: card.kunde.email,
    subject: mitGutschrift ? 'Platz freigegeben – Einheit gutgeschrieben' : 'Platz freigegeben – Einheit verfallen',
    html,
  });
}
