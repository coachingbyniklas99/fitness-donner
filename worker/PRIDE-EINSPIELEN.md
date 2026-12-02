# PRIDE Solingen im Buchungssystem einspielen

Gilt für das 1:1-Training im PRIDE (donnerstags, ab Januar 2027).
Stand der Zeiten: 02.12.2026.

| Was | Wann | Wo |
| --- | --- | --- |
| Hyrox-Kurs | donnerstags 17:00–18:00 | PRIDE Solingen |
| Personal Training | donnerstags 15:30–16:30, 18:30–19:30, 19:45–20:45 | PRIDE Solingen |

## 1. Kurs im Admin (keine Worker-Änderung nötig)

Admin → Kurse → neuer Kurs:

- Titel: Hyrox
- Wochentag: Donnerstag, Start 17:00, 60 Minuten
- Ort: `PRIDE Solingen`
- Adresse: `Weyerstraße 289, 42719 Solingen`
- Startdatum: 07.01.2027 (erster Donnerstag im Januar)

Der Kurs sperrt seine Zeit automatisch für Personal Training. Auf der Kursseite und in den Mails steht der Ort dann von allein.

## 2. Personal Training: vier Einfügungen im Worker-Code

Den aktuellen Live-Code bei Cloudflare öffnen, nicht eine alte Datei.

**Wichtig: eigener Ortsname.** Der Ort muss `PRIDE Solingen` heißen, nicht „Solingen“. Die Termin-ID wird aus den ersten sechs Buchstaben des Ortsnamens gebildet. Bei „Solingen“ bekämen Termine im PRIDE und im Forged Studio dieselbe ID und würden sich gegenseitig verdrängen.

**a) In `const LOCATIONS = [ … ]` nach dem Eintrag „Solingen“ einfügen:**

```js
  {
    city: 'PRIDE Solingen',
    name: 'PRIDE Solingen',
    address: 'Weyerstraße 289, 42719 Solingen',
    note: 'Einzelne Termine donnerstags, vor und nach meinem Hyrox-Kurs. Eine Mitgliedschaft im PRIDE brauchst du dafür nicht.',
    image: '',
  },
```

**b) In `const PLACES = { … }` ergänzen:**

```js
  pride: 'Weyerstraße 289, 42719 Solingen',
```

**c) In `const AVAILABILITY = [ … ]` einen Eintrag ergänzen:**

```js
  // Donnerstag – PRIDE Solingen (ab Januar, rund um den Hyrox-Kurs 17–18 Uhr)
  {
    weekday: 4, city: 'PRIDE Solingen', place: PLACES.pride, from: '2027-01-07',
    ranges: [['15:30', '16:30'], ['18:30', '19:30'], ['19:45', '20:45']],
  },
```

**d) Überschneidung am Donnerstagabend auflösen.**

Im Forged Studio gibt es donnerstags bisher den Termin `['20:30', '21:30']`. Das kollidiert ab Januar mit dem PRIDE-Termin 19:45–20:45, und zwischen den beiden Orten bliebe keine Fahrzeit. Der Worker kennt bisher kein Enddatum. Darum zwei kleine Änderungen:

1. In der Funktion `slotsForDate` direkt unter der Zeile `if (a.from && date < a.from) continue;` einfügen:

```js
    if (a.until && date > a.until) continue;
```

2. Den Donnerstags-Eintrag „Solingen“ aufteilen. Der Abendtermin gilt nur noch bis Silvester:

```js
  // Donnerstag – Solingen (ganztags außer Abend)
  {
    weekday: 4, city: 'Solingen', place: PLACES.solingen, from: STUDIO_START,
    ranges: [['06:00', '07:00'], ['07:15', '08:15'], ['08:30', '09:30'], ['12:00', '13:00'],
             ['13:15', '14:15']],
  },
  // Donnerstag – Solingen, Abendtermin nur bis Silvester (ab Januar ist Donnerstagabend PRIDE)
  {
    weekday: 4, city: 'Solingen', place: PLACES.solingen, from: STUDIO_START, until: '2026-12-31',
    ranges: [['20:30', '21:30']],
  },
```

Die Zeiten im Beispiel stammen aus dem Stand vom November. Falls sich die Forged-Zeiten am Donnerstag seitdem geändert haben, die aktuellen übernehmen.

Danach „Version befördern“ nicht vergessen, sonst bleibt die alte Version aktiv.

## 3. Prüfen

1. `termin-buchen.html`: Es erscheint der Ort „PRIDE Solingen“ neben „Forged Studio Solingen“. Auswahl erst ab dem 07.01.2027 sichtbar, solange die Seite nur die nächsten Wochen zeigt.
2. Am 7.1.2027 sind genau diese drei PRIDE-Termine buchbar: 15:30, 18:30, 19:45.
3. Ein Test-Termin im PRIDE zeigt in Mail und Kalender „Weyerstraße 289, 42719 Solingen, PRIDE Solingen“.
4. Kursseite: Der Hyrox-Kurs steht donnerstags 17:00 mit Ort „PRIDE Solingen“, ohne „– Ohligs“.
