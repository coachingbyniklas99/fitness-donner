/* ================================================================== */
/* Mitgliederbereich: Anmeldung per E-Mail-Code – MITGLIED-CODE-HOOK   */
/* Routen: karte-code-senden (E-Mail -> Code per Mail),                */
/*         karte-code-pruefen (E-Mail + Code -> Kartenansicht)         */
/* Die Karten-Pruefung selbst bleibt unveraendert (kursKarteSicht).    */
/* ================================================================== */

async function mcSha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
}

function mcMail(v) {
  return String(v || '').trim().toLowerCase();
}

/** Alle Kurskarten einer Anbieterin, die zu dieser E-Mail-Adresse gehoeren. */
async function mcKarten(env, p, email) {
  const out = [];
  let cursor;
  let runden = 0;
  do {
    const l = await env.VOUCHERS.list({ prefix: K.kurskartePrefix(p.id), cursor });
    for (const k of l.keys) {
      const raw = await env.VOUCHERS.get(k.name);
      if (!raw) continue;
      let c;
      try { c = JSON.parse(raw); } catch (e) { continue; }
      if (c && c.kunde && mcMail(c.kunde.email) === email) out.push(c);
    }
    cursor = l.list_complete ? undefined : l.cursor;
    runden++;
  } while (cursor && runden < 10);
  return out;
}

/** Bevorzugt eine gueltige Karte mit freien Einheiten, sonst die zuletzt ablaufende. */
function mcBesteKarte(karten) {
  const heute = new Date().toISOString().slice(0, 10);
  const wert = (c) => {
    const st = kursKarteStand(c);
    const gueltig = !c.bis || String(c.bis).slice(0, 10) >= heute;
    return (gueltig && st.frei > 0 ? 2 : gueltig ? 1 : 0);
  };
  return karten.slice().sort((a, b) => wert(b) - wert(a) || String(b.bis || '').localeCompare(String(a.bis || '')))[0];
}

async function mcMailSenden(env, p, email, name, code) {
  const box = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#15171C">
      <tr><td align="center" style="padding:22px 10px">
        <div style="font-size:11px;letter-spacing:3px;color:#9AA0AB">DEIN ANMELDECODE</div>
        <div style="font-size:40px;font-weight:800;letter-spacing:8px;color:#EFB92E;margin-top:8px">${esc(code)}</div>
      </td></tr>
    </table>`;
  const vor = esc(firstName(name || ''));
  const href = `${p.site}/mitglied.html?p=${encodeURIComponent(p.id)}`;
  const html = mnShell(env, {
    kicker: 'ANMELDUNG',
    titel: vor ? `Dein Code, ${vor}.` : 'Dein Code.',
    intro: 'Gib diesen Code im Mitgliederbereich ein, in der App auf deinem Startbildschirm. Er gilt 10 Minuten.',
    box,
    zusatz: `Noch keine App auf dem Handy? <a href="${href}" style="color:#6B6F78">Mitgliederbereich im Browser öffnen</a> und zum Startbildschirm hinzufügen.`,
    hinweise: 'Das warst nicht du? Dann ignoriere diese Mail, es passiert nichts.',
    vorschau: `${code} ist dein Anmeldecode`,
  });
  await kursSendMail(env, p, { to: email, subject: `${code} ist dein Anmeldecode`, html });
}

async function mcCodeSenden(request, env) {
  const body = await request.json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const email = mcMail(body.email);
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return kursFehler('Bitte gib eine gültige E-Mail-Adresse an.', 400);
  // Die Antwort ist immer gleich, damit niemand ausprobieren kann, wer Kunde ist.
  const antwort = () => json({ ok: true });
  const rlKey = `kurs:${p.id}:otprl:${email}`;
  const gKey = `kurs:${p.id}:otprl:alle`;
  const n = Number((await env.VOUCHERS.get(rlKey)) || 0);
  const g = Number((await env.VOUCHERS.get(gKey)) || 0);
  if (n >= 5 || g >= 150) return antwort();
  const karten = await mcKarten(env, p, email);
  if (!karten.length) return antwort();
  await env.VOUCHERS.put(rlKey, String(n + 1), { expirationTtl: 3600 });
  await env.VOUCHERS.put(gKey, String(g + 1), { expirationTtl: 3600 });
  const zahl = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  const code = String(zahl).padStart(6, '0');
  const h = await mcSha(`${p.id}|${email}|${code}`);
  await env.VOUCHERS.put(`kurs:${p.id}:otp:${email}`, JSON.stringify({ h, v: 0, t: Date.now() }), { expirationTtl: 600 });
  const karte = mcBesteKarte(karten);
  await mcMailSenden(env, p, email, karte && karte.kunde && karte.kunde.name, code);
  return antwort();
}

async function mcCodePruefen(request, env) {
  const body = await request.json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const email = mcMail(body.email);
  const code = String(body.code || '').replace(/\D/g, '');
  const FEHL = 'Der Code stimmt nicht oder ist abgelaufen. Du kannst unten einen neuen Code anfordern.';
  if (await kursKarteBremse(env, request, p, false)) return kursFehler('Zu viele Versuche. Bitte warte ein paar Minuten.', 429);
  const key = `kurs:${p.id}:otp:${email}`;
  const raw = email ? await env.VOUCHERS.get(key) : null;
  if (!raw || code.length !== 6) {
    await kursKarteBremse(env, request, p, true);
    return kursFehler(FEHL, 401);
  }
  const o = JSON.parse(raw);
  if ((await mcSha(`${p.id}|${email}|${code}`)) !== o.h) {
    o.v = (o.v || 0) + 1;
    if (o.v >= 5) await env.VOUCHERS.delete(key);
    else await env.VOUCHERS.put(key, JSON.stringify(o), { expirationTtl: 600 });
    await kursKarteBremse(env, request, p, true);
    return kursFehler(FEHL, 401);
  }
  await env.VOUCHERS.delete(key);
  const karten = await mcKarten(env, p, email);
  if (!karten.length) return kursFehler(FEHL, 401);
  return json(await kursKarteSicht(env, p, mcBesteKarte(karten)));
}
