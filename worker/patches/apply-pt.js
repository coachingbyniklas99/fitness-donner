/* Tauscht in den Kundenmails mailShell( gegen mailShellNeu( aus und haengt den Block an.
   transform(src, block) -> { src, report }. Wirft bei unerwarteten Zaehlungen. */
const FUNKTIONEN = [
  ['sendReminderMail', false], ['sendCancelMail', false], ['sendBuyerMail', false], ['sendGiftMail', false],
  ['sendCardMail', false], ['sendBookingMail', false], ['sendCardBookingsMail', false], ['sendInvoiceMail', false],
  ['sendMovedMail', false], ['sendVerfallenMail', false], ['karteMailHtml', true],
  ['sendTermineListeMail', true], ['probeBestaetigungMail', true]
];
function transform(src, block) {
  if (src.includes('MAIL-PT-GUTSCHEIN-NEU')) throw new Error('schon eingespielt');
  const report = {};
  const starts = [];
  const re = /(?:^|[;}\s])((?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\()/g;
  let m;
  while ((m = re.exec(src)) !== null) starts.push({ name: m[2], idx: m.index + m[0].indexOf(m[1]) });
  let edits = [];
  for (const [name, optional] of FUNKTIONEN) {
    const hits = starts.filter((s) => s.name === name);
    if (hits.length !== 1) { if (optional && hits.length === 0) { report[name] = 'fehlt (optional)'; continue; } throw new Error(name + ': ' + hits.length + ' Treffer'); }
    const k = starts.indexOf(hits[0]);
    const a = hits[0].idx, b = k + 1 < starts.length ? starts[k + 1].idx : src.length;
    const body = src.slice(a, b);
    const n = (body.match(/(^|[^\w$.])mailShell\(/g) || []).length;
    if (n < 1) { if (optional) { report[name] = 'kein mailShell (optional)'; continue; } throw new Error(name + ': kein mailShell-Aufruf'); }
    edits.push({ a, b, body: body.replace(/(^|[^\w$.])mailShell\(/g, '$1mailShellNeu('), name, n });
    report[name] = n;
  }
  // ptAbsagenRoute: nur die Kundenmail
  const pa = src.match(/mailShell\('Termin abgesagt', inner, env\)/g);
  const k2 = starts.findIndex((s) => s.name === 'ptAbsagenRoute');
  if (k2 >= 0) {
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
