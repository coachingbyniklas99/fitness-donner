**Seit 21.12.2026 liegt der vollständige Live-Code im Repo** (`worker/gutscheine/worker.js`, `worker/chat/worker.js`) und wird per GitHub Action bereitgestellt, siehe `worker/GITHUB-DEPLOY.md`. Die Hinweise unten, der Live-Code liege nicht im Repo und müsse vor jeder Änderung aus Cloudflare geholt werden, sind damit überholt. Stand des Snapshots: Haupt-Worker Version abf3117b (Datei-Hash sha256 7ff93638e834d4b7…), Chat-Worker Version 699292fc (34efea9c0b8d535b…).

**Stand 21.12.2026, ca. 13:00 Uhr: Version abf3117b-85d4-4a78-b7fb-df271cba5925, 100 % aktiv.** Rückfall: 840d69ea-e3dd-4f87-9f63-1d0cb04408cc (vier schlanke PT-Mails vom 18.12.).
= 840d69ea plus Block `worker/patches/apply-karte.js` (Marker `KARTE-MAIL-KURZ`, `TERMINE-BEI-KARTE`): (1) Stripe-Fix: Rechnungszeile mit `unit_amount_decimal` statt `unit_amount` (vorher Fehler 400 beim Ausstellen); (2) neue kurze Karten-Mail `karteMailHtml` (alte: `karteMailHtmlAlt`), ohne Code und Zahlungsblock bei Stripe-Rechnungsmail, Widerrufsbelehrung als PDF-Anhang (`pdf/Widerrufsbelehrung-Personal-Training.pdf` ohne Zustimmung, sonst `Widerrufsbelehrung-Fitness-Donner.pdf`); (3) Termine gleich beim Ausstellen (`termine` in `karte/neu`, `termine_force`, Prüfung vor Rechnung, Kalender-Einträge über `terminEintragenMehrere`, je Termin eine .ics im Anhang); Vorschau `karte/vorschau` zeigt die Termine. Angewendet auf den frisch geladenen Live-Code (`transform` in apply-karte.js).

**Stand 16.12.2026, ca. 16:45 Uhr: „worker-code-55“, Version 503acf0a, 100 % aktiv.** Rückfall: 20afeac0 (54), a74ca2d8 (53).
= 54 plus Mitglieder-Login per E-Mail-Code (Haken `MITGLIED-CODE-HOOK`, Block `worker/patches/mitglied-code-block.js`): Routen `karte-code-senden` und `karte-code-pruefen`, 6-stelliger Code, 10 Minuten gültig, höchstens 5 Mails je Adresse und Stunde, nach 5 Fehlversuchen ungültig. Kartenmail-Texte angepasst (Login per E-Mail-Code, Rechnung kommt separat von Stripe).

**Stand 16.12.2026, ca. 16:30 Uhr: „worker-code-54“, Version 20afeac0, 100 % aktiv.** Rückfall: a74ca2d8 (53).
= 53 plus helles Mail-Design für Kursbestätigung und Kurskarte (Haken `MAIL-NEU-HOOK`, Block `worker/patches/mail-neu-block.js`, Kopfbild `mail/kopf.jpg`). Gilt nur für Anbieterin „niklas“; die alten Funktionen heißen `kursMailBestaetigungAlt` und `kursMailKarteAlt`.

**Stand 15.12.2026, ca. 16:05 Uhr: „worker-code-53“, Version a74ca2d8, 100 % aktiv.** Rückfall: ca2d0b58 (52).
= 52 plus: Rechnungszeile der Karte mit Menge und Einzelpreis (z. B. 8 × 99 €) statt einer Zeile über den Gesamtbetrag (`quantity` + `unit_amount`, nur wenn Menge × Einzelpreis = Betrag).

**Stand 15.12.2026, ca. 16:00 Uhr: „worker-code-52“, Version ca2d0b58, 100 % aktiv.** Rückfall: fa1100d1 (51) oder b45803e2 (50).
= 51 plus: Stripe-Rechnungsmail (`stripe_mail: true`) wird unabhängig von der Terminmail (`mail`) gesendet; Antwort enthält `stripe_mail`.

**Stand 15.12.2026, 15:43 Uhr: „worker-code-51“, Version fa1100d1, 100 % aktiv.** Rückfall: Version b45803e2 (worker-code-50, Stand 09.12.).
= worker-code-50 plus optionale Stripe-Rechnungsmail bei offenen Rechnungen (`stripe_mail: true` in `karte/neu`: Stripe schickt die Rechnung selbst, die eigene Mail geht ohne PDF und mit kurzer Zahlungsbox). Eingespielt über die Cloudflare-API aus dem Dashboard (Versions-API, `keep_bindings`). Der Live-Code liegt nicht im Repository; Änderung als Ersetzungsliste in `worker/PATCH-STRIPE-MAIL.py` (Anker für worker-code-37, live leicht anders: `cents: rechnen.cents - abzug, abzug`).

# Live-Stand des Workers (fitnessdonner-gutscheine)

**Stand 26.11.2026, ca. 12:00 Uhr: „worker-code-43“ (KUNDE2), Version 3d95a03d (Nr. 77), 100 % aktiv.** Rückfall: Version 6dca5ea5 (Nr. 76, ohne „trainierte Person“ in Liste/Profil/Karten) oder b8832036 (worker-code-42).
= worker-code-42 plus Kunden ohne E-Mail, Stammdaten, Zahler/trainierte Person, Karte per Zahlungslink. Der Block liegt als `worker/kunde2-block.js` im Repository; Haken im Worker: `KUNDE2-HOOK` (sendMail, handleAdmin, createCardFromSession, karteNeu ×2, kundenListe, kundenProfil, adminCodes).

## Davor

Stand 26.11.2026, 10:37 Uhr: „worker-code-42“ (FARBWAHL), Version b8832036, 100 % aktiv.**
= worker-code-41 (probe-1, Version 614d8f24) plus Farbe getrennt vom Anlass. Eingespielt über die Cloudflare-API aus dem Dashboard;
die Änderung steht als Ersetzungsliste im Projekt (Claude outputs/farbwahl-2026-11-26). Der vollständige Code liegt nicht im Repository —
vor dem nächsten Einspielen den Live-Code bei Cloudflare holen und als Basis nehmen.

## Ältere Stände

Stand 19.11.2026, Hash (sha256, erste 16 Zeichen des worker.js): **4e27e2b0d5110d8c** = „worker-code-38“ (= 37 mit Kundentexten ohne „Prämie“; davor 37 = f8789c81465f7d42)

- Basis: die Live-Fassung „worker-code-36“ aus einer anderen Sitzung (RECHNUNG-OFFEN: Karte ohne Zahlung, mehrere Termine auf einmal mit Sammelmail). **Dieser Code liegt nicht im Repository.**
- Darauf gesetzt: der Prämien-Block (GET/POST /api/kurse/praemie, KURS_PRAEMIEN, K.praemie, zwei Router-Zeilen) aus `worker-code-36-praemie-auf-35.js`.

Wichtig vor dem nächsten Einspielen: den Live-Code bei Cloudflare herunterladen und als Basis nehmen (oder die RECHNUNG-OFFEN-Fassung ins Repo legen), sonst gehen entweder die Rechnungs-Funktionen oder die Prämie verloren.

- worker-code-56 (Version 78feaf6e, 16.12.2026): Anmeldecode-Mail ohne Knopf; mnShell: Knopf ist optional (m.button). Blöcke in patches/ entsprechend angepasst.
- worker-code-57 (Version 7138d1c5-e51d-49d5-9696-3beb2320ba50, 16.12.2026): Kurs-Mails (Bestätigung, Kurskarte, Anbieterin Niklas) hängen Kursregeln und Widerrufsbelehrung als PDF an (`pdf/Kursregeln-Fitness-Donner.pdf`, `pdf/Widerrufsbelehrung-Fitness-Donner.pdf`, Anhang per `path` von der Webseite; die PDFs müssen online bleiben, sonst scheitert der Mailversand). Kurskarte ohne schwarzen Code-Kasten, Knopf „Zum Mitgliederbereich“. Kleingedrucktes in der Mail nur noch als Hinweis; bei Kursen ohne Widerrufsrecht bleibt der kurze Hinweis dazu in der Mail, kein Widerruf-PDF.

## worker-code-58 (16.12.2026)
Kartenmail: Satz „Den Code dafür schicken wir dir jedes Mal per Mail.“ entfernt. Version 22119aeb-1331-43df-bf8b-7006ca1bb521.

## worker-code-59 (16.12.2026)
Gebühr für kurzfristige Absage (Kurskarten): bis 24 h vor Beginn kostenlos (Einheit zurück). Danach im Mitgliederbereich Absage gegen 5 € (Stripe Checkout, metadata kind=absagegebuehr, Route /api/kurse/karte-absage-gebuehr, Webhook-Zweig GEBUEHR-HOOK, Einheit wird gutgeschrieben, Mail an Kunden). Ohne Gebühr: /karte-absagen mit verfallen:true, Einheit verfällt. Ohne verfallen liefert /karte-absagen bei <24 h {kurzfristig:true}. Zu knapp (<35 min) keine Zahlung. Doppelzahlung/Platz nicht mehr gebucht: Mail an Anbieterin zur Erstattung. Mailtexte und KURS_TEXTE.regeln angepasst. Version 601aedd5-fa52-48c8-83d3-152d6814cbe2.

## worker-code-60 (17.12.2026)
Neue Route /api/kurse/karte-pt (POST, Code + E-Mail wie karte-buchen): liefert PT-Karten (voucher:* mit kind=karte und buyer_email), kommende PT-Termine (Kartenbuchungen und Einzeltermine der nächsten 4 Monate), probe_moeglich. Block: worker/patches/mitglied-pt-block.js (Hook MITGLIED-PT-HOOK, am Dateiende; Router-Zeile nach karte-profil). Gebucht wird über die bestehenden /api/slots und /api/book (slots-Array, voucherCode). Version 67f798bc-eb0d-4775-8d64-5a3aa97b27c4.

## worker-code-61 (17.12.2026)
Personal Training im Mitgliederbereich erweitert (Block `worker/patches/mitglied-pt-block.js` ersetzt, Hook MITGLIED-PT-HOOK am Dateiende):
- Neue Route /api/kurse/karte-pt-absagen: Kunde sagt einen PT-Termin mit Karte bis 12 h vorher selbst ab (moveRules), nutzt adminCancel (Einheit zurück auf die Karte, Platz frei, Kalender), Mail an Kunde und an Inhaber. Direkt bezahlte Termine (Probetraining, Einzelstunde) lassen sich nicht selbst absagen (keine Erstattung): Hinweis auf WhatsApp.
- Anmeldung ohne Kurskarte: Router-Zeilen karte-code-senden / karte-code-pruefen rufen jetzt ptCodeSenden / ptCodePruefen auf. Mit Kurskarte laufen die alten mcCodeSenden / mcCodePruefen. Ohne Kurskarte: Code geht raus, wenn die E-Mail zu einer PT-Karte (voucher kind=karte, buyer_email), einer Buchung (Monate -3 bis +4) oder once:probe gehört. Ergebnis: PT-Sitzung `PT-<24 Hex>` (KV kurs:<p>:ptsess:<sha256>, 180 Tage), antwortet mit pt_only:true. ptAuth prüft sowohl PT-Sitzung als auch Kurskarte; karte-pt und karte-pt-absagen nutzen ptAuth.
- karte-pt liefert zusätzlich person {name, phone}.
Version 7f7d8608-1d96-4659-9c07-9678b59ab5d0.

Kunden-Mails im neuen Design (18.12.2026): Erinnerung, Kurs fällt aus (mit Ersatztermin/Erstattung, Variante für Kartenbuchungen ohne Geld-Hinweis), Erstattung veranlasst, Warteliste, Platz frei (Nachrücken), Karten-Absage (gutgeschrieben/mit Gebühr/verfallen). Nur Anbieterin niklas, andere behalten *Alt. Block: worker/patches/mail-kunden-neu.js (MAIL-KUNDEN-HOOK, hinten angehängt, alte Funktionen als *Alt umbenannt). Version e76d9b9b-0af1-4ebe-9fb9-5a85559423c3, Live-Code nach dem Deploy identisch geprüft.

## 2026-12-18 Erstattungs-Bestätigung (live)
Neue Kundenmail `kursMailErstattungBestaetigung` (Datei `worker/patches/mail-erstattung-bestaetigung.js`), aufgerufen in `kursAktion` direkt nach `kursMailErstattungAngefordert`. Live-Version 4be87e63-af36-4a28-b8df-b80ba08c7a89.

## 2026-12-18 PT-/Gutschein-Mails hell (NOCH NICHT live, wartet auf Freigabe)
`worker/patches/mail-pt-gutschein-neu.js` (mailShellNeu + mnHell2) und `worker/patches/apply-pt.js` (tauscht mailShell( gegen mailShellNeu( in den Kundenmails). Immer auf dem Live-Code aufsetzen, Zaehlungen pruefen.

## 2026-12-18 vier schlanke Termin-Mails im hellen Design (LIVE)
Version 840d69ea-e3dd-4f87-9f63-1d0cb04408cc. Per `apply-pt.js` mit only=[sendBookingMail, sendCardBookingsMail, sendReminderMail, sendMovedMail, whatsappBlockHtml] auf den Live-Code aufgesetzt. whatsappBlockHtml ohne Early-Bird-Zeile (gilt auch fuer die dunklen Mails, die ihn nutzen).
Noch dunkel (kommen als naechstes): sendCancelMail, sendBuyerMail, sendGiftMail, sendCardMail, sendInvoiceMail, sendVerfallenMail, karteMailHtml, Terminliste, Probetraining, PT-Absage.

## 2026-12-30 Gemeinsame Buchung (PR 28)
Beide Worker aus `main` (Commit 297357f) per GitHub Action. Rückfall: Stand vor diesem Commit (5c1d40e, PR 27) erneut deployen.
Neu in `gutscheine`: DAZU-HOOK (Kurskarte und Erstgespräch Ernährung in derselben Zahlung), PLUS-HOOK (30 Min. Körperanalyse davor/danach), FRIST-HOOK (Verschieben 24 Std. kostenlos, bis 12 Std. 25 €), PUFFER-HOOK (15/30/60 Min. je nach Ort im Google-Kalender), Kurskarte mit bis zu 3 Kursen (`weitere_termine`). Tests: `worker/test/dazu.test.mjs`.
Reihenfolge beim Live-Schalten: erst der Worker, dann die Webseite, weil die neue Buchungsseite die neuen Felder braucht.
