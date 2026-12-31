/* Tests für GUTSCHEIN-TERMIN-HOOK: Wertgutschein in der Verwaltung einlösen und Termin eintragen.
   Start: node worker/test/gutschein-einloesen.test.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
const quelle = new URL('../gutscheine/worker.js', import.meta.url);
writeFileSync('/tmp/worker-gs-test.mjs', readFileSync(quelle));
const worker = (await import('/tmp/worker-gs-test.mjs?' + Date.now())).default;

class KV {
  constructor() { this.m = new Map(); }
  async get(k, t) { if (!this.m.has(k)) return null; const v = this.m.get(k); return (t === 'json' || (t && t.type === 'json')) ? JSON.parse(v) : v; }
  async put(k, v) { this.m.set(k, typeof v === 'string' ? v : JSON.stringify(v)); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = '' } = {}) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
}
let kv, env, mails;
const ctx = { waitUntil: (p) => p };
globalThis.fetch = async (url, opts) => {
  if (String(url).includes('api.resend.com')) { mails.push(JSON.parse(opts.body)); return new Response('{"id":"m"}', { status: 200 }); }
  return new Response('x', { status: 404 });
};
let token;
async function admin(path, body) {
  const r = await worker.fetch(new Request('https://api.test/api/admin/' + path, {
    method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Origin: 'https://fitnessdonner.de', Authorization: 'Bearer ' + token },
    body: body ? JSON.stringify(body) : undefined,
  }), env, ctx);
  return { status: r.status, d: await r.json() };
}
const tag = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
async function neu(betrag) {
  kv = new KV(); mails = [];
  env = { VOUCHERS: kv, ADMIN_PASSWORT: 'test', RESEND_API_KEY: 're_test', SITE_ORIGIN: 'https://fitnessdonner.de', OWNER_EMAIL: 'info@fitnessdonner.de' };
  token = (await admin('login', { passwort: 'test' })).d.token;
  await kv.put('voucher:FD-TEST', { code: 'FD-TEST', token: 't', amount_cents: betrag, redeemed_cents: 0, buyer_name: 'Karl Käufer', buyer_email: 'karl@beispiel.de',
    recipient_name: 'Berta Beschenkt', delivery: 'buyer', created: new Date().toISOString(), expires: tag(700), status: 'active' });
}
const gs = () => JSON.parse(kv.m.get('voucher:FD-TEST'));
const buchungen = () => [...kv.m].filter(([k]) => k.startsWith('booking:')).map(([, v]) => JSON.parse(v));
const eintragen = (termine, extra) => admin('termin/eintragen-mehrere', { art: 'gutschein', code: 'FD-TEST', name: 'Berta Beschenkt', email: 'berta@beispiel.de', termine, mail: true, ...extra });
const t = (n, start = '10:00') => ({ date: tag(n), start, minutes: 60, ort: 'Solingen' });
let fails = 0;
function check(name, cond, extra) { console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' -> ' + JSON.stringify(extra))); if (!cond) fails++; }

await neu(100);
const preis = (await admin('termin/info')).d.training_cents;

console.log('\n1) Gutschein deckt genau einen Termin');
await neu(preis);
let info = (await admin('termin/info')).d;
check('Gutschein steht zur Auswahl', info.gutscheine.length === 1 && info.gutscheine[0].rest === preis, info.gutscheine);
let r = await eintragen([t(7)]);
check('eingetragen', r.status === 200 && r.d.gutschein.rest_cents === 0 && r.d.gutschein.offen_cents === 0, r.d);
check('Gutschein eingelöst und zugeordnet', gs().status === 'redeemed' && gs().eingeloest_email === 'berta@beispiel.de', gs());
check('Termin trägt den Code, nichts offen', buchungen()[0].voucher_code === 'FD-TEST' && buchungen()[0].open_cents === 0, buchungen()[0]);
check('genau eine Mail an die trainierende Person', mails.length === 1 && String(mails[0].to) === 'berta@beispiel.de', mails.map((m) => m.to));
check('Mail nennt Gutschein, mit Kalenderdatei', mails[0].html.includes('FD-TEST') && mails[0].attachments.some((a) => /\.ics$/.test(a.filename)));
check('Mail ohne „Noch zu zahlen“', !mails[0].html.includes('Noch zu zahlen'));
check('nicht mehr zur Auswahl', (await admin('termin/info')).d.gutscheine.length === 0);
r = await eintragen([t(8)]);
check('zweites Einlösen abgelehnt', r.status === 400, r.d);
const codes = (await admin('codes?q=berta')).d.codes;
check('Liste zeigt, wer eingelöst hat', codes[0].eingeloest_name === 'Berta Beschenkt' && codes[0].einloesungen.length === 1, codes);
const profil = (await admin('kunden/profil?email=berta@beispiel.de')).d;
check('Kundenprofil zeigt den Gutschein', profil.karten.some((k) => k.code === 'FD-TEST'), profil.karten);
const b = buchungen()[0];
r = await admin('cancel', { date: b.date, slotId: b.slot_id });
check('Absage schreibt das Guthaben gut', gs().redeemed_cents === 0 && gs().status === 'active', r.d);

console.log('\n2) Gutschein kleiner als der Preis');
await neu(preis - 2000);
r = await eintragen([t(7)]);
check('20 € offen', r.d.gutschein.offen_cents === 2000, r.d);
check('Mail nennt den offenen Betrag', mails[0].html.includes('Noch zu zahlen'));
const b2 = buchungen()[0];
r = await admin('cancel', { date: b2.date, slotId: b2.slot_id });
check('Absage ohne Stripe-Erstattungshinweis', !r.d.hinweis, r.d);
await neu(preis - 2000);
r = await eintragen([t(7)], { rest_erledigt: true });
check('„Rest erledigt“: nichts offen', r.d.gutschein.offen_cents === 0 && !mails[0].html.includes('Noch zu zahlen'), r.d);

console.log('\n3) Großer Gutschein, mehrere Termine');
await neu(preis * 3);
r = await eintragen([t(7), t(14)]);
check('zwei Termine, ein Rest', r.d.count === 2 && r.d.gutschein.rest_cents === preis, r.d);
check('eine Mail mit Restguthaben', mails.length === 1 && mails[0].html.includes('Restguthaben'), mails.length);
await neu(preis);
r = await eintragen([t(7), t(14)]);
check('Guthaben reicht nicht: nichts gespeichert', r.status === 400 && buchungen().length === 0 && gs().redeemed_cents === 0, r.d);

console.log('\n4) Fehlerfälle');
await neu(preis);
r = await eintragen([t(7)], { email: '' });
check('ohne E-Mail nicht an die kaufende Person', r.status === 400 && mails.length === 0, r.d);

console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : '\nAlle Tests bestanden');
process.exit(fails ? 1 : 0);
