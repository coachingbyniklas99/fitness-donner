/* ================================================================== */
/* Bestaetigung an Kunden: Erstattungswunsch angekommen               */
/* MAIL-ERSTATTUNG-HOOK. Setzt mail-neu-block.js und mail-kunden-neu.js voraus. */
/* Aufruf in kursAktion direkt nach der Mail an die Anbieterin.        */
/* ================================================================== */
async function kursMailErstattungBestaetigung(env, p, kurs, o, e) {
  if (p.id !== 'niklas') return;
  const vor = esc(firstName(o.kunde.name));
  const kachel = (gross, klein) => `<td align="center" style="background-color:#F7F5EF;padding:14px 8px"><div style="font-size:22px;font-weight:800;color:#15171C;line-height:1.2">${gross}</div><div style="font-size:12px;color:#6B6F78">${klein}</div></td>`;
  const kacheln = []
    .concat(e.cents_bar ? [kachel(fmtEur(e.cents_bar), 'zurück aufs Zahlungsmittel')] : [])
    .concat(e.cents_gutschein ? [kachel(fmtEur(e.cents_gutschein), `zurück auf Gutschein ${esc(o.gutschein ? o.gutschein.code : '')}`)] : []);
  const box = `${kacheln.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="6" border="0"><tr>${kacheln.join('')}</tr></table>` : ''}
    <div style="font-size:13px;line-height:1.5;color:#6B6F78;margin-top:6px">${esc(kurs.titel)} &middot; ausgefallener Termin am ${esc(kursDatumLang(e.datum))}</div>`;
  const html = mnShell(env, {
    kicker: 'ERSTATTUNG ANGEFORDERT',
    titel: `Dein Wunsch ist angekommen, ${vor}.`,
    intro: 'Du hast statt des Ersatztermins die Erstattung gewählt. Ich veranlasse sie so bald wie möglich.',
    box,
    hinweise: 'Sobald die Erstattung veranlasst ist, bekommst du eine zweite Mail. Je nach Bank dauert die Gutschrift danach noch ein paar Tage. Dein Platz am Ersatztermin ist freigegeben.',
    vorschau: `Erstattung für ${kurs.titel} am ${fmtDate(e.datum)} angefordert`,
  });
  await kursSendMail(env, p, { to: o.kunde.email, subject: `Erstattung angefordert: ${kurs.titel} am ${fmtDate(e.datum)}`, html });
}
