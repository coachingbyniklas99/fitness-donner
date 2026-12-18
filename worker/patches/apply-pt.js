/* Tauscht in den Kundenmails mailShell( gegen mailShellNeu( aus und haengt den Block an.
   transform(src, block) -> { src, report }. Wirft bei unerwarteten Zaehlungen. */
const FUNKTIONEN = [
  ['sendReminderMail', false], ['sendCancelMail', false], ['sendBuyerMail', false], ['sendGiftMail', false],
  ['sendCardMail', false], ['sendBookingMail', false], ['sendCardBookingsMail', false], ['sendInvoiceMail', false],
  ['sendMovedMail', false], ['sendVerfallenMail', false], ['karteMailHtml', true],
  ['sendTermineListeMail', true], ['probeBestaetigungMail', true]
];
/* Weniger Text in den Termin-Mails: [Muster, Ersatz, erwartete Anzahl]. Zaehlung wird geprueft. */
const SCHLANK = {
  sendBookingMail: [
    ["(b.card_code ? row('Karte', `${b.card_code} · eine Einheit eingelöst`) : '')", "''", 1],
    ["row('Bezahlt', b.open_cents > 0 ? fmtEur(b.open_cents) : 'bereits beglichen')", "(b.open_cents > 0 ? row('Noch zu zahlen', fmtEur(b.open_cents)) : '')", 1],
    [/<p style="margin:0 0 18px;font-size:14px;color:#9AA0AB">\s*Der Termin h&auml;ngt als Kalenderdatei[\s\S]*?<\/p>/, '', 1],
    ['${whatsappBlockHtml(b, env)}', '', 1],
    ['${moveHtml(b, env)}', '${moveHtmlSchlank(b, env)}', 1],
    [/<p style="margin:0;font-size:12px;color:#9ca3af">\s*Am Tag vor dem Termin schicke[\s\S]*?<\/p>/, '', 1]
  ],
  sendCardBookingsMail: [
    ["${row('Karte', `${card.label} · ${card.code}`)}", '', 1],
    ["${row('Eingelöst', `${bookings.length} Einheiten`)}", '', 1],
    ['${cardHowToHtml(card.code, card.expires, left, card.sessions_total, link)}', '', 1],
    [/<p style="margin:0 0 18px;font-size:14px;color:#9AA0AB">\s*Jeder Termin h&auml;ngt als eigene Kalenderdatei[\s\S]*?<\/p>/, '', 1],
    ['${whatsappBlockHtml(sorted[0], env)}', '', 1],
    ['${moveHtml(null, env)}', '${moveHtmlSchlank(null, env)}', 1],
    [/<p style="margin:0;font-size:12px;color:#9ca3af">\s*Am Tag vor jedem Termin schicke[\s\S]*?<\/p>/, '', 1]
  ],
  sendReminderMail: [
    ['${moveHtml(b, env)}', '${moveHtmlSchlank(b, env)}', 1],
    [/<p style="margin:0;font-size:12px;color:#9ca3af">\s*Diese Erinnerung geh&ouml;rt[\s\S]*?<\/p>/, '', 1]
  ],
  sendMovedMail: [
    ['${moveHtml(nb, env)}', '${moveHtmlSchlank(nb, env)}', 1],
    [/<p style="margin:0 0 18px;font-size:14px;color:#9AA0AB">\s*Die angeh&auml;ngte Kalenderdatei[\s\S]*?<\/p>/, '', 1]
  ],
  whatsappBlockHtml: [
    [/<tr><td style="padding:14px 0 0;[^"]*">\s*Neue Kurse und Early-Bird-Angebote[\s\S]*?<\/td><\/tr>/, '', 1]
  ]
};
function schlank(name, body, report) {
  for (const [muster, ersatz, soll] of SCHLANK[name] || []) {
    const n = typeof muster === 'string' ? body.split(muster).length - 1 : (body.match(new RegExp(muster.source, 'g')) || []).length;
    if (n !== soll) throw new Error(name + ': Muster ' + String(muster).slice(0, 50) + ' kommt ' + n + 'x vor (erwartet ' + soll + ')');
    body = typeof muster === 'string' ? body.split(muster).join(ersatz) : body.replace(muster, () => ersatz);
  }
  return body;
}

function transform(src, block, only) {
  const wahl = (n) => !only || only.includes(n);
  if (src.includes('MAIL-PT-GUTSCHEIN-NEU')) throw new Error('schon eingespielt');
  const report = {};
  const starts = [];
  const re = /(?:^|[;}\s])((?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\()/g;
  let m;
  while ((m = re.exec(src)) !== null) starts.push({ name: m[2], idx: m.index + m[0].indexOf(m[1]) });
  let edits = [];
  for (const [name, optional] of FUNKTIONEN.filter(([n]) => wahl(n))) {
    const hits = starts.filter((s) => s.name === name);
    if (hits.length !== 1) { if (optional && hits.length === 0) { report[name] = 'fehlt (optional)'; continue; } throw new Error(name + ': ' + hits.length + ' Treffer'); }
    const k = starts.indexOf(hits[0]);
    const a = hits[0].idx, b = k + 1 < starts.length ? starts[k + 1].idx : src.length;
    const body = src.slice(a, b);
    const n = (body.match(/(^|[^\w$.])mailShell\(/g) || []).length;
    if (n < 1) { if (optional) { report[name] = 'kein mailShell (optional)'; continue; } throw new Error(name + ': kein mailShell-Aufruf'); }
    edits.push({ a, b, body: schlank(name, body.replace(/(^|[^\w$.])mailShell\(/g, '$1mailShellNeu('), report), name, n });
    report[name] = n;
  }
  // Helfer ohne mailShell-Aufruf
  for (const name of ['whatsappBlockHtml'].filter(wahl)) {
    const hits = starts.filter((x) => x.name === name);
    if (hits.length !== 1) throw new Error(name + ': ' + hits.length + ' Treffer');
    const k = starts.indexOf(hits[0]);
    const a = hits[0].idx, b = k + 1 < starts.length ? starts[k + 1].idx : src.length;
    edits.push({ a, b, body: schlank(name, src.slice(a, b), report), name, n: 0 });
    report[name] = 'ok';
  }
  // ptAbsagenRoute: nur die Kundenmail
  const pa = src.match(/mailShell\('Termin abgesagt', inner, env\)/g);
  const k2 = wahl('ptAbsagenRoute') ? starts.findIndex((s) => s.name === 'ptAbsagenRoute') : -1;
  if (!wahl('ptAbsagenRoute')) { /* nicht gewaehlt */ } else if (k2 >= 0) {
    const a = starts[k2].idx, b = k2 + 1 < starts.length ? starts[k2 + 1].idx : src.length;
    const body = src.slice(a, b);
    const c = (body.match(/mailShell\('Termin abgesagt', inner, env\)/g) || []).length;
    if (c !== 1) throw new Error('ptAbsagenRoute: ' + c + ' Kundenmail-Aufrufe');
    edits.push({ a, b, body: body.replace("mailShell('Termin abgesagt', inner, env)", "mailShellNeu('Termin abgesagt', inner, env)"), name: 'ptAbsagenRoute', n: 1 });
    report.ptAbsagenRoute = 1;
  } else report.ptAbsagenRoute = 'fehlt';
  edits.sort((x, y) => y.a - x.a);
  for (const e of edits) src = src.slice(0, e.a) + e.body + src.slice(e.b);
  return { src: src + '\n' + block + '\n', report };
}
if (typeof module !== 'undefined') module.exports = { transform, FUNKTIONEN };
