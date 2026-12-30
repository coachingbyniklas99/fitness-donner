/* Tests für DAZU-HOOK: Personal Training + Kurskarte + Erstgespräch Ernährung in einer Buchung.
   Start: node worker/test/dazu.test.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
const quelle = new URL('../gutscheine/worker.js', import.meta.url);
writeFileSync('/tmp/worker-dazu-test.mjs', readFileSync(quelle));
const worker = (await import('/tmp/worker-dazu-test.mjs?' + Date.now())).default;

class KV {
  constructor() { this.m = new Map(); }
  async get(k, t) { if (!this.m.has(k)) return null; const v = this.m.get(k); return (t === 'json' || (t && t.type === 'json')) ? JSON.parse(v) : v; }
  async put(k, v) { this.m.set(k, typeof v === 'string' ? v : JSON.stringify(v)); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = '' } = {}) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }; }
}
let kv, env, sent, warten = [];
const ctx = { waitUntil: (p) => { warten.push(p); return p; } };
const fertig = async () => { while (warten.length) await warten.shift(); };
function neu() {
  kv = new KV();
  env = { VOUCHERS: kv, STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_testsecret', RESEND_API_KEY: 're_test', SITE_ORIGIN: 'https://fitnessdonner.de', OWNER_EMAIL: 'info@fitnessdonner.de' };
  sent = { stripe: [], mails: [] };
}
let nr = 0;
globalThis.fetch = async (url, opts) => {
  const u = String(url), J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (u.includes('api.stripe.com')) {
    if (u.endsWith('/expire')) return J({ id: 'x', status: 'expired' });
    if (u.endsWith('checkout/sessions')) { const b = Object.fromEntries(new URLSearchParams(opts && opts.body)); sent.stripe.push(b); return J({ id: 'cs_test_' + (++nr), url: 'https://checkout.stripe.com/pay/x' }); }
    return J({ data: [] });
  }
  if (u.includes('api.resend.com')) { sent.mails.push(JSON.parse(opts.body)); return J({ id: 'm' }); }
  return new Response('x', { status: 404 });
};
const post = (path, body) => worker.fetch(new Request('https://api.test' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://fitnessdonner.de' }, body: JSON.stringify(body) }), env, ctx);
const get = async (path) => (await worker.fetch(new Request('https://api.test' + path, { headers: { Origin: 'https://fitnessdonner.de' } }), env, ctx)).json();
async function hook(type, session) {
  const raw = JSON.stringify({ id: 'evt_' + (++nr), type, data: { object: session } }), t = Math.floor(Date.now() / 1000);
  const v1 = createHmac('sha256', env.STRIPE_WEBHOOK_SECRET).update(`${t}.${raw}`).digest('hex');
  const r = await worker.fetch(new Request('https://api.test/api/webhook', { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${v1}` }, body: raw }), env, ctx);
  await fertig(); return r;
}
const metadaten = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => k.startsWith('metadata[')).map(([k, v]) => [k.slice(9, -1), v]));
const summe = (p) => Object.entries(p).filter(([k]) => /^line_items\[\d\]\[price_data\]\[unit_amount\]$/.test(k)).reduce((a, [, v]) => a + Number(v), 0);
let fails = 0;
function check(name, cond, extra) { console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : ' -> ' + JSON.stringify(extra))); if (!cond) fails++; }
const person = { name: 'Erika Beispiel', email: 'erika@beispiel.de', phone: '0177 1234567', vorzeitig: true };
const blocks = () => [...kv.m.keys()].filter((k) => k.startsWith('blockslot:'));
const bestellungen = () => [...kv.m].filter(([k]) => k.includes(':bestellung:')).map(([, v]) => JSON.parse(v));

console.log('\n1) Angebot in /api/slots');
neu();
let d = await get('/api/slots');
check('Kurskarten 80 € und 140 €', d.dazu.kurskarten.map((k) => k.cents).join() === '8000,14000', d.dazu.kurskarten);
check('Video-Zeiten in 30-Minuten-Schritten', d.dazu.ernaehrung.video.length > 10 && d.dazu.ernaehrung.video.every((z) => /^ernaehrung-\d{4}-30$/.test(z.slotId)));
const PT = d.prices.training, PROBE = d.prices.probe;
const s1 = d.slots.find((s) => s.danach && s.city === 'Solingen');
check('Termine mit freier halber Stunde danach', !!s1);

console.log('\n2) Training + 5er-Karte + Gespräch danach');
let hold = 'a'.repeat(32);
let r = await post('/api/book', { ...person, hold, type: 'training', slotId: s1.slotId, date: s1.date, dazu: { kurskarte: 'karte5', ernaehrung: { art: 'danach' } } });
let j = await r.json(), p = sent.stripe.at(-1), m = metadaten(p);
check('geht zur Zahlung', r.status === 200 && j.status === 'payment', j);
check('zwei Positionen, Training + 80 €', summe(p) === PT + 8000 && p['line_items[1][price_data][product_data][name]'].includes('5er-Karte'), p);
check('Zeit reserviert', blocks().length === 1, blocks());
check('Kursbestellung noch nicht bestätigt', bestellungen()[0].status === 'reserviert');
const sess = { id: 'cs_a', amount_total: summe(p), currency: 'eur', payment_status: 'paid', payment_intent: 'pi_1', metadata: m, customer_details: { email: person.email, name: person.name } };
await hook('checkout.session.completed', sess);
let b = JSON.parse(kv.m.get(m.booking_key));
check('Termin fest, Betrag ohne Kurskarte', b.status === 'confirmed' && b.paid_cents === PT, b);
check('Kurskarte ausgestellt', bestellungen()[0].status === 'bestaetigt' && !!bestellungen()[0].karte_code, bestellungen()[0]);
check('Gespräch fest eingetragen', JSON.parse(kv.m.get(blocks()[0])).status === 'fest');
const kunde = sent.mails.filter((x) => [].concat(x.to).includes(person.email)), chef = sent.mails.filter((x) => [].concat(x.to).includes('info@fitnessdonner.de'));
check('Kundenmails: Termin und Kurskarte', kunde.length === 2, kunde.map((x) => x.subject));
check('Kundenmail nennt das Gespräch, Kalenderdatei hängt an', kunde[0].html.includes('Erstgespräch Ernährung') && kunde[0].attachments.some((a) => /Ernaehrung/.test(a.filename)), kunde[0].attachments.map((a) => a.filename));
check('Kundenmail ohne Foodiary-Link', !kunde[0].html.includes('coach.foodiary.app'));
check('Inhabermail mit Weg zu Foodiary', chef.some((x) => x.html.includes('coach.foodiary.app')));
d = await get('/api/booking?session_id=cs_a');
check('Bestätigungsseite: Gesamtbetrag und beides', d.paid_formatted.includes(String((PT + 8000) / 100)) && d.dazu.kurs.label === '5er-Karte' && d.dazu.ernaehrung.art === 'danach', d);
await hook('checkout.session.completed', sess);
check('zweites Ereignis erzeugt keine zweite Karte', [...kv.m.keys()].filter((k) => k.includes(':kurskarte:')).length === 1);
d = await get('/api/slots');
check('halbe Stunde danach ist belegt', !d.slots.some((s) => s.date === s1.date && s.start < b.dazu.ern.end && s.end > b.dazu.ern.start));

console.log('\n3) Verschieben zieht das Gespräch mit');
const ziel = d.slots.find((s) => s.danach && s.date > s1.date && s.city === 'Solingen');
r = await post('/api/verschieben', { id: b.id, date: ziel.date, slotId: ziel.slotId }); j = await r.json(); await fertig();
const nb = JSON.parse(kv.m.get(`booking:${ziel.date}:${ziel.slotId}`) || '{}');
check('verschoben', r.status === 200 && nb.dazu && nb.dazu.ern.date === ziel.date && nb.dazu.ern.start === ziel.end, j);
check('alte Zeit frei, neue belegt', blocks().length === 1 && blocks()[0].includes(ziel.date), blocks());

console.log('\n4) Abbruch gibt alles frei');
neu();
await post('/api/book', { ...person, hold, type: 'probe', slotId: s1.slotId, date: s1.date, dazu: { ernaehrung: { art: 'danach' } } });
check('nur Gespräch: eine Position', summe(sent.stripe.at(-1)) === PROBE);
await post('/api/release', { hold }); await fertig();
check('Termin und Gespräch wieder frei', blocks().length === 0 && ![...kv.m.keys()].some((k) => k.startsWith('booking:')), blocks());
r = await post('/api/book', { ...person, hold, type: 'probe', slotId: s1.slotId, date: s1.date, dazu: { ernaehrung: { art: 'danach' } } });
check('gleich noch einmal buchbar', r.status === 200, await r.clone().json());

console.log('\n5) 4er-Karte + 10er-Kurskarte + Video-Gespräch');
neu();
d = await get('/api/slots');
const v = d.dazu.ernaehrung.video[3];
r = await post('/api/karte', { ...person, hold, card: 'karte4', slots: [], dazu: { kurskarte: 'karte10', ernaehrung: { art: 'video', date: v.date, slotId: v.slotId } } });
j = await r.json(); p = sent.stripe.at(-1); m = metadaten(p);
check('geht zur Zahlung', r.status === 200 && !!j.url, j);
const nurKarte = summe(p) - 14000;
await hook('checkout.session.completed', { ...sess, id: 'cs_b', amount_total: summe(p), metadata: m });
const vk = [...kv.m].filter(([k]) => k.startsWith('voucher:')).map(([, x]) => JSON.parse(x)).find((x) => x.kind === 'karte');
check('Karte ohne Kursbetrag', vk && vk.amount_cents === nurKarte, vk);
check('Kurskarte 10er da', bestellungen()[0].status === 'bestaetigt' && bestellungen()[0].art === 'karte10');
d = await get('/api/voucher?session_id=cs_b');
check('Kaufseite zeigt beides', d.dazu && d.dazu.ernaehrung.art === 'video' && d.dazu.kurs.termine === 10, d);
d = await get('/api/slots');
check('Video-Zeit ist weg', !d.dazu.ernaehrung.video.some((z) => z.date === v.date && z.slotId === v.slotId));
r = await post('/api/book', { ...person, email: 'max@beispiel.de', hold: 'b'.repeat(32), type: 'training', slotId: s1.slotId, date: s1.date, dazu: { ernaehrung: { art: 'video', date: v.date, slotId: v.slotId } } });
check('doppelte Zeit wird abgelehnt', r.status === 400 && (await r.json()).dazu === true);

console.log('\n6) Lastschrift: Zahlstatus auch an der Kursbestellung');
await hook('checkout.session.async_payment_failed', { ...sess, id: 'cs_b', metadata: m });
check('fehlgeschlagen vermerkt', bestellungen()[0].pay_status === 'failed', bestellungen()[0].pay_status);

console.log('\n7) Ablehnungen und ohne Zusatz');
neu();
for (const [name, dazu] of [['unbekannte Karte', { kurskarte: 'karte99' }], ['ungültige Zeit', { ernaehrung: { art: 'video', date: '2020-01-01', slotId: 'ernaehrung-0800-30' } }], ['ohne Art', { ernaehrung: {} }]]) {
  r = await post('/api/book', { ...person, hold, type: 'training', slotId: s1.slotId, date: s1.date, dazu });
  check(name + ' wird abgelehnt', r.status === 400 && !sent.stripe.length, await r.json());
}
r = await post('/api/book', { ...person, hold, type: 'training', slotId: s1.slotId, date: s1.date });
p = sent.stripe.at(-1);
check('ohne Zusatz wie bisher', r.status === 200 && summe(p) === PT && !p['metadata[dazu_order]'] && !Object.keys(p).some((k) => k.startsWith('line_items[1]')), p);

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
