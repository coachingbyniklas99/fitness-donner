/* ================================================================== */
/* Mitgliederbereich: Personal Training – MITGLIED-PT-HOOK              */
/* Route: kurse/karte-pt (Code + E-Mail wie bei karte-buchen)           */
/* Liefert die PT-Karten und Termine zu dieser E-Mail-Adresse.          */
/* Gebucht wird mit den vorhandenen Routen: GET /api/slots und          */
/* POST /api/book (voucherCode = PT-Kartencode). Verschieben ueber      */
/* termin-verschieben.html?id=<Termin-Id>.                               */
/* ================================================================== */

async function ptMitgliedRoute(request, env) {
  const body = await request.json().catch(() => ({}));
  const p = kursProviderAus(body.p);
  if (!p) return kursFehler('Unbekannte Anbieterin.', 404);
  const r = await kursKarteOeffnen(env, request, p, body);
  if (r.error) return kursFehler(r.error, r.status);
  const email = String(body.email || '').trim().toLowerCase();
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
        termine.push(await ptTerminSicht(b, env, heute));
      }
      c2 = l.list_complete ? undefined : l.cursor;
      rr++;
    } while (c2 && rr < 4);
  }
  termine.sort((a, b) => (a.datum + a.start < b.datum + b.start ? -1 : 1));

  const probeVergeben = !!(await env.VOUCHERS.get(`once:probe:${email}`));
  return json({ ok: true, karten: kartenOut, termine, vergangen, probe_moeglich: !probeVergeben });
}

async function ptTerminSicht(b, env, heute) {
  const r = await moveRules(b, env);
  return {
    id: b.id, label: b.label, datum: b.date, start: b.start, ende: b.end, stadt: b.city, ort: b.place,
    karte: !!b.card_code, verschiebbar: r.canMove, frist: r.deadline ? new Date(r.deadline).toISOString() : '',
  };
}
