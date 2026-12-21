# Plan: Testumgebung (Staging) für fitnessdonner.de

Stand 21.12.2026 · Nur Plan, noch nichts umgesetzt.

Ziel: Jede Änderung läuft zuerst in einer Kopie, die wie die echte Seite funktioniert, aber kein echtes Geld bewegt,
keine echten Kunden anschreibt und keine echten Termine blockiert. Erst wenn dort alles passt, gibt Niklas frei.

## Überblick

| Teil | Live (heute) | Test (neu) |
|---|---|---|
| Website | fitnessdonner.de (GitHub Pages, Branch `main`) | Vorschau je Pull Request bei Cloudflare Pages, z. B. `<branch>.fitnessdonner-test.pages.dev` |
| Buchungs-Worker | `fitnessdonner-gutscheine` | `fitnessdonner-gutscheine-test` |
| Chat-Worker | `fitnessdonner-chat` | `fitnessdonner-chat-test` (optional, kleines Tageslimit) |
| Daten (KV) | `VOUCHERS`, `CHAT_KV` | eigene, leere Namespaces `VOUCHERS_TEST`, `CHAT_KV_TEST` |
| Zahlungen | Stripe Live-Modus | Stripe **Testmodus** (Testkarten, kein echtes Geld) |
| Mails | Resend, an Kunden | Resend mit eigenem Schlüssel, **alle Mails gehen nur an Niklas' Testadresse** |
| Kalender | Niklas' Google-Kalender | eigener Testkalender, für das Dienstkonto freigegeben |

## Schritt 1: Test-Worker (Cloudflare)

1. In Cloudflare zwei KV-Namespaces anlegen: `VOUCHERS_TEST`, `CHAT_KV_TEST`.
2. In `worker/gutscheine/wrangler.toml` eine Umgebung `[env.test]` ergänzen: eigener Name
   (`fitnessdonner-gutscheine-test`), die Test-KV-ID, **keine Zeitpläne** oder nur zum gezielten Testen, und eine
   Variable `TESTMODUS = "1"`. Gleiches für den Chat mit Dienstbindung auf den Test-Worker.
3. Secrets für den Test-Worker getrennt setzen: `STRIPE_SECRET_KEY` (sk_test…), `STRIPE_WEBHOOK_SECRET` (vom
   Test-Webhook), eigenes `ADMIN_PASSWORT`, `RESEND_API_KEY` (eigener Schlüssel), `GOOGLE_SA_KEY` (darf gleich sein,
   wenn der Testkalender freigegeben ist). Niemals Live-Schlüssel im Test-Worker.
4. Kleine Code-Änderung: Wenn `TESTMODUS = "1"`, leitet der Worker **jede** Mail an eine feste Testadresse um und
   setzt „[TEST]“ in den Betreff. Den Mechanismus gibt es im Code schon für Mailtests (`__testTo`); er muss nur
   über die Variable eingeschaltet werden. Außerdem eine Variable `GOOGLE_CALENDAR_ID` mit dem Testkalender.
5. Die GitHub Action erweitern: Bei jedem Pull Request mit Worker-Änderung wird der Test-Worker automatisch
   aktualisiert (Umgebung `test`, eigener Cloudflare-Token, **ohne** Freigabeklick, weil dort nichts Echtes passiert).
   Live bleibt wie heute: erst nach Merge und Klick auf „Review deployments“.

## Schritt 2: Stripe-Testmodus

1. Im Stripe-Dashboard oben auf „Testmodus“ schalten. Dort gibt es eigene Schlüssel (sk_test…).
2. Unter Entwickler → Webhooks einen Test-Endpunkt anlegen:
   `https://fitnessdonner-gutscheine-test.<konto>.workers.dev/api/webhook`, gleiche Ereignisse wie live
   (`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `…_failed`, `invoice.paid`).
3. Bezahlen mit Stripe-Testkarten (z. B. 4242 4242 4242 4242). SEPA, PayPal und Fehlschläge lassen sich dort
   ebenfalls simulieren.

## Schritt 3: Vorschau der Website

1. Cloudflare Pages mit diesem Repo verbinden (Projekt z. B. `fitnessdonner-test`), Ausgabeordner = Hauptordner,
   kein Build nötig. Pages baut für **jeden Branch und Pull Request** automatisch eine eigene Vorschau-Adresse.
   GitHub Pages für fitnessdonner.de bleibt unverändert.
2. Die Vorschau muss mit dem **Test-Worker** sprechen. Dafür eine kleine Datei `api-config.js` einführen, die auf
   allen Seiten zuerst geladen wird: auf fitnessdonner.de die Live-Adresse, auf `*.pages.dev` und `localhost` die
   Test-Adresse. Heute steht die Worker-Adresse in rund 36 Dateien fest drin; die werden einmalig auf
   `window.FD_API_BASE` umgestellt (viele Skripte können das schon).
3. Der Test-Worker erlaubt als Herkunft nur `*.fitnessdonner-test.pages.dev` und `localhost` (Variable
   `KURS_ORIGINS` bzw. eine neue Variable für die übrigen Endpunkte).
4. Vorschau-Seiten mit `noindex` ausliefern (Datei `_headers` mit `X-Robots-Tag: noindex` für `*.pages.dev`) und
   optional per Cloudflare Access nur für Niklas freigeben.

## Ablauf danach

1. Änderung auf einem Branch → Pull Request.
2. Automatisch: Prüfung, Test-Worker aktualisiert, Vorschau-Link der Website im Pull Request.
3. Niklas klickt den Vorschau-Link, bucht mit Testkarte, schaut die Test-Mails an (Handy und Desktop).
4. Passt alles: Zusammenführen → Website live → Worker per „Review deployments“ live.

## Aufwand und Kosten

- Einrichtung: etwa ein halber Tag (Schritte 1–3), davon ca. 1 Stunde Klicks bei Niklas in Cloudflare, Stripe
  und GitHub (Schlüssel anlegen kann nur er).
- Laufende Kosten: keine zusätzlichen bei normalem Testumfang (Cloudflare Workers/Pages/KV und Stripe-Testmodus
  sind im bestehenden Rahmen bzw. kostenlos; Resend zählt Testmails mit).

## Offene Fragen an Niklas

- Welche Adresse soll alle Test-Mails bekommen?
- Soll die Vorschau nur für dich sichtbar sein (Cloudflare Access) oder reicht ein schwer zu erratender Link?
- Sollen die Zeitpläne (Erinnerungen, Gutschein-Versand) im Test laufen? Empfehlung: aus, nur bei Bedarf von Hand.
