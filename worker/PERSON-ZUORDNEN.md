# Trainierte Person zuordnen (KUNDE3)

Fall: Die Mutter hat gebucht (Kunde = Mutter, vielleicht nur mit Namen), trainieren soll aber der Sohn.

Im Profil der Mutter: **Angaben & Zahler → „Trainierte Person hinzufügen“**.
- neue Person anlegen (Name, optional Geburtsdatum) **oder** vorhandenen Kunden wählen
- Termine und Karten ankreuzen, die auf die Person umgestellt werden (standardmäßig alle)
- Danach: Person hat eigenes Profil mit diesen Terminen/Karten, die Mutter ist **Zahler** (Rechnung und Mails gehen an sie), „Zahlt für: …“ steht im Profil der Mutter.

## Worker
`POST /api/admin/kunde2/person-zuordnen`
`{ key, key_name, person | neu_name (+ neu_geburtsdatum, neu_telefon), termine: [Buchungs-IDs], karten: [Codes] }`

- Buchung: `email` und `name` auf die Person, `zahler_key` und `umgestellt` vermerkt; bei Probetraining wandert `once:probe:<alt>` auf die Person.
- Karte: `person` / `person_name` auf die Person (Käuferin bleibt die Mutter, Rolle „Trainierte Person“ im Profil).
- Probetraining-Gutschrift bleibt bei der Zahlerin (sie hat bezahlt), wird bei der ersten Karte weiter automatisch abgezogen.
- Prüfungen: Termin/Karte muss zum Kunden gehören, Person ≠ Zahler, Person hat keinen anderen Zahler, keine Zahler-Schleife.
- Nicht umgestellt: Anamnese (Infobox) und bereits verschickte Mails; Kalendereintrag behält den alten Titel.

Version: Worker „KUNDE3“ (Version 1b4fc7ad-55c6-43ba-8ae0-6758deef91b9). Rückfall: die vorher aktive Version 79 (4a4458c7-49d5-42c3-a569-861e257ab449).
