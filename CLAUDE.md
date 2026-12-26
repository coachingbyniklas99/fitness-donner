# CLAUDE.md – Arbeitsanleitung für fitnessdonner.de

Verbindliche Fakten (Preise, Orte, Regeln, Wortwahl): **`docs/FAKTEN.md`**. Bei Widerspruch gilt die Faktenliste.
Weitere Pflichtlektüre vor Worker-Änderungen: `worker/LIVE-STAND.md`, `worker/GITHUB-DEPLOY.md`.
Offene Sicherheitspunkte: `SICHERHEITSBERICHT.md`. Geplante Testumgebung: `docs/PLAN-TESTUMGEBUNG.md`.

## Regeln (immer)

- **Das Repo ist öffentlich.** Alles hier ist auch unter fitnessdonner.de/… abrufbar. Nichts Vertrauliches ablegen:
  keine Secrets, API-Keys, Passwörter, Kundendaten, Exporte, Screenshots aus der Verwaltung.
- **Niemals auf `main` pushen.** `main` ist live (Website nach 1–2 Minuten). Arbeiten nur auf einem eigenen
  Branch (`claude/…`) und am Ende ein Pull Request. Zusammenführen macht Niklas.
- **Nichts deployen, keine Deployments freigeben** („Review deployments“ klickt nur Niklas).
- Secrets nur mit Namen nennen, nie Werte ausgeben. Kundendaten nie ausgeben oder speichern.
- Bei Unklarheiten fragen statt raten. Niklas ist kein Programmierer: in einfachen Worten erklären, auf Deutsch.
- Nichts geht live ohne Niklas' ausdrückliches „ja“. Vorher Vorschau zeigen (Handy und Desktop).

## Architektur

| Teil | Wo | Was |
|---|---|---|
| Website | Hauptordner (`*.html`, `*.css`, `*.js`), GitHub Pages, Domain in `CNAME` | Statische Seiten. Bilder in `mail/`, `mailbilder/`, `partner/`, `video/`, `werbung/`; PDFs in `pdf/` (werden von Mails angehängt, müssen online bleiben). |
| Worker `fitnessdonner-gutscheine` | `worker/gutscheine/worker.js` + `wrangler.toml` | Das ganze Backend: Gutscheine, PT-Buchung, Karten, Kurse, Mitgliederbereich, Verwaltung, Mails (Resend), Stripe, Google-Kalender, Bewertungen, Push. Eine Datei, ca. 13.000 Zeilen. Daten in KV `VOUCHERS`. |
| Worker `fitnessdonner-chat` | `worker/chat/worker.js` + `wrangler.toml` | Chatbot „Donny“ (Anthropic). Zähler in KV `CHAT_KV`, liest Preise über die Dienstbindung `BUCHUNG`. |
| Deployment | `.github/workflows/worker-deploy.yml`, `.github/scripts/live-pruefen.py` | Prüfen bei PR, Live-Schalten nach Merge + Freigabe in Umgebung `live`. |
| Archiv | `worker/worker-code-*.js`, `worker/live-stand/`, `worker/patches/`, `worker/src/`, `worker/test/` | Alte Stände und Patch-Bausteine. **Nicht** der Live-Code. `ALT-wrangler.toml.nicht-benutzen` nicht verwenden. |

Wichtige Seiten: `gutschein*.html` + `auspacken.html` (Gutscheine), `termin-buchen.html` / `termin-verschieben.html` /
`termin-bestaetigt.html` (Personal Training), `kurs-buchen.html` / `kurs-buchung.html` / `kurse.html` (Kurse),
`mitglied.html` (Mitgliederbereich, App „FD Member Area“, `mitglied-sw.js`), `admin.html` + `admin-*.js`
(Verwaltung, `admin-sw.js`), `widerruf.html`, `abmelden.html`, `datenschutz.html`.
Die Seiten rufen den Worker unter `https://fitnessdonner-gutscheine.coaching-by-niklas99.workers.dev` auf
(fest eingetragen in vielen Dateien; teils über `window.FD_API_BASE` überschreibbar).

## Worker-Endpunkte (`fitnessdonner-gutscheine`)

Öffentlich (CORS nur fitnessdonner.de, Kurs-Endpunkte zusätzlich Variable `KURS_ORIGINS`):

- Gutscheine: `POST /api/checkout`, `GET /api/voucher` (session_id oder Code+Token), `GET /api/voucher-pdf` (Code+Token)
- PT-Buchung: `GET /api/slots`, `POST /api/book`, `POST /api/karte` (Karte kaufen), `POST /api/redeem-check`,
  `GET /api/booking` (nach Zahlung), `GET /api/termin`, `POST /api/verschieben`, `POST /api/release`
- Sonstiges: `POST /api/webhook` (Stripe), `GET /api/bewertungen`, `POST /api/widerruf`, `POST /api/abmelden`
- Kurse unter `/api/kurse/…`: Liste (`GET /api/kurse`), `earlybird`, `praemie`, `checkout`, `gutschein`, `warteliste`,
  `warteliste-austragen`, `release`, `bestellung` (+ `.ics`), `aktion`, `inklusiv(-check)`, `bild`, `kalender.ics` (mit Token)
- Mitgliederbereich unter `/api/kurse/…`: `karte-code-senden`, `karte-code-pruefen` (Login per E-Mail-Code),
  `karte`, `karte-buchen`, `karte-absagen`, `karte-absage-gebuehr`, `karte-profil`, `karte-pt`, `karte-pt-absagen`,
  `push-key`, `karte-push`

Verwaltung `/api/admin/…` (alles außer `login` braucht das Admin-Token im Header `Authorization: Bearer …`):
`login`, `state`, `block`, `unblock`, `cancel`, `codes`, `code`, `settings`, `issue`, `release` sowie die Bereiche
`kurse/…`, `wv/…` (Wiedervorlage), `infobox/…`, `kunde2/…`, `karte/…`, `rechnung/…`, `kunden/…`, `push/…`,
`termin/…`, `probe/…`.

Zeitpläne (UTC, in `wrangler.toml`): `10 7 * * *` Morgenlauf (Erinnerungen, Wiedervorlage, Aufräumen, Bewertungen),
`*/15 * * * *` Gutscheine zur Wunschzeit, `17 * * * *` Kurs-Lauf.

Chat-Worker: `POST /api/chat`, `GET /` (Lebenszeichen).

## Datenflüsse

- **PT-Termin:** `termin-buchen.html` → `POST /api/book` → Termin 30 Min. reserviert → Stripe Checkout →
  `POST /api/webhook` (`checkout.session.completed`, Signatur geprüft) → Buchung bestätigt → Google-Kalender,
  Mail an Kunde und Niklas (Resend). Mit Karte/Gutschein ohne Restbetrag: sofort bestätigt, ohne Stripe.
  Lastschrift: Termin steht sofort, `async_payment_succeeded/failed` setzt später den Zahlstatus.
- **Gutschein:** `gutschein.html` → `POST /api/checkout` → Stripe → Webhook → Gutschein `voucher:FD-…` in KV →
  Mail mit PDF/Klappkarte (sofort oder zur Wunschzeit per Cron).
- **Kurs:** `kurs-buchen.html` → `POST /api/kurse/checkout` → Stripe (`metadata.kind=kurs`) → Webhook → Mail.
- **Karte in der Verwaltung:** `admin/karte/neu` → Stripe-Rechnung → `invoice.paid` setzt Status.
- **Absagegebühr:** Mitgliederbereich → Stripe (`kind=absagegebuehr`) → Webhook → Einheit gutgeschrieben.

## Secrets (nur Namen; Werte stehen ausschließlich in Cloudflare bzw. GitHub)

- Worker `fitnessdonner-gutscheine`: `ADMIN_PASSWORT`, `ANTHROPIC_API_KEY`, `GOOGLE_PLACES_KEY`, `GOOGLE_SA_KEY`,
  `RESEND_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`; optional `WV_SECRET`.
- Worker `fitnessdonner-chat`: `ANTHROPIC_API_KEY`.
- GitHub, Umgebung `live`: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Klartext-Variablen stehen in den `wrangler.toml`. **Neue Variablen, Zeitpläne, Bindings zuerst dort eintragen**,
  sonst löscht das nächste Deployment sie.

## Deploy-Ablauf

1. Branch → Änderung → Pull Request. Die Action prüft Syntax und macht einen Trockenlauf (nichts geht live).
2. Niklas führt zusammen. **Website** ist dann sofort live (GitHub Pages).
3. **Worker:** Action wartet auf Freigabe in Umgebung `live`, prüft dann, ob Live vom Repo abweicht, deployt und
   vergleicht Live == Repo. Notfall: Rollback in Cloudflare (Worker → Deployments).
4. Wenn Website und Worker zusammen geändert werden: erst Worker live, dann Website.
5. Nach jeder Worker-Änderung `worker/LIVE-STAND.md` ergänzen.

## So testet man Änderungen

- **Syntax:** `cp worker/gutscheine/worker.js /tmp/w.mjs && node --check /tmp/w.mjs` (gleich für `chat`).
- **Trockenlauf wie in der Action:** `cd worker/gutscheine && npx --yes wrangler@4.176.1 deploy --dry-run --outdir /tmp/dry`
  (braucht keine Zugangsdaten, lädt nichts hoch).
- **Website lokal:** im Hauptordner `python3 -m http.server 8000`, dann `http://localhost:8000/…` öffnen; am Handy-
  und Desktop-Format prüfen (z. B. Playwright-Screenshots). Achtung: Buchungs- und Mitgliederseiten sprechen dabei
  mit dem **echten** Worker. Nichts absenden, was echte Buchungen, Zahlungen oder Mails auslöst.
- **Tests:** `worker/test/*.mjs` gehören zu alten Ständen (`worker/src`, `worker-code-25`) und testen nicht den
  Live-Code. Neue Tests mit Mock-KV nach diesem Muster schreiben und auf `worker/gutscheine/worker.js` richten.
- Eine echte Testumgebung (Test-Worker, Stripe-Testmodus) gibt es noch nicht, siehe `docs/PLAN-TESTUMGEBUNG.md`.
