/* 21.12.2026: (1) Stripe-Fix: Rechnungszeile mit Menge nutzt unit_amount_decimal (unit_amount nimmt die API-Version 2025-04-30.basil nicht mehr an),
   (2) Karten-Mail aus der Verwaltung (karteMailHtml) neu: hell, kurz, ohne Code, Widerruf als PDF-Anhang, Knopf zum Mitgliederbereich.
   Die alte Funktion bleibt als karteMailHtmlAlt. Rufer (karteNeu, karteQrAbschluss) haengen m.anhang an die Mail an.
   transform(src, opt) -> { src, report }. Wirft bei unerwarteten Zaehlungen. Setzt mailShellNeu (MAIL-PT-GUTSCHEIN-NEU) voraus.
   opt.lokal: Stripe-Fix nicht zaehlen (lokale Kopie ist aelter als der Live-Code). */
const NEUE_FUNKTION = `/* KARTE-MAIL-KURZ */
function karteMailHtml(env, o) {
  // o: rec, vorlage, zahlart, cents (nach Abzug), abzug, faellig, zustimmung, hinweis, link(zahlungslink), url(Rechnung), stripeVersand
  const cfg = config(env);
  const c = o.rec;
  const link = \`\${cfg.siteOrigin}/termin-buchen.html?art=training&code=\${encodeURIComponent(c.code)}\`;
  const abzug = Number(o.abzug) > 0 ? Number(o.abzug) : 0;
  const vars = {
    karte: c.label, einheiten: c.sessions_total, einheitspreis: karteEurKurz(c.unit_cents), betrag: karteEurKurz(o.cents),
    faellig: o.faellig ? fmtDate(o.faellig) : '', code: c.code, name: firstName(c.buyer_name),
  };
  let intro = String(karteFill(o.vorlage.mail_intro, vars) || '').trim();
  intro = intro.charAt(0).toUpperCase() + intro.slice(1);
  let zahlText = o.zahlart === 'lastschrift' ? o.vorlage.mail_lastschrift : o.zahlart === 'ueberweisung' ? o.vorlage.mail_ueberweisung : o.vorlage.mail_bezahlt;
  zahlText = karteFill(zahlText, vars);
  if (o.link) zahlText = \`Der Betrag von \${karteEurKurz(o.cents)} ist bis zum \${o.faellig ? fmtDate(o.faellig) : 'Fälligkeitsdatum'} offen. Du kannst ihn über den Link bei der Rechnung bezahlen (Lastschrift oder Überweisung).\`;
  const zeile = (l, w) => \`<div style="font-size:15px;line-height:1.5;color:#3D4048;margin-top:6px"><span style="color:#6B6F78">\${l}</span> &middot; \${w}</div>\`;
  const kasten = \`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F5EF;border-left:5px solid #EFB92E"><tr><td style="padding:14px 20px 16px">
      <div style="font-size:18px;font-weight:800;color:#15171C">\${esc(c.label)}</div>
      \${zeile('Einheiten', esc(String(c.sessions_total)))}
      \${zeile('Einlösbar bis', esc(fmtDate(c.expires)))}
      \${abzug ? zeile('Probetraining', 'minus ' + esc(fmtEur(abzug)) + ' angerechnet') : ''}
    </td></tr></table>\`;
  const termine = Array.isArray(o.termine) ? o.termine : [];
  const tag = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('de-DE', { weekday: 'short', timeZone: 'Europe/Berlin' });
  const terminBlock = termine.length ? \`<p style="margin:22px 0 8px;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#6B6F78">\${termine.length === 1 ? 'Dein Termin' : 'Deine Termine'}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\${termine.map((t) => \`<tr><td style="padding:9px 0;border-bottom:1px solid #E6E2D8;font-size:15px;line-height:1.45;color:#15171C"><b>\${esc(tag(t.date))}, \${esc(fmtDate(t.date))}</b> &middot; \${esc(t.start)}&ndash;\${esc(t.end)} Uhr<br><span style="color:#6B6F78;font-size:14px">\${esc(t.place && t.city && t.place.indexOf(t.city) === -1 ? t.city + ' · ' + t.place : (t.place || t.city || ''))}</span></td></tr>\`).join('')}</table>\` : '';
  const zahlung = o.stripeVersand || o.zahlart === 'bar' && !o.url ? '' :
    \`<p style="margin:16px 0 0;font-size:14px;line-height:1.55;color:#3D4048">\${o.link ? zahlText : esc(zahlText)}\${o.url && o.zahlart !== 'bar' && (o.zahlart === 'ueberweisung' || o.link) ? \` <a href="\${esc(o.url)}" style="color:#B68500;font-weight:700">Rechnung ansehen</a>\` : ''}</p>\`;
  const knopf2 = \`<p style="margin:12px 0 6px;text-align:center"><a href="\${esc(cfg.siteOrigin)}/mitglied.html" style="display:block;border:2px solid #15171C;color:#15171C;text-decoration:none;font-weight:800;font-size:14px;letter-spacing:.06em;padding:13px 20px;text-transform:uppercase">Zum Mitgliederbereich</a></p>
    <p style="margin:0 0 4px;font-size:13px;text-align:center;color:#9AA0AB">Dort siehst du deine Termine. Anmeldung mit deiner E-Mail-Adresse, du bekommst einen Code per Mail.</p>\`;
  const knopfHaupt = \`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0"><tr><td align="center" bgcolor="#EFB92E" style="background-color:#EFB92E"><a href="\${esc(cfg.siteOrigin)}/mitglied.html" style="display:block;background-color:#EFB92E;color:#15171C;font-weight:800;text-decoration:none;text-align:center;padding:16px 20px;letter-spacing:.06em;text-transform:uppercase;font-size:15px">Zum Mitgliederbereich</a></td></tr></table>
    <p style="margin:8px 0 12px;font-size:13px;text-align:center;color:#9AA0AB">Dort siehst du deine Termine und kannst sie verschieben. Anmeldung mit deiner E-Mail-Adresse, du bekommst einen Code per Mail.</p>\`;
  const klein = 'font-size:12px;line-height:1.55;color:#6B6F78';
  const inner = \`
    <p style="margin:0 0 14px">Hallo \${esc(firstName(c.buyer_name))},</p>
    <p style="margin:0 0 18px">\${esc(intro)}</p>
    \${o.hinweis ? \`<p style="margin:0 0 18px;padding:12px 16px;background:#F7F5EF;color:#3D4048">\${esc(o.hinweis)}</p>\` : ''}
    \${kasten}
    \${terminBlock}
    \${zahlung}
    \${termine.length ? '' : \`    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 0"><tr><td align="center" bgcolor="#EFB92E" style="background-color:#EFB92E">
      <a href="\${esc(link)}" style="display:block;background-color:#EFB92E;color:#15171C;font-weight:800;text-decoration:none;text-align:center;padding:16px 20px;letter-spacing:.06em;text-transform:uppercase;font-size:15px">Ersten Termin buchen</a>
    </td></tr></table>\`}
    \${termine.length ? knopfHaupt : knopf2}
    \${termine.length && c.sessions_total > termine.length ? \`<p style="margin:0 0 4px;font-size:13px;text-align:center"><a href="\${esc(link)}" style="color:#B68500;font-weight:700">Weitere Termine buchen</a></p>\` : ''}
    <p style="margin:14px 0 6px;\${klein}">Termine kannst du bis zu \${MOVE_HOURS} Stunden vorher verschieben.</p>
    <p style="margin:0 0 6px;\${klein}"><b style="color:#15171C">Im Anhang:</b> \${termine.length ? 'Kalenderdateien (.ics) zum Eintragen deiner Termine und die ' : 'die '}Widerrufsbelehrung mit Muster-Widerrufsformular (PDF). Bitte bewahre sie auf.</p>\`;
  const pdf = o.zustimmung ? 'Widerrufsbelehrung-Fitness-Donner.pdf' : 'Widerrufsbelehrung-Personal-Training.pdf';
  return {
    betreff: karteFill(o.vorlage.mail_betreff, vars),
    html: mailShellNeu(c.label + ' aktiv', inner, env),
    anhang: [{ path: \`\${cfg.siteOrigin}/pdf/\${pdf}\`, filename: 'Widerrufsbelehrung Fitness Donner.pdf' }],
  };
}

`;
const TERMINE_PRUEFEN = `
    // Termine gleich beim Ausstellen (TERMINE-BEI-KARTE): erst prüfen, dann erst Rechnung und Karte anlegen
    const terminListe = [];
    if (Array.isArray(body.termine) && body.termine.length) {
      if (zahlart === 'qr' || zahlart === 'offen') return json({ error: 'Termine gleich beim Ausstellen gehen nur bei Überweisung, Lastschrift oder bar.' }, 400);
      if (body.termine.length > karte.sessions) return json({ error: \`Die Karte hat nur \${karte.sessions} Einheiten, du hast \${body.termine.length} Termine gewählt.\` }, 400);
      const gesehen = new Set();
      for (const t of body.termine) {
        const z = terminZeit({ neuDate: t.date, start: t.start, minutes: t.minutes }, 60, false);
        if (z.error) return json({ error: z.error }, 400);
        const ort = terminOrt(t.ort, null);
        const slotId = \`\${slotPrefix(ort.city)}-\${z.start.replace(':', '')}-\${z.minutes}\`;
        const bkey = \`booking:\${z.date}:\${slotId}\`;
        if (gesehen.has(bkey) || await env.VOUCHERS.get(bkey)) return json({ error: 'Genau zu dieser Zeit gibt es schon einen Termin.' }, 409);
        gesehen.add(bkey);
        if (body.termine_force !== true) {
          const konflikte = await terminKonflikte(env, z.date, z.start, z.end, null);
          if (konflikte.length) return json({ error: \`\${z.date.split('-').reverse().join('.')} \${z.start}: \${konflikte.join(' ')}\`, konflikt: true }, 409);
        }
        terminListe.push({ date: z.date, start: z.start, end: z.end, minutes: z.minutes, city: ort.city, place: ort.place, ort: ort.city });
      }
    }

`;
const TERMINE_BUCHEN = `
    let terminErgebnis = 0, terminFehler = '';
    let terminIcs = [];
    if (terminListe.length) {
      try {
        const tr = await terminEintragenMehrere({ art: 'karte', code, name, email, phone: '', termine: terminListe.map((t) => ({ date: t.date, start: t.start, minutes: t.minutes, ort: t.ort })), mail: false, hinweis: '', mitOffenen: false, force: true }, env);
        const trj = await tr.json();
        if (tr.status >= 400 || !trj || trj.ok === false || trj.error) { terminFehler = 'Die Termine konnten nicht eingetragen werden: ' + String((trj && trj.error) || 'unbekannter Fehler') + ' Bitte prüfe die Termine in der Verwaltung.'; terminListe.length = 0; }
        else {
          terminErgebnis = Number(trj.count) || terminListe.length;
          try {   // Kalenderdateien aus den gerade angelegten Terminen
            for (const t of terminListe) {
              const raw = await env.VOUCHERS.get(\`booking:\${t.date}:\${slotPrefix(t.city)}-\${t.start.replace(':', '')}-\${t.minutes}\`);
              if (!raw) continue;
              const a = icsAttachment(JSON.parse(raw), env)[0];
              a.filename = \`Termin-\${t.date}-\${t.start.replace(':', '')}.ics\`;
              terminIcs.push(a);
            }
          } catch (err) { console.error('Karte: Kalenderdatei', err); terminIcs = []; }
        }
      } catch (err) { console.error('Karte: Termine fehlgeschlagen', err); terminFehler = 'Die Termine konnten nicht eingetragen werden. Bitte prüfe die Termine in der Verwaltung.'; terminListe.length = 0; }
    }
`;
const VORSCHAU_HELFER = `/* TERMINE-BEI-KARTE: Termine aus dem Formular fuer die Mail-Vorschau (ohne Pruefung gegen den Kalender) */
function karteVorschauTermine(body) {
  const out = [];
  for (const t of (Array.isArray(body && body.termine) ? body.termine : []).slice(0, 12)) {
    const z = terminZeit({ neuDate: t && t.date, start: t && t.start, minutes: t && t.minutes }, 60, true);
    if (z.error) continue;
    const ort = terminOrt(t.ort, null);
    out.push({ date: z.date, start: z.start, end: z.end, city: ort.city, place: ort.place });
  }
  return out;
}

`;
function funktion(src, name) {
  const re = new RegExp('(?:^|[;}\\s])((?:async\\s+)?function\\s+' + name + '\\s*\\()', 'g');
  const hits = [...src.matchAll(re)];
  if (hits.length !== 1) throw new Error(name + ': ' + hits.length + ' Treffer');
  const a = hits[0].index + hits[0][0].indexOf(hits[0][1]);
  const rest = src.slice(a + 20);
  const m = rest.search(/\n(?:async\s+)?function\s+[A-Za-z_$]/);
  const b = m < 0 ? src.length : a + 20 + m + 1;
  return { a, b };
}
function ersetze(body, muster, ersatz, soll, name) {
  const n = typeof muster === 'string' ? body.split(muster).length - 1 : (body.match(new RegExp(muster.source, 'g')) || []).length;
  if (n !== soll) throw new Error(name + ': Muster ' + String(muster).slice(0, 60) + ' kommt ' + n + 'x vor (erwartet ' + soll + ')');
  return typeof muster === 'string' ? body.split(muster).join(ersatz) : body.replace(muster, () => ersatz);
}
function transform(src, opt) {
  if (src.includes('KARTE-MAIL-KURZ')) throw new Error('schon eingespielt');
  if (!src.includes('MAIL-PT-GUTSCHEIN-NEU')) throw new Error('mailShellNeu fehlt');
  const report = {};
  // 1) Stripe-Fix
  let f = funktion(src, 'karteRechnungErstellen');
  let body = src.slice(f.a, f.b);
  body = ersetze(body, "it.set('unit_amount', String(", "it.set('unit_amount_decimal', String(", opt && opt.lokal ? 0 : 1, 'karteRechnungErstellen');
  let s = src.slice(0, f.a) + body + src.slice(f.b);
  report.stripeFix = 'ok';
  // 2) Rufer: Anhang der Mail mitschicken
  let rufer = 0;
  for (const name of ['karteNeu', 'karteQrAbschluss']) {
    f = funktion(s, name);
    body = s.slice(f.a, f.b);
    if (!body.includes('karteMailHtml(')) throw new Error(name + ': kein karteMailHtml');
    body = ersetze(body, 'attachments: anhang }', 'attachments: anhang.concat(m.anhang || []) }', 1, name);
    s = s.slice(0, f.a) + body + s.slice(f.b);
    rufer++;
  }
  report.rufer = rufer;
  // 3) neue Funktion, alte als karteMailHtmlAlt
  f = funktion(s, 'karteMailHtml');
  body = s.slice(f.a, f.b);
  body = body.replace(/function\s+karteMailHtml\s*\(/, 'function karteMailHtmlAlt(');
  s = s.slice(0, f.a) + NEUE_FUNKTION + body + s.slice(f.b);
  report.karteMailHtml = 'ok';
  // 4) Termine gleich beim Ausstellen
  f = funktion(s, 'karteNeu');
  body = s.slice(f.a, f.b);
  body = ersetze(body, /\n(\s*)const sperre = `karte:sperre:\$\{email\}:\$\{body\.card\}`;/, (opt && opt.keineTermine) ? '$&' : '\n' + TERMINE_PRUEFEN + '    const sperre = `karte:sperre:${email}:${body.card}`;', 1, 'karteNeu');
  body = ersetze(body, 'await karteZahlartSpeichern(env, email, zahlart);', 'await karteZahlartSpeichern(env, email, zahlart);\n' + TERMINE_BUCHEN, 1, 'karteNeu');
  body = ersetze(body, 'const m = karteMailHtml(env, {', 'const m = karteMailHtml(env, {\n          termine: terminListe,', 1, 'karteNeu');
  body = ersetze(body, 'attachments: anhang.concat(m.anhang || []) }', 'attachments: anhang.concat(m.anhang || [], terminIcs) }', 1, 'karteNeu');
  body = ersetze(body, /return json\(\{\s*ok: true, code,/, 'return json({\n      ok: true, termine: terminErgebnis, termine_fehler: terminFehler, code,', 1, 'karteNeu');
  s = s.slice(0, f.a) + body + s.slice(f.b);
  f = funktion(s, 'karteVorschau');
  body = s.slice(f.a, f.b);
  body = ersetze(body, 'karteMailHtml(env, {', 'karteMailHtml(env, {\n      termine: karteVorschauTermine(body),', 1, 'karteVorschau');
  s = s.slice(0, f.a) + body + s.slice(f.b);
  f = funktion(s, 'karteMailHtml');
  s = s.slice(0, f.a) + VORSCHAU_HELFER + s.slice(f.a);
  report.termine = 'ok';
  return { src: s, report };
}
module.exports = { transform };
