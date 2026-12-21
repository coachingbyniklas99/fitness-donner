# Sicherheitsbericht fitnessdonner.de

Stand: 21.12.2026 · Geprüft: Live-Code beider Worker im Repo (`worker/gutscheine/worker.js`, `worker/chat/worker.js`),
`admin.html` und `admin-*.js`, `datenschutz.html`, GitHub Action, die gesamte Git-Historie (615 Commits).
Nur Bericht, noch nichts geändert.

Hinweis: Dieser Bericht liegt öffentlich. Lücken sind deshalb nur so beschrieben, dass klar wird, *was* zu tun ist,
nicht *wie* man sie ausnutzt.

## Kurzfassung

- **Kritische Lücken: keine gefunden.** Es gibt keine offene Tür, durch die jemand ohne Weiteres an Kundendaten
  oder Geld kommt.
- **Gut gelöst:** Stripe-Signaturprüfung mit Schutz gegen wiederholte Nachrichten, keine Secrets im Code oder in der
  Historie, keine Kundendaten im Repo, Gutschein- und Kartencodes sind nicht erratbar, alle Verwaltungsfunktionen
  verlangen eine Anmeldung, Login-Code-Mails verraten nicht, wer Kunde ist.
- **Größte Baustellen:** (1) der Verwaltungszugang hängt an einem einzigen Passwort, das zusätzlich als Schlüssel für
  andere Dinge dient, (2) Zähler und Sperren laufen über einen Speicher, der für so etwas nicht verlässlich ist,
  (3) `main` ist nicht geschützt, (4) Aufbewahrung und Datenschutzerklärung passen nicht ganz zum tatsächlichen Stand.

| Nr. | Schweregrad | Thema |
|---|---|---|
| 1 | hoch | Verwaltungszugang: ein Passwort für alles |
| 2 | mittel | Zähler und Sperren über KV nicht verlässlich (Login-Codes, doppeltes Einlösen) |
| 3 | mittel | `main` ohne Schutz, Freigabe-Einstellungen nicht nachprüfbar |
| 4 | mittel | Kein allgemeiner Schutz vor Massenanfragen |
| 5 | mittel | Datenschutz: Löschfristen und Datenschutzerklärung unvollständig |
| 6 | mittel | Verwaltungsseite: Anmeldung 30 Tage im Browser, keine Content-Security-Policy |
| 7 | niedrig | Mitgliederbereich: Kartencode wirkt wie ein Passwort ohne Ablauf |
| 8 | niedrig | Chat kann durch Massenanfragen für den Tag lahmgelegt werden |
| 9 | niedrig | Aktionscodes und interne Angaben stehen im öffentlichen Code |
| 10 | niedrig | GitHub Action: kleinere Härtungen |

---

## 1. Verwaltungszugang: ein Passwort für alles — hoch

**Fundstelle:** `worker/gutscheine/worker.js`, `handleAdmin`, `adminLogin`, `adminSign`, `wvSecret`.

**Was ist los:** Die Verwaltung (`admin.html` und alle `/api/admin/…`) ist geschützt, und zwar durchgehend. Der
Schutz besteht aber nur aus dem einen Secret `ADMIN_PASSWORT`. Dasselbe Passwort ist außerdem der Schlüssel, mit dem
die 30-Tage-Anmeldung unterschrieben wird, und (solange `WV_SECRET` nicht gesetzt ist) auch der Schlüssel für die
Abmeldelinks in Werbemails. Die Sperre nach Fehlversuchen zählt je IP-Adresse.

**Risiko in einfachen Worten:** Wer das Passwort errät oder herausbekommt, sieht alle Kunden, Termine, Notizen und
kann Karten ausstellen oder Termine absagen. Ist das Passwort kurz oder ein normales Wort, ist das realistisch, weil
die Mehrfachnutzung des Passworts zusätzliche Angriffswege ermöglicht. Eine einmal ausgegebene Anmeldung lässt sich
nur zurücknehmen, indem man das Passwort ändert.

**Lösung:**
1. Sofort: `ADMIN_PASSWORT` auf ein langes Zufallspasswort setzen (mindestens 20 Zeichen, aus dem Passwort-Manager)
   und das Secret `WV_SECRET` mit einem eigenen Zufallswert anlegen. Danach „Version befördern“.
2. Code: eigenes Secret für die Anmelde-Unterschrift (z. B. `ADMIN_TOKEN_KEY`) statt des Passworts; Anmeldedauer
   kürzer (z. B. 7 Tage) und eine „überall abmelden“-Funktion.
3. Empfohlen: zweiten Faktor davor schalten, z. B. Cloudflare Access (kostenlos bis 50 Personen) vor die
   Verwaltungs-Endpunkte, dann ist Login nur noch mit Code aus der E-Mail oder per Google-Konto möglich.

## 2. Zähler und Sperren über KV nicht verlässlich — mittel

**Fundstelle:** `kursKarteBremse`, `mcCodePruefen`/`ptCodePruefen` (Fehlversuchszähler), `kursMitSperre`,
`handleCardMultiBook`, `applyVoucherRedemption`, `adminLogin` (Fehlversuche).

**Was ist los:** Fehlversuche, Mail-Limits, Sperren gegen gleichzeitiges Buchen und das Abziehen von Guthaben
werden im Cloudflare-KV gespeichert. KV ist für schnelle, gleichzeitige Änderungen nicht gebaut: Änderungen sind
erst nach bis zu etwa einer Minute überall sichtbar, und zwei gleichzeitige Anfragen können beide den alten Stand
lesen.

**Risiko in einfachen Worten:** Die Grenzen (z. B. 5 Versuche je Login-Code, 15 Fehlversuche je IP) gelten nicht
hart. Ein entschlossener Angreifer bekommt mehr Versuche als vorgesehen. Und wer einen gültigen Gutschein- oder
Kartencode hat, könnte ihn durch gleichzeitige Anfragen eventuell öfter einlösen, als Guthaben drauf ist.

**Lösung:** Für Zähler und Sperren Cloudflare Durable Objects (ein Objekt je Karte/Gutschein/E-Mail) oder die
eingebaute Rate-Limiting-Bindung von Workers nutzen. Guthaben-Abzug und Platzvergabe nur noch dort, damit
„lesen, prüfen, abziehen“ in einem Schritt passiert. Bis dahin: Einlösungen in der Verwaltung gelegentlich auf
Auffälligkeiten prüfen (mehr Einheiten genutzt als vorhanden).

## 3. `main` ohne Schutz, Freigabe nicht nachprüfbar — mittel

**Fundstelle:** GitHub-Einstellungen; `.github/workflows/worker-deploy.yml`.

**Was ist los:** Für `main` gibt es keine Schutzregel. Jeder Push dorthin (auch von einem Werkzeug oder einer
KI-Sitzung mit Schreibrecht, oder bei gestohlenem GitHub-Zugang) ist nach 1–2 Minuten live auf der Website. Die
Worker sind besser geschützt: Die Zugangsdaten liegen nur in der Umgebung `live`. Ob dort „Required reviewers“ und
eine Beschränkung auf den Branch `main` wirklich eingestellt sind, konnte ich von hier aus nicht nachsehen.

**Risiko in einfachen Worten:** Ein einziger versehentlicher oder böswilliger Push verändert die Website, z. B.
Buchungsseiten oder Zahlungslinks, ohne dass jemand drüberschaut.

**Lösung:**
1. GitHub → Settings → Rules → Rulesets: Regel für `main` mit „Require a pull request before merging“,
   „Block force pushes“, „Restrict deletions“. Niklas als Bypass, damit Notfälle möglich bleiben.
2. Settings → Environments → `live` prüfen: „Required reviewers: Niklas“, „Deployment branches: nur `main`“.
3. GitHub-Konto mit Zwei-Faktor-Anmeldung (App, nicht SMS) absichern, falls noch nicht geschehen.

## 4. Kein allgemeiner Schutz vor Massenanfragen — mittel

**Fundstelle:** `/api/book`, `/api/checkout`, `/api/karte`, `/api/kurse/checkout`, `/api/kurse/warteliste`,
`/api/redeem-check`, `/api/kurse/gutschein`, `findBooking` (Rückfall-Suche über alle Buchungen).

**Was ist los:** Nur Widerruf, Login und Admin-Login haben eine Bremse. Buchen reserviert einen Termin für 30
Minuten, ohne Prüfung, ob ein Mensch dahintersteht. Manche Abfragen sind für den Worker teuer, wenn man sie oft
und mit erfundenen Angaben stellt.

**Risiko in einfachen Worten:** Ein Bot könnte alle freien Termine immer wieder für je 30 Minuten blockieren, viele
Stripe-Zahlseiten anlegen oder das KV-Kontingent aufbrauchen. Echte Kunden finden dann keine Termine oder es
entstehen Kosten. Daten werden dabei nicht offengelegt.

**Lösung:** Cloudflare Turnstile (unsichtbarer Bot-Test, kostenlos) auf Buchungs-, Kauf- und Wartelisten-Formular;
im Worker eine Bremse je IP über die Rate-Limiting-Bindung; die Rückfall-Suche in `findBooking` entfernen, sobald
alle Buchungen einen Verweis haben.

## 5. Datenschutz: Löschfristen und Datenschutzerklärung — mittel

**Fundstelle:** `cleanupOldData`, KV-Schlüssel `kurs:*`, `voucher:*`, `infobox:*`, `push:*`, `kunde2`-Daten;
`wrangler.toml` (`[observability.logs] persist = true`); `datenschutz.html`.

**Was gespeichert wird (alles im KV `VOUCHERS` bei Cloudflare):**

| Daten | Inhalt | Wie lange heute |
|---|---|---|
| PT-Buchungen `booking:*` | Name, E-Mail, Telefon, Termin, Notiz „Worum geht es dir?“ (evtl. Gesundheitsdaten), Zahlstatus | gelöscht ab dem übernächsten Jahr, aber nur die ersten 1.000 Einträge je Lauf |
| Kursbestellungen, Kurskarten, Warteliste `kurs:*` | Name, E-Mail, Telefon, Termine, Erstattungen | **kein automatisches Löschen** |
| Gutscheine und PT-Karten `voucher:*` | Käufer, Empfänger, Nachricht, Einlösungen | **kein automatisches Löschen** |
| Kundenprofile, Stammdaten, Zahler `kunde2` | Name, Anschrift, Kontakt | **kein automatisches Löschen** |
| Infobox `infobox:*` | Notizen zu Kunden, KI-Auswertung | **kein automatisches Löschen** |
| Gesendete Mails | Mailinhalt | 3 Jahre |
| Widerrufe `widerruf:*` | Name, E-Mail, Vertrag, Nachricht | 3 Jahre nach Jahresende |
| Push-Anmeldungen, Mitglieder-Sitzungen | Geräteadresse, E-Mail | Sitzung 180 Tage, Push ohne Ende |
| Worker-Protokolle (Cloudflare Logs) | Fehlermeldungen, teils mit Buchungs- oder Stripe-Daten | nach Cloudflare-Vorgabe |
| Stripe, Resend, Google-Kalender | jeweils beim Anbieter | nach deren Fristen |

**Risiko in einfachen Worten:** Daten liegen länger als nötig und länger, als die Datenschutzerklärung verspricht
(„bis Ende des Folgejahres“). Die Datenschutzerklärung erwähnt außerdem den Mitgliederbereich (Login per Code,
Push-Mitteilungen) und die KI-Auswertung der Infobox (Notizen gehen an Anthropic, mit Websuche) noch nicht.
Das ist kein Hackerproblem, kann aber bei einer Beschwerde oder Prüfung Ärger geben.

**Lösung:**
1. Feste Fristen je Datenart festlegen (Steuerunterlagen liegen bei Stripe; im KV reichen meist 1–2 Jahre nach dem
   letzten Termin) und einen Aufräum-Lauf bauen, der alle Bereiche vollständig durchgeht.
2. Datenschutzerklärung ergänzen: Mitgliederbereich, Push, Infobox/KI; Rechtstext prüfen lassen.
3. Für die Infobox prüfen, ob es einen Auftragsverarbeitungsvertrag mit Anthropic gibt, und Gesundheitsangaben
   dort nur mit Einwilligung verarbeiten.
4. Protokolle: keine ganzen Stripe-Objekte oder Kundendaten mehr in Fehlermeldungen schreiben; ggf.
   `persist = false` oder kurze Aufbewahrung einstellen.

## 6. Verwaltungsseite: 30-Tage-Anmeldung, keine CSP — mittel

**Fundstelle:** `admin.html` (`localStorage`), `admin-*.js` (`innerHTML`), Funktion `esc`.

**Was ist los:** Kundennamen und -texte werden in der Verwaltung angezeigt. In den geprüften Stellen wird das
sauber maskiert. Es gibt aber viele Stellen, die HTML zusammenbauen, die Maskier-Funktion behandelt einfache
Anführungszeichen nicht, und es gibt keine Content-Security-Policy als zweite Sicherung. Die Anmeldung liegt 30
Tage im Browser.

**Risiko in einfachen Worten:** Rutscht irgendwann eine einzige ungeschützte Stelle durch, könnte ein präparierter
Name bei einer Buchung die Verwaltung übernehmen, sobald Niklas die Liste öffnet.

**Lösung:** Content-Security-Policy für `admin.html` und `mitglied.html` (nur eigene Skripte, keine Inline-Skripte
von außen), `esc` um `'` ergänzen, kürzere Anmeldedauer (siehe Nr. 1), neue Anzeigen bevorzugt mit `textContent`.

## 7. Mitgliederbereich: Kartencode als Dauer-Passwort — niedrig

**Fundstelle:** `mcCodePruefen`, `kursKarteOeffnen`, `ptCodePruefen`.

**Was ist los:** Der Login per E-Mail-Code ist gut gemacht (6 Ziffern, 10 Minuten gültig, 5 Versuche, gleiche
Antwort für alle Adressen). Nach dem Login dient aber der Kartencode selbst dauerhaft als Zugang (zusammen mit der
E-Mail). Er läuft nicht ab und lässt sich nicht einzeln sperren. Reine PT-Kunden bekommen eine Sitzung über 180 Tage.

**Risiko in einfachen Worten:** Wer Kartencode und E-Mail einer Person kennt (z. B. von einem geteilten Handy oder
einem alten Mailausdruck), kann deren Termine sehen, buchen und absagen.

**Lösung:** Nach dem Login immer eine eigene Sitzung mit Ablauf ausgeben (wie bei PT), Abmelden löscht sie,
Kartencode allein reicht nicht mehr.

## 8. Chat kann für den Tag lahmgelegt werden — niedrig

**Fundstelle:** `worker/chat/worker.js` (Herkunftsprüfung, Zähler je IP im Arbeitsspeicher, Tageslimit 150).

**Risiko:** Die Herkunftsprüfung hält nur Browser ab, nicht Skripte. Mit vielen Anfragen ist das Tageslimit schnell
erreicht, dann verweist der Chat bis morgen auf WhatsApp. Kosten laufen nicht davon, das Limit greift.

**Lösung:** Optional Turnstile vor dem ersten Chat-Satz; sonst so lassen.

## 9. Aktionscodes und interne Angaben im öffentlichen Code — niedrig

**Fundstelle:** `KURS_PRAEMIEN` im Worker; `wrangler.toml` (private Kalender-Adresse als `GOOGLE_CALENDAR_ID`);
`worker/GITHUB-DEPLOY.md` (Cloudflare-Konto-ID); Betriebsanleitungen unter `worker/`.

**Risiko:** Alles davon ist kein Geheimnis im technischen Sinn, aber jeder kann es lesen. Ein Gratis-Link, der im
Code steht, ist öffentlich (der aktuelle ist abgelaufen). Die private Gmail-Adresse ist auffindbar.

**Lösung:** Aktionen künftig in der Verwaltung anlegen (KV) statt im Code. Kalender-ID und ähnliche Angaben in
Cloudflare als Variable halten, wenn sie nicht öffentlich sein sollen (dann auch aus der Historie verschwinden lassen
ist aufwendig; abwägen, ob es lohnt).

## 10. GitHub Action: kleinere Härtungen — niedrig

**Fundstelle:** `.github/workflows/worker-deploy.yml`.

**Gut:** Rechte nur `contents: read`, Zugangsdaten nur in der Umgebung `live`, Pull Requests deployen nie,
Abweichungsprüfung vor dem Überschreiben, Wrangler-Version fest.

**Verbesserungen:** Fremde Actions (`actions/checkout`, `actions/setup-node`) auf eine feste Commit-Kennung statt
`@v4` festlegen; Cloudflare-Token auf das Nötigste beschränken und Ablaufdatum im Kalender notieren; unter
Settings → Actions „Require approval for all outside collaborators“ für Pull Requests aus Forks aktiv lassen.

---

## Was ausdrücklich in Ordnung ist

- **Stripe-Webhooks:** Signatur wird geprüft, nur 5 Minuten alte Nachrichten werden akzeptiert, jede Nachricht wird
  nur einmal verarbeitet. Beträge kommen aus Stripe, nicht aus dem Formular.
- **Secrets:** Kein Schlüssel steht im Code. Die Suche über alle 615 Commits hat keine echten Schlüssel gefunden
  (nur Platzhalter in Tests).
- **Kundendaten im Repo:** keine gefunden, nur Beispieladressen in Tests.
- **Gutschein- und Kartencodes:** 8 Zeichen aus 32 Zeichen, sicherer Zufall (rund eine Billion Möglichkeiten),
  Abruf von Gutschein-PDF und Bestellungen nur mit zusätzlichem geheimem Token.
- **Verwaltung:** Jeder Admin-Endpunkt außer dem Login verlangt die Anmeldung; Anmeldung läuft über einen Header,
  dadurch kein Angriff über fremde Webseiten (CSRF) möglich.
- **CORS:** nur fitnessdonner.de (plus ausdrücklich freigegebene Partnerseiten für Kurse).
- **Mails:** Kundentexte werden vor dem Einbau in Mails maskiert.
