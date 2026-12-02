# Probetraining 39 € und Anrechnung bei der ersten Karte (Worker-Stand 2026-12-02)

Der Worker liegt nur in Cloudflare (nicht in diesem Repo). Diese Datei hält fest, was geändert wurde.

## Preis
- `CONFIG.probeCents` von 2900 auf **3900** (Standardwert im Code).
- Der Wert aus dem Backend (KV `settings`, Schlüssel `probeCents`) überschreibt den Standard und steht ebenfalls auf **3900**.
  Der Preis lässt sich weiterhin in der Verwaltung unter Einstellungen ändern.
- Bereits gebuchte Probetrainings behalten ihren damaligen Preis (und ihre Gutschrift über 29 €).

## Anrechnung bei der ersten Karte (Verwaltung → Karte ausstellen)
- Wer ein **bezahltes** Probetraining hatte (online oder von Hand als bezahlt eingetragen), besitzt eine „Probetraining-Gutschrift“
  (`origin: 'probetraining'`, Status `active`, noch nicht eingelöst, Mail-Adresse wie beim Kunden).
- `GET karte/optionen?email=` liefert zusätzlich `probe_gutschrift: { cents, code, datum } | null`.
- `POST karte/vorschau` und `POST karte/neu` (auch „Rechnung folgt“) ziehen die Gutschrift automatisch ab, außer `probe_anrechnen: false`.
  - Rechnung (Stripe): zweite Rechnungszeile „Abzug: Probetraining wird angerechnet“ mit negativem Betrag.
  - Mail an den Kunden: Zeilen „Kartenpreis“, „Abzug Probetraining“, „Zu zahlen“.
  - Die Gutschrift wird verbraucht (`redeemed_cents`, Eintrag in `redemptions` mit `karte: <Code>`), die Karte merkt sich `probe_abzug_cents`.
  - Die Karte selbst behält ihren vollen Wert (`amount_cents`).
- Verwaltung (`admin-karte.js`): Kästchen „Probetraining anrechnen“ (standardmäßig an), zeigt die neue Rechnungssumme.
