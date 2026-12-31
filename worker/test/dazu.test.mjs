/* Tests für DAZU-HOOK: Personal Training + Kurskarte + Erstgespräch Ernährung in einer Buchung.
   Start: node worker/test/dazu.test.mjs */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHmac, generateKeyPairSync } from 'node:crypto';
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
let nr = 0, privat = [], ohneOrte = false;
globalThis.fetch = async (url, opts) => {
  const u = String(url), J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (u.includes('api.stripe.com')) {
    if (u.endsWith('/expire')) return J({ id: 'x', status: 'expired' });
    if (u.endsWith('checkout/sessions')) { const b = Object.fromEntries(new URLSearchParams(opts && opts.body)); sent.stripe.push(b); return J({ id: 'cs_test_' + (++nr), url: 'https://checkout.stripe.com/pay/x' }); }
    return J({ data: [] });
  }
  if (u.includes('oauth2.googleapis.com')) return J({ access_token: 't' });
  if (u.endsWith('/freeBusy')) return J({ calendars: { [env.GOOGLE_CALENDAR_ID]: { busy: privat } } });
  if (u.includes('/events?') && u.includes('singleEvents=true') && u.includes('fields=')) return ohneOrte ? J({ error: 'x' }, 403) : J({ items: privat.map((x) => ({ start: { dateTime: x.start }, end: { dateTime: x.end }, location: x.location, summary: x.summary || 'Termin' })) });
  if (u.includes('www.googleapis.com')) return J({ id: 'ev' });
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
check('Online bezahlt: Mail sagt Bezahlt, nicht Noch zu zahlen', kunde[0].html.includes('>Bezahlt<') && !kunde[0].html.includes('Noch zu zahlen'));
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

console.log('\n8) Einzelstunde + Körperanalyse in einem Termin');
neu();
d = await get('/api/slots');
const KA = d.prices.analyse;
const pl = d.plus_slots.find((s) => s.danach);
check('90-Minuten-Termine nur in Solingen', d.plus_slots.length > 5 && d.plus_slots.every((s) => s.city === 'Solingen' && s.minutes === 90));
r = await post('/api/book', { ...person, hold, type: 'training', analyse: true, slotId: pl.slotId, date: pl.date, dazu: { kurskarte: 'karte5', ernaehrung: { art: 'danach' } } });
j = await r.json(); p = sent.stripe.at(-1); m = metadaten(p);
check('drei Positionen', r.status === 200 && summe(p) === PT + KA + 8000 && p['line_items[1][price_data][product_data][name]'] === 'Körperanalyse' && p['line_items[2][price_data][product_data][name]'].includes('5er'), p);
await hook('checkout.session.completed', { ...sess, id: 'cs_c', amount_total: summe(p), metadata: m });
b = JSON.parse(kv.m.get(m.booking_key));
check('ein Termin über 90 Minuten, Betrag mit Messung', b.minutes === 90 && b.end === pl.end && b.paid_cents === PT + KA && b.label === 'Personal Training + Körperanalyse', b);
check('Gespräch erst nach der Messung', b.dazu.ern.start === pl.end, b.dazu);
check('Mail nennt beides', sent.mails.some((x) => x.subject.includes('Personal Training + Körperanalyse')), sent.mails.map((x) => x.subject));
d = await get('/api/slots');
check('ganze Zeit ist belegt', !d.slots.concat(d.analyse_slots, d.plus_slots).some((s) => s.date === pl.date && s.start < b.dazu.ern.end && s.end > pl.start));
check('Verschieben-Seite kennt die Messung', (await get('/api/termin?id=' + b.id)).mit_analyse === true);
const z2 = d.plus_slots.find((s) => s.danach && s.date > pl.date);
r = await post('/api/verschieben', { id: b.id, date: z2.date, slotId: z2.slotId.replace(/-90$/, '-60') });
check('Verschieben ohne die Messung geht nicht', r.status === 400);
r = await post('/api/verschieben', { id: b.id, date: z2.date, slotId: z2.slotId }); await fertig();
const vb = JSON.parse(kv.m.get(`booking:${z2.date}:${z2.slotId}`) || '{}');
check('Verschieben nimmt alles mit', r.status === 200 && vb.minutes === 90 && vb.dazu.ern.start === z2.end, vb);
neu();
await post('/api/book', { ...person, hold, type: 'probe', analyse: true, slotId: pl.slotId, date: pl.date });
p = sent.stripe.at(-1); m = metadaten(p);
await hook('checkout.session.completed', { ...sess, id: 'cs_d', amount_total: summe(p), metadata: m });
const gut = [...kv.m].filter(([k]) => k.startsWith('voucher:')).map(([, x]) => JSON.parse(x))[0];
check('Probetraining + Messung: angerechnet wird nur das Probetraining', summe(p) === PROBE + KA && gut.amount_cents === PROBE, gut);
neu();
kv.m.set('voucher:FD-TEST-0001', JSON.stringify({ code: 'FD-TEST-0001', amount_cents: PT, status: 'active', expires: '2099-01-01', redeemed_cents: 0 }));
r = await post('/api/book', { ...person, hold, type: 'training', analyse: true, slotId: pl.slotId, date: pl.date, voucherCode: 'FD-TEST-0001' });
p = sent.stripe.at(-1);
check('Gutschein deckt das Training, Messung bleibt offen', r.status === 200 && summe(p) === KA && p['line_items[0][price_data][product_data][name]'] === 'Körperanalyse', p);
j = await (await post('/api/redeem-check', { code: 'FD-TEST-0001', type: 'training', analyse: true })).json();
check('Gutscheinprüfung rechnet mit Messung', j.open_cents === KA, j);
kv.m.set('voucher:FD-TEST-0002', JSON.stringify({ kind: 'karte', label: '4er-Karte', code: 'FD-TEST-0002', sessions_total: 4, sessions_used: 0, status: 'active', expires: '2099-01-01' }));
r = await post('/api/book', { ...person, hold, type: 'training', analyse: true, slotId: pl.slotId, date: pl.date, voucherCode: 'FD-TEST-0002' });
check('Karteneinheit mit Messung wird erklärt', r.status === 400 && (await r.json()).error.includes('eigenen Termin'));

check('Zusätze enden bis 22 Uhr', (await get('/api/slots')).plus_slots.every((s) => s.end <= '22:00' && (!s.danach || s.end <= '21:30')));


console.log('\n9) Karte: Gespräch vor oder nach einem der gewählten Termine');
neu();
d = await get('/api/slots');
check('nichts vor 6 Uhr, kein Gespräch vor einem 6-Uhr-Training', d.slots.every((s) => !(s.davor && s.start < '06:30')) && d.slots.some((s) => s.davor));
check('Video-Zeiten erst ab 2. Januar und nicht an Feiertagen', d.dazu.ernaehrung.video.every((z) => z.date >= '2027-01-02' && !['01-01', '05-01', '10-03', '11-01', '12-25', '12-26'].includes(z.date.slice(5))));
const zwei = d.slots.filter((s) => s.davor && s.city === 'Solingen');
const k1 = zwei[0], k2 = zwei.find((s) => s.date > k1.date);
r = await post('/api/karte', { ...person, hold, card: 'karte4', slots: [k1, k2].map((s) => ({ date: s.date, slotId: s.slotId })), dazu: { ernaehrung: { art: 'davor', date: k2.date, slotId: k2.slotId } } });
p = sent.stripe.at(-1); m = metadaten(p);
check('geht zur Zahlung', r.status === 200, await r.clone().json());
await hook('checkout.session.completed', { ...sess, id: 'cs_e', amount_total: summe(p), metadata: m });
let kb = JSON.parse(kv.m.get(`booking:${k2.date}:${k2.slotId}`));
check('Gespräch hängt am zweiten Termin', kb.dazu && kb.dazu.ern.end === k2.start && !JSON.parse(kv.m.get(`booking:${k1.date}:${k1.slotId}`)).dazu, kb.dazu);
check('Mail nennt Zeit und Seite', sent.mails.some((x) => x.html.includes('direkt vor dem Training')));
check('neue Buchung und Karte haben 24 Stunden', kb.frist_h === 24 && [...kv.m].some(([k, x]) => k.startsWith('voucher:') && JSON.parse(x).frist_h === 24));
d = await get('/api/slots');
const k3 = d.slots.find((s) => s.davor && s.date > k2.date && s.city === 'Solingen');
r = await post('/api/verschieben', { id: kb.id, date: k3.date, slotId: k3.slotId }); await fertig();
kb = JSON.parse(kv.m.get(`booking:${k3.date}:${k3.slotId}`));
check('zieht beim Verschieben mit', r.status === 200 && kb.dazu.ern.end === k3.start && blocks().length === 1, blocks());
r = await post('/api/karte', { ...person, hold: 'c'.repeat(32), card: 'karte4', slots: [], dazu: { ernaehrung: { art: 'danach' } } });
check('vor Ort ohne Termin wird abgelehnt', r.status === 400);

console.log('\n10) Karte ohne Termine: Gespräch kommt später mit dem Training');
neu();
r = await post('/api/karte', { ...person, hold, card: 'karte4', slots: [], dazu: { ernaehrung: { art: 'spaeter' } } });
p = sent.stripe.at(-1); m = metadaten(p);
await hook('checkout.session.completed', { ...sess, id: 'cs_f', amount_total: summe(p), metadata: m });
let karte = [...kv.m].filter(([k]) => k.startsWith('voucher:')).map(([, x]) => JSON.parse(x)).find((x) => x.kind === 'karte');
check('steht offen auf der Karte, keine Zeit gesperrt', karte.dazu.ern.art === 'spaeter' && !blocks().length, karte.dazu);
d = await get('/api/slots');
const e1 = d.slots.find((s) => s.danach && s.city === 'Solingen');
r = await post('/api/book', { ...person, type: 'training', voucherCode: karte.code, slots: [{ date: e1.date, slotId: e1.slotId }], dazu: { ernaehrung: { art: 'danach', date: e1.date, slotId: e1.slotId } } }); await fertig();
karte = JSON.parse(kv.m.get(`voucher:${karte.code}`));
check('beim Einlösen dazugenommen', r.status === 200 && blocks().length === 1 && karte.dazu.ern.start === e1.end, karte.dazu);
const e2 = d.slots.find((s) => s.danach && s.date > e1.date && s.city === 'Solingen');
r = await post('/api/book', { ...person, type: 'training', voucherCode: karte.code, slots: [{ date: e2.date, slotId: e2.slotId }], dazu: { ernaehrung: { art: 'danach', date: e2.date, slotId: e2.slotId } } }); await fertig();
check('zweites Gespräch gibt es nicht', r.status === 200 && blocks().length === 1, blocks());

console.log('\n11) Verschieben: 24 Stunden kostenlos, bis 12 Stunden 25 €, danach volle Stunde');
neu();
d = await get('/api/slots');
const jetzt = Date.now(), echt = Date.now;
await post('/api/book', { ...person, hold, type: 'training', slotId: k2.slotId, date: k2.date });
p = sent.stripe.at(-1); await hook('checkout.session.completed', { ...sess, id: 'cs_g', amount_total: summe(p), metadata: metadaten(p) });
let fb = JSON.parse(kv.m.get(`booking:${k2.date}:${k2.slotId}`));
const beginn = new Date(`${k2.date}T${k2.start}:00+01:00`).getTime(), neuZiel = d.slots.find((s) => s.date > k2.date.replace(/..$/, (x) => String(Number(x) + 1).padStart(2, '0')) && s.city === 'Solingen');
Date.now = () => beginn - 25 * 3600e3;
j = await get('/api/termin?id=' + fb.id);
check('25 Stunden vorher kostenlos', j.can_move === true && j.gebuehr_cents === 0 && j.frist_stunden === 24, j);
Date.now = () => beginn - 20 * 3600e3;
j = await get('/api/termin?id=' + fb.id);
check('20 Stunden vorher 25 €', j.can_move === false && j.gebuehr_cents === 2500, j);
Date.now = () => beginn - 12.5 * 3600e3;
check('12,5 Stunden vorher noch 25 €', (await get('/api/termin?id=' + fb.id)).gebuehr_cents === 2500);
Date.now = () => beginn - 11 * 3600e3;
j = await get('/api/termin?id=' + fb.id);
check('11 Stunden vorher volle Stunde, kein Verschieben', j.can_move === false && j.gebuehr_cents === 0 && j.reason.includes('volle Stunde'), j);
r = await post('/api/verschieben', { id: fb.id, date: neuZiel.date, slotId: neuZiel.slotId });
check('Verschieben wird abgelehnt', r.status === 409 && kv.m.has(`booking:${k2.date}:${k2.slotId}`), r.status);
Date.now = () => beginn - 20 * 3600e3;
const vorher = sent.stripe.length;
r = await post('/api/verschieben', { id: fb.id, date: neuZiel.date, slotId: neuZiel.slotId }); j = await r.json();
p = sent.stripe.at(-1);
check('geht zur Zahlung über 25 €, noch nicht verschoben', sent.stripe.length === vorher + 1 && !!j.url && summe(p) === 2500 && kv.m.has(`booking:${k2.date}:${k2.slotId}`), j);
check('neue Zeit wird gehalten', !(await get('/api/slots')).slots.some((s) => s.date === neuZiel.date && s.slotId === neuZiel.slotId));
r = await post('/api/verschieben', { id: fb.id, date: neuZiel.date, slotId: neuZiel.slotId });
check('zweiter Versuch geht wieder', r.status === 200 && blocks().length === 1, blocks());
sent.mails.length = 0;
const gs = { id: 'cs_h', amount_total: 2500, currency: 'eur', payment_status: 'paid', metadata: metadaten(sent.stripe.at(-1)) };
await hook('checkout.session.completed', gs);
fb = JSON.parse(kv.m.get(`booking:${neuZiel.date}:${neuZiel.slotId}`) || '{}');
check('nach der Zahlung verschoben', fb.verschiebegebuehr_cents === 2500 && !kv.m.has(`booking:${k2.date}:${k2.slotId}`) && !blocks().length, fb);
check('Mails nennen die Gebühr', sent.mails.length === 2 && sent.mails.every((x) => x.html.includes('25,00') || x.html.includes('25 €')), sent.mails.map((x) => x.subject));
await hook('checkout.session.completed', { ...gs, id: 'cs_i' });
check('doppelt bezahlt: Hinweis an Niklas', sent.mails.at(-1).subject.includes('nicht verschoben'));
fb.frist_h = undefined; kv.m.set(`booking:${neuZiel.date}:${neuZiel.slotId}`, JSON.stringify(fb));
const b2 = new Date(`${neuZiel.date}T${neuZiel.start}:00+01:00`).getTime();
Date.now = () => b2 - 13 * 3600e3;
check('alte Buchung behält 12 Stunden', (await get('/api/termin?id=' + fb.id)).can_move === true);
Date.now = () => b2 - 11 * 3600e3;
j = await get('/api/termin?id=' + fb.id);
check('alte Buchung kostet nie Gebühr', j.can_move === false && j.gebuehr_cents === 0, j);
Date.now = echt;

console.log('\n12) Google-Kalender: ein eigener Termin sperrt nur die halbe Stunde, in der er liegt');
neu();
d = await get('/api/slots');
check('Video-Gespräche erst ab 2. Januar', d.dazu.ernaehrung.video.every((z) => z.date >= '2027-01-02'));
const g1 = d.slots.find((s) => s.davor && s.danach && s.city === 'Solingen');
const zeit = (t) => new Date(`${g1.date}T${t}:00+01:00`).toISOString();
const minus30 = (t) => { const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) - 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
neu();
Object.assign(env, { GOOGLE_SA_EMAIL: 'x@test', GOOGLE_CALENDAR_ID: 'kal@test', GOOGLE_SA_KEY: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }) });
privat = [{ start: zeit(minus30(g1.start)), end: zeit(g1.start) }];
const g2 = (await get('/api/slots')).slots.find((s) => s.date === g1.date && s.slotId === g1.slotId);
check('davor belegt, danach wird weiter angeboten', !!g2 && !g2.davor && g2.danach === true, g2);
r = await post('/api/book', { ...person, hold, type: 'training', slotId: g1.slotId, date: g1.date, dazu: { ernaehrung: { art: 'davor' } } });
check('davor lässt sich auch nicht erzwingen', r.status >= 400, r.status);
privat = [];

console.log('\n13) Kurse gleich mit aussuchen, Probetraining mit Körperanalyse');
neu();
env.TESTMODUS = '1';
await get('/api/kurse/testdaten?p=niklas');
delete env.TESTMODUS;
let kl = (await get('/api/kurse?p=niklas')).kurse;
const kt = kl.flatMap((k) => k.termine.filter((x) => x.buchbar && x.frei > 0).map((x) => ({ kurs: k.id, titel: k.titel, ...x }))).sort((a, c) => a.datum.localeCompare(c.datum));
check('Kursplan da', kt.length > 6, kt.length);
d = await get('/api/slots');
const pp = d.plus_slots.find((s) => s.city === 'Solingen' && s.date !== s1.date);
const wk = kt.filter((x) => x.datum !== pp.date).slice(0, 3);
r = await post('/api/book', { ...person, hold, type: 'probe', analyse: true, slotId: pp.slotId, date: pp.date, dazu: { kurskarte: 'karte5', kurse: wk.map((x) => ({ kurs: x.kurs, datum: x.datum })) } });
j = await r.json(); p = sent.stripe.at(-1); m = metadaten(p);
check('Probetraining + Körperanalyse + 5er-Karte in einer Zahlung', r.status === 200 && summe(p) === PROBE + d.prices.analyse + 8000, j);
check('Kurse stehen in der Zahlung', p['line_items[2][price_data][product_data][description]'].includes('Wunschtermine'), p);
await hook('checkout.session.completed', { ...sess, id: 'cs_k', amount_total: summe(p), metadata: m });
let ko = bestellungen().find((o) => o.art === 'karte5');
check('alle drei Kurse gebucht', [ko.erster, ...ko.weitere].every((x) => x.status === 'gebucht'), ko);
const kk = JSON.parse([...kv.m].find(([k]) => k.includes(':kurskarte:'))[1]);
check('drei Einheiten der Karte verbraucht', kk.genutzt.length === 3, kk.genutzt);
check('Kartenmail nennt die Kurse', sent.mails.some((x) => x.html.includes('Deine ersten Kurse sind schon gebucht')), sent.mails.map((x) => x.subject));
d = await get('/api/booking?session_id=cs_k');
check('Bestätigungsseite nennt die Kurse', d.dazu.kurs.kurse.length === 3, d.dazu);
r = await post('/api/book', { ...person, hold: 'c'.repeat(32), type: 'training', slotId: s1.slotId, date: s1.date, dazu: { kurskarte: 'karte5', kurse: [{ kurs: wk[0].kurs, datum: '2020-01-01' }] } });
check('vergangener Kurs wird abgelehnt', r.status === 400 && (await r.json()).dazu === true);
r = await post('/api/book', { ...person, hold: 'd'.repeat(32), type: 'training', slotId: s1.slotId, date: s1.date, dazu: { kurse: [{ kurs: wk[0].kurs, datum: wk[0].datum }] } });
check('ohne Karte zählen Kurse nicht', r.status === 200 && summe(sent.stripe.at(-1)) === PT);
r = await post('/api/kurse/checkout', { p: 'niklas', art: 'karte5', ...person, erster_termin: { kurs: wk[1].kurs, datum: kt.at(-1).kurs === wk[1].kurs ? kt.at(-1).datum : wk[1].datum } });
check('Kartenkauf auf der Kursseite wie bisher', r.status === 200, await r.clone().json());
const kd = await get('/api/kurse?p=niklas');
check('Kursplan nennt, wie viele Kurse mitgehen', kd.karte_termine_max === 3);
const frei3 = kd.kurse.flatMap((k) => k.termine.filter((t) => t.buchbar !== false && !t.abgesagt && t.frei > 0).map((t) => ({ kurs: k.id, datum: t.datum }))).slice(-4);
r = await post('/api/kurse/checkout', { p: 'niklas', art: 'karte10', ...person, vorzeitig: true, erster_termin: frei3[0], weitere_termine: frei3.slice(1) });
j = await r.json(); p = sent.stripe.at(-1); m = metadaten(p);
check('Kursseite: 10er-Karte mit mehreren Kursen geht zur Zahlung', r.status === 200 && summe(p) === 14000 && p['line_items[0][price_data][product_data][description]'].includes('Erste Termine'), j);
await hook('checkout.session.completed', { ...sess, id: 'cs_kk', amount_total: 14000, metadata: m });
ko = bestellungen().find((o) => o.id === m.order);
check('höchstens drei Kurse, alle gebucht', ko.weitere.length === 2 && [ko.erster, ...ko.weitere].every((x) => x.status === 'gebucht'), ko);
d = await get(`/api/kurse/bestellung?p=niklas&o=${ko.id}&t=${ko.token}`);
check('Bestätigung zeigt alle drei Kurse', d.erster.status === 'gebucht' && d.weitere.length === 2 && d.weitere.every((x) => x.o && x.t), d);
r = await post('/api/kurse/checkout', { p: 'niklas', art: 'karte5', ...person, vorzeitig: true, erster_termin: frei3[0], weitere_termine: [{ kurs: frei3[1].kurs, datum: '2020-01-01' }] });
j = await r.json();
check('vergangener Kurs: Antwort nennt, welcher raus muss', r.status === 409 && j.termin_weg && j.weg === `${frei3[1].kurs}|2020-01-01`, j);

console.log('\n14) Puffer und Fahrzeit rund um die Zusatz-halbe-Stunde');
neu();
Object.assign(env, { GOOGLE_SA_EMAIL: 'x@test', GOOGLE_CALENDAR_ID: 'kal@test', GOOGLE_SA_KEY: generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey.export({ type: 'pkcs8', format: 'pem' }) });
privat = [];
d = await get('/api/slots');
const mo = d.slots.find((s) => s.start === '12:00' && s.city === 'Solingen');
const um = (t) => new Date(`${mo.date}T${t}:00+01:00`).toISOString();
const lage = async (...ev) => { privat = ev.map(([a, b, location, summary]) => ({ start: um(a), end: um(b), location, summary })); const x = await get('/api/slots'); const t = x.slots.find((s) => s.date === mo.date && s.slotId === mo.slotId);
  return { v: !!(t && t.davor), n: !!(t && t.danach), plus: x.plus_slots.filter((s) => s.date === mo.date && s.basis === mo.slotId) }; };
let l = await lage();
check('leerer Kalender: davor und danach frei, auch wenn dort ungebuchte Trainingszeiten liegen', l.v && l.n && l.plus.length === 1 && l.plus[0].end === '13:30', l);
l = await lage(['10:00', '11:00']);
check('Termin bis 11 Uhr ohne Ort, Training 12 Uhr: 11:30 Uhr geht', l.v && l.n, l);
l = await lage(['10:00', '11:15']);
check('Termin bis 11:15 Uhr ohne Ort: zu wenig Puffer davor', !l.v && l.n, l);
l = await lage(['10:00', '11:00', 'köln', 'Kurse']);
check('bis 11 Uhr in Köln: nur danach', !l.v && l.n, l);
l = await lage(['10:00', '10:30', 'Neuss']);
check('bis 10:30 Uhr in Neuss: davor geht (60 Minuten Fahrt)', l.v && l.n, l);
l = await lage(['10:00', '11:00', '', 'Kurse Iron&Soul Köln']);
check('Stadt nur im Titel zählt auch', !l.v && l.n, l);
l = await lage(['10:00', '11:00', 'Königsallee 1, Düsseldorf']);
check('unbekannter Ort zählt als auswärts', !l.v && l.n, l);
l = await lage(['10:00', '11:15', 'Forged Studio, Solingen-Ohligs, Solingen']);
check('Termin im selben Studio: 15 Minuten reichen', l.v && l.n, l);
l = await lage(['14:00', '15:00', 'Köln']);
check('danach nach Köln: nur davor, Körperanalyse rückt vor das Training', l.v && !l.n && l.plus.length === 1 && l.plus[0].vorher && l.plus[0].start === '11:30' && l.plus[0].end === '13:00', l);
const vor = l.plus[0];
r = await post('/api/book', { ...person, hold: 'e'.repeat(32), type: 'probe', analyse: true, slotId: vor.slotId, date: vor.date });
check('Körperanalyse davor lässt sich buchen', r.status === 200, await r.clone().json());
check('Bezeichnung nennt die Messung zuerst', JSON.parse(kv.m.get(`booking:${vor.date}:${vor.slotId}`)).label === 'Körperanalyse + Probetraining');
kv.m.delete(`booking:${vor.date}:${vor.slotId}`);
r = await post('/api/book', { ...person, hold: 'f'.repeat(32), email: 'z@beispiel.de', type: 'training', slotId: mo.slotId, date: mo.date, dazu: { ernaehrung: { art: 'danach' } } });
check('zu knapp vor der Fahrt lässt sich nicht erzwingen', r.status >= 400, r.status);
ohneOrte = true; l = await lage(['10:00', '11:00', 'köln']); ohneOrte = false;
check('Orte nicht abrufbar: normaler Puffer', l.v && l.n, l);
privat = [];

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
