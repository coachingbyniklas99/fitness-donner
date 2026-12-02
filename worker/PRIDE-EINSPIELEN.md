# PRIDE Solingen im Buchungssystem einspielen

Gilt für das 1:1-Training an einzelnen Donnerstagen (vor und nach dem Kurs). Die **Kurse** brauchen keine Worker-Änderung: Im Admin (Kurse → Kurs bearbeiten) einfach
`Ort: PRIDE Solingen` und `Adresse: Weyerstraße 289, 42719 Solingen` eintragen. Auf der Kursseite und in den Mails steht der Ort dann automatisch.

## Wichtig: eigener Ortsname

Der Ort muss **`PRIDE Solingen`** heißen, nicht „Solingen“. Die Termin-ID wird aus den ersten sechs Buchstaben des Ortsnamens gebildet. Bei „Solingen“ würden
Termine im PRIDE und im Forged Studio dieselbe ID bekommen und sich gegenseitig verdrängen.

## Drei Einfügungen im Worker-Code

Den aktuellen Live-Code bei Cloudflare öffnen (nicht eine alte Datei). Dann:

**1. In `const LOCATIONS = [ … ]` nach dem Eintrag „Solingen“ einfügen:**

```js
  {
    city: 'PRIDE Solingen',
    name: 'PRIDE Solingen',
    address: 'Weyerstraße 289, 42719 Solingen',
    note: 'Einzelne Termine donnerstags, vor und nach meinem Kurs. Eine Mitgliedschaft im PRIDE brauchst du dafür nicht.',
    image: '',
  },
```

**2. In `const PLACES = { … }` ergänzen:**

```js
  pride: 'Weyerstraße 289, 42719 Solingen',
```

**3. In `const AVAILABILITY = [ … ]` einen Donnerstags-Eintrag ergänzen (Zeiten selbst eintragen):**

```js
  // Donnerstag – PRIDE Solingen (ab Januar, vor und nach dem Kurs)
  {
    weekday: 4, city: 'PRIDE Solingen', place: PLACES.pride, from: '2027-01-07',
    ranges: [['HH:MM', 'HH:MM'], ['HH:MM', 'HH:MM']],
  },
```

`from: '2027-01-07'` ist der erste Donnerstag im Januar. Vor diesem Datum zeigt die Buchungsseite keine PRIDE-Termine. `ranges` sind feste Termine (von, bis);
wenn lieber ein Fenster in mehrere Termine zerlegt werden soll: `windows: [['HH:MM','HH:MM']], minutes: 60, gap: 15`.

## Zu beachten

- Der Kurs im PRIDE sperrt seine Zeit automatisch (Kurs im Admin eintragen), die PT-Termine dürfen ihn also nicht überlappen und werden es auch nicht.
- Donnerstags gibt es schon Forged-Termine. Zwischen Forged und PRIDE braucht es Fahrzeit; die Zeiten bei PRIDE entsprechend mit Abstand wählen.
- Danach „Version befördern“ nicht vergessen, sonst bleibt die alte Version aktiv.

## Prüfen

1. `termin-buchen.html`: Es erscheint der Ort-Chip „PRIDE Solingen“ (erst ab dem `from`-Datum, solange die Seite Termine aus dem Januar zeigt).
2. Einen Test-Termin buchen: In Mail und Kalendereintrag stehen „Weyerstraße 289, 42719 Solingen, PRIDE Solingen“.
