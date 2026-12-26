# Android-App im Play Store (Anleitung)

Die App ist eine Hülle um den Mitgliederbereich (Trusted Web Activity). Änderungen an der Website
erscheinen automatisch in der App. Ein Store-Update braucht es nur bei neuem Namen oder Symbol
und wenn Google eine neuere Android-Version verlangt (etwa jährlich).

- App-Name: `Fitness Donner`
- Paketname: `de.fitnessdonner.mitglied` (nach dem ersten Hochladen nicht mehr änderbar)
- Startadresse: `https://fitnessdonner.de/mitglied.html?p=niklas&app=android`

**Nie ins Repo:** Signaturschlüssel (`*.keystore`, `*.jks`), seine Passwörter, der Testcode.
Schlüsseldatei und Passwörter gehören in deinen Passwort-Manager und als zweite Kopie auf einen USB-Stick.

Die aktuelle App-Datei ist `fitness-donner-1.0.1.aab` (Versionscode 2). Version 1.0.0 nicht hochladen. Die Einstellungen dazu stehen in
`docs/android/twa-manifest.json` (Bubblewrap 1.28.1, Ziel Android 16). Für ein Update die Versionsnummer erhöhen
und mit demselben Schlüssel signieren.

## 1. Play-Konto anlegen (nur du)

1. https://play.google.com/console/signup öffnen, mit deinem Google-Konto anmelden.
2. Kontotyp **Privat / Persönlich** wählen, 25 US-Dollar mit Kreditkarte zahlen (keine Prepaid-Karte).
3. Identität mit Ausweis bestätigen.
4. Händlerstatus: Als Gewerbetreibender bist du „Händler“. Adresse und Telefon werden im Play Store
   angezeigt, also die Geschäftsdaten nehmen.
5. Gerätebestätigung: App „Play Console“ auf einem echten Android-Gerät (ab Android 10) installieren,
   mit demselben Konto anmelden. Ein geliehenes Handy reicht.

## 2. Testzugang einschalten (nach dem Zusammenführen und der Freigabe)

1. https://dash.cloudflare.com → Workers & Pages → `fitnessdonner-gutscheine` → Settings →
   Variables and Secrets → Add.
2. Type **Secret**, Name `TEST_LOGIN`, Wert `adresse|code`, zum Beispiel
   `pruefung@fitnessdonner.de|` gefolgt von sechs eigenen Ziffern (keine wie 123456).
3. Deploy.

Die Adresse darf keine echte Kundenadresse sein. Es wird keine Mail verschickt, der Code bleibt gleich.
Mit dem Testzugang kann niemand buchen oder bezahlen. Zum Abschalten das Secret löschen, dann sind auch
alle angemeldeten Tester wieder draußen.

## 3. App in der Play Console anlegen

1. „App erstellen“: Name `Fitness Donner`, Deutsch, App, kostenlos.
2. Unter „App-Inhalte“ alle Punkte ausfüllen:
   - Datenschutzerklärung: `https://fitnessdonner.de/datenschutz.html`
   - App-Zugriff: eingeschränkt, Testadresse und Code aus Schritt 2 eintragen. Hinweis:
     „Tap Anmelden, enter the email, tap Code senden, enter the 6-digit code.“
   - Werbung: nein (das Google-Ads-Tag ist in der App ausgeschaltet).
   - Zielgruppe: ab 18. Bei Jugendlichen buchen und zahlen die Eltern.
   - Gesundheits-Apps: „Aktivität und Fitness“. Keine medizinische App ankreuzen: Die Körperanalyse ist
     eine Fitnessmessung, keine Diagnose.
   - Datensicherheit, erhobene Daten: Name, E-Mail, Telefon, Adresse, Kaufverlauf, Gesundheitsdaten
     (Feld „Worum geht es dir?“) und Fitnessdaten (Körperanalyse), Seitenaufrufe (Cloudflare-Statistik).
     Kartendaten nicht angeben, die sieht nur Stripe. Verschlüsselt übertragen: ja.
   - Link zum Löschen von Konto und Daten: `https://fitnessdonner.de/datenschutz.html#konto-loeschen`
3. Store-Eintrag:
   - Kurzbeschreibung: `Kurse, Termine und Karten: der Mitgliederbereich von Fitness Donner.`
   - Beschreibung: `Die App für Kundinnen und Kunden von Fitness Donner. Melde dich mit deiner E-Mail-Adresse an, buche Kurse und Personal Training, sieh deine Termine und Karten und verwalte deine Daten.`
   - Symbol, Vorstellungsgrafik (1024x500) und die vier Screenshots hochladen. Kurse und Uhrzeiten darauf
     sind Beispiele. Vor der öffentlichen Freigabe gegen echte tauschen.

## 4. Geschlossener Test

**Reihenfolge einhalten:** Erst wenn Googles Fingerabdruck auf der Website steht (Schritt 3), dürfen Tester
installieren. Fehlt er, kann die App laut Google beim Start abstürzen.

1. „Testen → Geschlossene Tests“ → Track erstellen → neue Version → die App-Datei (`.aab`) hochladen.
   Nur als Entwurf **speichern**, noch nicht veröffentlichen.
2. Unter „App-Integrität → App-Signatur“ den **SHA-256-Fingerabdruck** beim „App-Signaturschlüssel“
   kopieren und an Claude schicken. Er ist nicht geheim.
3. Claude trägt ihn in `/.well-known/assetlinks.json` ein, du führst den Pull Request zusammen.
4. Testerliste anlegen: 15 bis 20 Gmail-Adressen (mindestens 12 müssen 14 Tage am Stück dabei sein).
5. Deine E-Mail als Feedback-Adresse eintragen, Version veröffentlichen. Google prüft sie zuerst.
6. Installiere die App selbst auf einem geliehenen Android-Handy: Es darf oben keine Adressleiste geben.
   Danach den Einladungslink an die Tester schicken.
7. Nach 14 Tagen: Dashboard → „Produktionszugriff beantragen“. Prüfung meist bis 7 Tage.

## Text für deine Tester

> Hey! Ich habe eine App für Fitness Donner gebaut und brauche 14 Tage lang Tester. Du brauchst ein
> Android-Handy.
> 1. Schick mir deine Gmail-Adresse (die, mit der du im Play Store angemeldet bist).
> 2. Öffne danach meinen Link, tippe auf „Tester werden“ und installiere die App.
> 3. Wichtig: 14 Tage dabeibleiben, App nicht löschen und nicht aus dem Test austreten.
> 4. Öffne sie alle paar Tage kurz. Anmelden mit: [Testadresse] und Code [Code].
> 5. Schau dir Start, Kurse, Training und Profil an. Bitte nichts buchen oder bezahlen.
> 6. Schreib mir per WhatsApp, was hakt oder unklar ist.
