/* ================================================================== */
/* Mitgliederbereich: Personal Training – MITGLIED-PT-HOOK              */
/* Routen: kurse/karte-pt         (Karten und Termine zu dieser E-Mail)   */
/*         kurse/karte-pt-absagen (Termin mit Karte absagen, bis 12 h)    */
/* Anmeldung auch ohne Kurskarte: wer nur Personal Training gebucht hat, */
/* meldet sich mit E-Mail + Code an und bekommt eine PT-Sitzung           */
/* (Code PT-...), die wie ein Kartencode mitgeschickt wird.               */
/* Login-Router ruft ptCodeSenden / ptCodePruefen auf; mit Kurskarte      */
/* laufen die urspruenglichen mcCodeSenden / mcCodePruefen.               */
/* Gebucht wird mit den vorhandenen Routen: GET /api/slots und            */
/* POST /api/book (voucherCode = PT-Kartencode). Verschieben ueber        */
/* termin-verschieben.html?id=<Termin-Id>.                                 */
/* ================================================================== */

/** Anmeldung pruefen: PT-Sitzung (PT-...) oder Kurskarte. */
async function ptAuth(env, request, p, body) {
  const code = String(body.code || '').trim().toUpperCase();
  const email = String(body.email || '').trim().toLowerCase();
  if (/^PT-[0-9A-F]{24}$/.test(code)) {
    if (await kursKarteBremse(env, request, p, false)) return { error: 'Zu viele Versuche. Bitte warte ein paar Minuten.', status: 429 };
    const raw = email ? await env.VOUCHERS.get(`kurs:${p.id}:ptsess:${await mcSha(code)}`) : null;
    let ok = false;
    try { ok = !!raw && String(JSON.parse(raw).email || '').toLowerCase() === email; } catch (e) { ok = false; }
    if (!ok) {
      await kursKarteBremse(env, request, p, true);
      return { error: 'Bitte melde dich neu an.', status: 401 };
    }
    return { pt: true, email };
  }
  const r = await kursKarteOeffnen(env, request, p, body);
  if (r.error) return r;
  return { pt: false, email, card: r.card };
}

/** Gibt es zu dieser E-Mail-Adresse Personal-Training-Daten? Liefert Name und Telefon, sonst null. */
async function ptKundeFinden(env, email) {
  const heute = isoDate(new Date());
  let name = '';
  let phone = '';
  let hat = false;
  let cursor;
  let runden = 0;
  let gelesen = 0;
  do {
    const l = await env.VOUCHERS.list({ prefix: 'voucher:', cursor });
    for (const k of l.keys) {
      if (gelesen++ > 900) break;
      const raw = await env.VOUCHERS.get(k.name);
      if (!raw) continue;
      let v;
      try { v = JSON.parse(raw); } catch (e) { continue; }
      if (!v || v.kind !== 'karte' || v.status === 'cancelled') continue;
      if (String(v.buyer_email || '').trim().toLowerCase() !== email) continue;
      hat = true;
      if (!name && v.buyer_name) name = v.buyer_name;
    }
    cursor = l.list_complete ? undefined : l.cursor;
    runden++;
  } while (cursor && runden < 6 && gelesen <= 900);
  if (!phone || !name) {
    const d0 = new Date();
    for (let i = -3; i < 5 && (!phone || !name); i++) {
      const m = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1)).toISOString().slice(0, 7);
      let c2;
      let rr = 0;
      do {
        const l = await env.VOUCHERS.list({ prefix: `booking:${m}`, cursor: c2 });
        for (const k of l.keys) {
          const raw = await env.VOUCHERS.get(k.name);
          if (!raw) continue;
          let b;
          try { b = JSON.parse(raw); } catch (e) { continue; }
          if (!b || String(b.email || '').trim().toLowerCase() !== email) continue;
          hat = true;
          if (b.name) name = b.name;
          if (b.phone) phone = b.phone;
        }
        c2 = l.list_complete ? undefined : l.cursor;
        rr++;
      } while (c2 && rr < 4);
    }
  }
  if (!hat && (await env.VOUCHERS.get(`once:probe:${email}`))) hat = true;
  return hat ? { name, phone, heute } : null;
}

/** Login Schritt 1: Code per Mail. Mit Kurskarte wie bisher, sonst fuer Personal-Training-Kunden. */
async function ptCodeSenden(request, env) {
  const body = await request.clone().json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const email = mcMail(body.email);
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return kursFehler('Bitte gib eine gültige E-Mail-Adresse an.', 400);
  if ((await mcKarten(env, p, email)).length) return mcCodeSenden(request, env);
  const antwort = () => json({ ok: true });
  const rlKey = `kurs:${p.id}:otprl:${email}`;
  const gKey = `kurs:${p.id}:otprl:alle`;
  const n = Number((await env.VOUCHERS.get(rlKey)) || 0);
  const g = Number((await env.VOUCHERS.get(gKey)) || 0);
  if (n >= 5 || g >= 150) return antwort();
  const kunde = await ptKundeFinden(env, email);
  if (!kunde) return antwort();
  await env.VOUCHERS.put(rlKey, String(n + 1), { expirationTtl: 3600 });
  await env.VOUCHERS.put(gKey, String(g + 1), { expirationTtl: 3600 });
  const zahl = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  const code = String(zahl).padStart(6, '0');
  const h = await mcSha(`${p.id}|${email}|${code}`);
  await env.VOUCHERS.put(`kurs:${p.id}:otp:${email}`, JSON.stringify({ h, v: 0, t: Date.now() }), { expirationTtl: 600 });
  await mcMailSenden(env, p, email, kunde.name, code);
  return antwort();
}

/** Login Schritt 2: Code pruefen. Ohne Kurskarte entsteht eine PT-Sitzung. */
async function ptCodePruefen(request, env) {
  const body = await request.clone().json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const email = mcMail(body.email);
  if ((await mcKarten(env, p, email)).length) return mcCodePruefen(request, env);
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
  const kunde = await ptKundeFinden(env, email);
  if (!kunde) return kursFehler(FEHL, 401);
  const tok = 'PT-' + Array.from(crypto.getRandomValues(new Uint8Array(12))).map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  await env.VOUCHERS.put(`kurs:${p.id}:ptsess:${await mcSha(tok)}`, JSON.stringify({ email, t: Date.now() }), { expirationTtl: 180 * 86400 });
  return json({
    ok: true, pt_only: true, code: tok, name: kunde.name || '', profil: { name: kunde.name || '', email, phone: kunde.phone || '' },
  });
}

/** Termin absagen (nur mit Karte, bis 12 Stunden vorher): Einheit kommt zurueck, Platz wird frei. */
async function ptAbsagenRoute(request, env) {
  const body = await request.json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const a = await ptAuth(env, request, p, body);
  if (a.error) return kursFehler(a.error, a.status);
  const hit = await findBooking(body.id, env);
  if (!hit || String(hit.b.email || '').trim().toLowerCase() !== a.email) return kursFehler('Diesen Termin habe ich nicht gefunden.', 404);
  const b = hit.b;
  if (!b.card_code) return kursFehler('Diesen Termin hast du direkt bezahlt. Zum Absagen schreib mir bitte kurz per WhatsApp: 0177 6311404.', 409);
  const rules = await moveRules(b, env);
  if (!rules.canMove) return kursFehler(rules.reason || 'Dieser Termin lässt sich nicht mehr absagen.', 409);
  const res = await adminCancel({ date: b.date, slotId: b.slot_id, notify: false, grund: 'Absage durch Kunde' }, env);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) return kursFehler(out.error || 'Das hat nicht geklappt.', res.status || 500);
  try {
    const cfg = config(env);
    const inner = `
      <p style="margin:0 0 18px">Hallo ${esc(firstName(b.name))},</p>
      <p style="margin:0 0 22px">dein Termin am <b>${esc(fmtDate(b.date))} um ${esc(b.start)} Uhr</b> ist abgesagt. Deine Einheit ist wieder auf deiner Karte, du kannst jederzeit neu buchen &ndash; am einfachsten direkt im Mitgliederbereich.</p>
      <p style="margin:0;font-size:14px;color:#9AA0AB">Fragen? ${esc(cfg.ownerPhone)} oder ${esc(cfg.ownerEmail)}</p>`;
    await sendMail(env, { to: b.email, subject: `Termin abgesagt: ${fmtDate(b.date)}, ${b.start} Uhr`, html: mailShell('Termin abgesagt', inner, env) });
    const innerO = `<p style="margin:0 0 14px">${esc(b.name)} hat den Termin am <b>${esc(fmtDate(b.date))}, ${esc(b.start)}&ndash;${esc(b.end)} Uhr</b> (${esc(b.city)}) abgesagt. Die Einheit wurde der Karte ${esc(b.card_code)} gutgeschrieben, der Platz ist wieder frei.</p><p style="margin:0">${esc(b.phone || '')} &middot; ${esc(b.email)}</p>`;
    await sendMail(env, { to: cfg.ownerEmail, subject: `Absage: ${b.name}, ${fmtDate(b.date)} ${b.start} Uhr`, html: mailShell('Termin abgesagt', innerO, env) });
  } catch (err) { console.error('Mail Absage (PT)', err); }
  return json({ ok: true });
}

async function ptMitgliedRoute(request, env) {
  const body = await request.json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const au = await ptAuth(env, request, p, body);
  if (au.error) return kursFehler(au.error, au.status);
  const email = au.email;
  const person = { name: '', phone: '' };
  const heute = isoDate(new Date());

  // 1) PT-Karten dieser E-Mail-Adresse
  const karten = [];
  let cursor;
  let runden = 0;
  let gelesen = 0;
  do {
    const l = await env.VOUCHERS.list({ prefix: 'voucher:', cursor });
    for (const k of l.keys) {
      if (gelesen++ > 900) break;
      const raw = await env.VOUCHERS.get(k.name);
      if (!raw) continue;
      let v;
      try { v = JSON.parse(raw); } catch (e) { continue; }
      if (!v || v.kind !== 'karte' || v.status === 'cancelled') continue;
      if (String(v.buyer_email || '').trim().toLowerCase() !== email) continue;
      karten.push(v);
      if (!person.name && v.buyer_name) person.name = v.buyer_name;
    }
    cursor = l.list_complete ? undefined : l.cursor;
    runden++;
  } while (cursor && runden < 6 && gelesen <= 900);

  const kartenOut = [];
  const termine = [];
  const gesehen = new Set();
  let vergangen = 0;
  for (const v of karten) {
    const total = v.sessions_total || 0;
    const used = v.sessions_used || 0;
    kartenOut.push({
      code: v.code, label: v.label || 'Karte', anzahl: total, genutzt: used, frei: Math.max(0, total - used),
      bis: v.expires || '', abgelaufen: !!v.expires && v.expires < heute,
    });
    for (const red of v.redemptions || []) {
      if (!red || !red.booking_id) continue;
      if (red.date && red.date < heute) { vergangen++; continue; }
      const hit = await findBooking(red.booking_id, env);
      if (!hit || hit.b.status !== 'confirmed' || gesehen.has(hit.b.id)) continue;
      gesehen.add(hit.b.id);
      if (hit.b.phone) person.phone = hit.b.phone;
      termine.push(await ptTerminSicht(hit.b, env, heute));
    }
  }

  // 2) Einzeltermine ohne Karte (Probetraining, Einzelstunde): kommende Monate durchsuchen
  const d0 = new Date();
  const monate = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1));
    monate.push(d.toISOString().slice(0, 7));
  }
  for (const m of monate) {
    let c2;
    let rr = 0;
    do {
      const l = await env.VOUCHERS.list({ prefix: `booking:${m}`, cursor: c2 });
      for (const k of l.keys) {
        const dat = k.name.slice(8, 18);
        if (dat < heute) continue;
        const raw = await env.VOUCHERS.get(k.name);
        if (!raw) continue;
        let b;
        try { b = JSON.parse(raw); } catch (e) { continue; }
        if (!b || b.status !== 'confirmed' || String(b.email || '').trim().toLowerCase() !== email || gesehen.has(b.id)) continue;
        gesehen.add(b.id);
        if (b.name) person.name = b.name;
        if (b.phone) person.phone = b.phone;
        termine.push(await ptTerminSicht(b, env, heute));
      }
      c2 = l.list_complete ? undefined : l.cursor;
      rr++;
    } while (c2 && rr < 4);
  }
  termine.sort((a, b) => (a.datum + a.start < b.datum + b.start ? -1 : 1));

  const probeVergeben = !!(await env.VOUCHERS.get(`once:probe:${email}`));
  return json({ ok: true, karten: kartenOut, termine, vergangen, probe_moeglich: !probeVergeben, person });
}

async function ptTerminSicht(b, env, heute) {
  const r = await moveRules(b, env);
  return {
    id: b.id, label: b.label, datum: b.date, start: b.start, ende: b.end, stadt: b.city, ort: b.place,
    karte: !!b.card_code, verschiebbar: r.canMove, frist: r.deadline ? new Date(r.deadline).toISOString() : '',
  };
}
