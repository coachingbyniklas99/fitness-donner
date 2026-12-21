# Fitness Donner – Faktenliste (Stand 21.12.2026)

Verbindliche Grundlage für alle Arbeiten an diesem Repo. Bei Widerspruch zu älteren Dateien oder Texten gilt diese Liste.

## Marke und Kontakt
- Marke: **Fitness Donner**, Domain **fitnessdonner.de** (bei IONOS). donner-fitness.de ist alt.
- Google-Profil: „Fitness Donner – Kurse & Personal Training“ – überall einheitlich so.
- Instagram: instagram.com/fitnessdonner · Telefon +49 177 6311404 · info@fitnessdonner.de
- Geschäftsadresse: Prinzenstraße 2a, 42697 Solingen. Einzelunternehmer, Kleinunternehmerregelung.
- Die Marke soll unabhängig von Niklas als Person wirken. Texte dürfen in „wir“-Form stehen. Derzeit leitet Niklas alle Trainings selbst.

## Standorte
| Ort | Adresse | Regeln |
|---|---|---|
| **Forged Studio** (im New Forge Coworking) – Hauptstudio | Prinzenstraße 2a, 42697 Solingen-Ohligs | Keine Mitgliedschaft nötig. Kooperation, nicht Niklas' eigenes Studio. Name immer „Forged Studio“ (nicht „New Forge“, nicht „Forge Studio“). |
| **PRIDE Solingen** | Hauptstraße 90, 42651 Solingen | Ab 07.01.2027 donnerstags 17–18 Uhr Kurs, über das eigene System nur 3 Plätze. Vereinzelt PT davor/danach. Keine Mitgliedschaft nötig. |
| **Iron&Soul Köln und Neuss** | – | Nur mit Mitgliedschaft, Tageskarte oder Urban Sports Club, auch beim Probetraining. Nie „ohne Mitgliedschaft“ schreiben. Kurse dort nur über Iron&Soul buchbar. |

## Angebote und Preise
- **Personal Training:** Probetraining 39 € (wird bei der ersten Karte verrechnet) · Einzelstunde 119 € · 4er-Karte 109 €/Einheit · 8er-Karte 99 €/Einheit. PT-Karten enthalten keine Kurse.
- **Classes (Kurse):** Einzelticket 18 € · 5er-Karte 80 € · 10er-Karte 140 €. Karten gelten für alle Kurse, ohne feste Termine.
- **Kurse in Solingen:** „Pulse & Power: Full Body“ mittwochs 17:30 im Forged Studio (auch über Urban Sports Club und Wellhub, verwaltet in Gymly) · Hyrox-Kurs donnerstags 17:00 im PRIDE ab 07.01.2027.
- **Gutscheine:** Wertgutschein, immer für PT und Kurse einlösbar. Übergabe als Klappkarte (PDF) oder digital zum Auspacken.
- Jugendliche ab 14 zum normalen Preis, beim Probetraining müssen die Eltern dabei sein. Ernährungspläne auf Anfrage.

## Buchungsregeln
- PT verschieben oder absagen: bis 12 Stunden vorher kostenlos.
- Kurse: bis 24 Stunden vorher kostenlos (Einheit zurück). Danach gegen 5 € „Gebühr für kurzfristige Absage“ (nie „Strafgebühr“), Einheit wird gutgeschrieben.
- Telefonnummer bei Buchung Pflicht. Mitgliederbereich: Login per E-Mail-Code, auch für reine PT-Kunden.

## Werbung und Texte
- **Nie „Hyrox“ in Anzeigen, Werbespots oder auf Bildschirmen in Fotos.** Der Kurs wird als „Pulse & Power“ beworben. Auf der Website nur sachlich mit Markenhinweis.
- Keine Sponsoren-Schriftzüge sichtbar in Fotos. Keine Heil- oder Medizinversprechen.
- Gruppenangebote auf der Website heißen „Classes“.
- Link-Vorschaubilder: nur Foto, ohne Text und Logo.
- Zu den Kursen kann jeder Mensch kommen (Grundhaltung, nicht in jedem Text erwähnen).

## Design
Schwarz #15171C (tiefer #0C0E12) · Gold #EFB92E · Creme #ECE9E2 · Beige #F6EDDF · Schriften Anton (Versalien) und Archivo, Handschrift Caveat. Fotos laufen per Verlauf in den Text aus, nicht in Kästen.

## Technik
- **Website:** statisch auf GitHub Pages, Repo `coachingbyniklas99/fitness-donner`. `main` = live nach ca. 1–2 Minuten, Browser-Cache 10 Minuten.
- **Worker `fitnessdonner-gutscheine`** (Cloudflare): Buchung, Gutscheine, Karten, Kurse, Mitgliederbereich, Mails (Resend), Stripe. Stand und Versionen: `worker/LIVE-STAND.md`.
- **Worker `fitnessdonner-chat`:** Chatbot „Donny“.
- **Worker-Code liegt im Repo** (`worker/gutscheine/worker.js`, `worker/chat/worker.js`, jeweils mit `wrangler.toml`) und geht per GitHub Action live (Anleitung `worker/GITHUB-DEPLOY.md`). Ablauf: Pull Request → Prüfung → Zusammenführen in `main` → Niklas gibt in GitHub „Review deployments“ (Umgebung `live`, je Worker einzeln) frei → Action deployt und vergleicht Live mit Repo. Secrets bleiben in Cloudflare. Neue Variablen, Zeitpläne oder Bindings immer zuerst in der `wrangler.toml` eintragen, sonst löscht das nächste Deployment sie.
- **Verwaltung:** fitnessdonner.de/admin.html · Urban Sports Club und Wellhub über Gymly.
- Zahlungen über Stripe (Lastschrift, Karte, PayPal, Apple/Google Pay, kein Klarna).

## Zusammenarbeit
- **Nichts geht live ohne Niklas' ausdrückliches „ja“** (Push auf `main`, Worker-Deploy, Veröffentlichungen, Löschen).
- Vorher Vorschau zeigen (Handy und Desktop), danach live prüfen und kurz bestätigen.
- Niklas diktiert oft per Sprache. Transkriptionsfehler sinnvoll deuten, bei Unklarheit kurz nachfragen.
- Offene Fragen und Risiken (Recht, Datenschutz, Einwilligung) von sich aus ansprechen.
