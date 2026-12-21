# Testumgebung: so richtest du sie ein

Stand 21.12.2026. Ziel: Jede Änderung kannst du erst in einer Kopie ausprobieren. Dort fließt kein echtes Geld,
kein echter Kunde bekommt eine Mail und dein Kalender bleibt unberührt.

| | Echt (live) | Test |
|---|---|---|
| Website | fitnessdonner.de | `fitnessdonner-test.pages.dev` und pro Pull Request eine eigene Vorschau-Adresse |
| Buchungs-Worker | `fitnessdonner-gutscheine` | `fitnessdonner-gutscheine-test` |
| Chat Donny | `fitnessdonner-chat` | `fitnessdonner-chat-test` (optional) |
| Daten | KV `VOUCHERS` | eigener, leerer KV `fitnessdonner-test-vouchers` (legt die Action selbst an) |
| Zahlungen | Stripe live | Stripe **Testmodus** (Testkarte 4242 4242 4242 4242) |
| Mails | an Kunden | **nur an deine Testadresse**, Betreff beginnt mit „[TEST]“ |
| Kalender | dein Google-Kalender | keiner (Test-Termine landen nie in deinem Kalender) |

## Was schon fertig ist (im Code)

- Der Worker kennt einen Testmodus (Variable `TESTMODUS = "1"`, nur im Test-Worker gesetzt). Dann gehen alle Mails
  nur an `TEST_MAIL_AN`. Ist ein Live-Schlüssel von Stripe eingetragen, verweigert der Test-Worker jede Arbeit.
- `wrangler.toml` hat einen Teil `[env.test]` für beide Worker. Der Live-Teil ist unverändert.
- Die GitHub Action aktualisiert bei jedem Pull Request den Test-Worker. Live geht weiter nur nach Zusammenführen
  und deinem Klick auf „Review deployments“.
- `_worker.js` sorgt dafür, dass die Vorschau-Seiten mit dem Test-Worker sprechen und Google sie nicht aufnimmt.
  Auf fitnessdonner.de wird diese Datei nie ausgeführt.

## Stand (21.12.2026)

Erledigt: GitHub-Umgebung „test“ mit `CLOUDFLARE_ACCOUNT_ID` und `CLOUDFLARE_API_TOKEN`, Pages-Projekt `fitnessdonner-test`, Stripe-Test-Webhook. Secrets im Test-Worker gesetzt. Testbuchung mit Stripe-Testkarte bezahlt, Webhook und [TEST]-Mail funktionieren. Einrichtung abgeschlossen.

## Was du einmal klicken musst (ca. 30 Minuten)

### 1. GitHub: Umgebung „test“ anlegen
1. github.com/coachingbyniklas99/fitness-donner → **Settings** → **Environments** → **New environment**, Name `test`.
2. Keine „Required reviewers“ setzen (dort passiert nichts Echtes).
3. Unter **Environment secrets** zwei Secrets anlegen, mit denselben Werten wie in der Umgebung `live`:
   `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID`.

Hinweis: Ein Cloudflare-Token lässt sich nicht auf einzelne Worker beschränken. Wer Pull Requests in diesem Repo
öffnen darf, kann damit grundsätzlich auch den Live-Worker erreichen. Solange nur du (und Claude nach deinen Regeln)
Pull Requests öffnest, ist das in Ordnung.

### 2. Cloudflare Pages: Vorschau der Website
1. dash.cloudflare.com → **Workers & Pages** → **Erstellen** → Reiter **Pages** → **Mit Git verbinden**.
2. Repo `fitness-donner` wählen. Projektname genau: `fitnessdonner-test`.
3. Produktionszweig `main`. Framework „Keins“, Build-Befehl leer lassen, Ausgabeverzeichnis `/`.
4. Speichern. Ab jetzt bekommt jeder Pull Request automatisch eine eigene Vorschau-Adresse; Cloudflare schreibt
   sie als Kommentar in den Pull Request.
5. Optional, empfohlen: Im Pages-Projekt unter **Einstellungen** → **Zugriffsrichtlinie** die Vorschau nur für deine
   Mailadresse freigeben (Cloudflare Access, kostenlos).

### 3. Stripe: Testmodus
1. dashboard.stripe.com → oben rechts **Testmodus** einschalten.
2. **Entwickler** → **API-Schlüssel**: den geheimen Testschlüssel (beginnt mit `sk_test_`) kopieren.
3. **Entwickler** → **Webhooks** → **Endpunkt hinzufügen**:
   `https://fitnessdonner-gutscheine-test.coaching-by-niklas99.workers.dev/api/webhook`, dieselben Ereignisse wie
   beim Live-Webhook. Danach das Signing-Secret (`whsec_…`) kopieren.

### 4. Cloudflare: Secrets im Test-Worker
Der Test-Worker entsteht beim ersten Pull Request nach Schritt 1. Dann:
dash.cloudflare.com → **Workers & Pages** → `fitnessdonner-gutscheine-test` → **Einstellungen** →
**Variablen und Geheimnisse** → jeweils **Hinzufügen**, Typ **Geheimnis**:

| Name | Wert |
|---|---|
| `TEST_MAIL_AN` | die Adresse, an die alle Test-Mails gehen sollen |
| `ADMIN_PASSWORT` | ein **anderes** Passwort als live |
| `RESEND_API_KEY` | darf derselbe Schlüssel wie live sein (die Mails gehen trotzdem nur an dich) |
| `STRIPE_SECRET_KEY` | der `sk_test_…`-Schlüssel aus Schritt 3 (**nie** den Live-Schlüssel) |
| `STRIPE_WEBHOOK_SECRET` | das `whsec_…` aus Schritt 3 |

Optional für Donny im Test: beim Worker `fitnessdonner-chat-test` das Geheimnis `ANTHROPIC_API_KEY`.

## So läuft es danach
1. Claude baut eine Änderung auf einem Branch und öffnet einen Pull Request.
2. Automatisch: Prüfung, Test-Worker aktualisiert, Vorschau-Link der Website im Pull Request.
3. Du klickst den Vorschau-Link, buchst mit der Testkarte 4242 4242 4242 4242 (beliebiges Datum in der Zukunft,
   beliebige Prüfziffer) und schaust dir die Test-Mails an. Verwaltung: `…/admin.html` mit dem Test-Passwort.
4. Passt alles: Pull Request zusammenführen → Website live → Worker per „Review deployments“ live.

Ohne die Schritte oben passiert nichts Schlimmes: Die Action überspringt den Test-Teil dann einfach mit einem Hinweis.
