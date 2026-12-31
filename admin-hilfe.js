/* Hilfe-Knopf „?“ in der Kopfzeile: erklärt in einfachen Worten, was der aktuelle Bereich macht. */
(function () {
  'use strict';
  var HILFE = {
    heute: ['Heute', 'Dein Startpunkt am Tag.', [
      'Oben die schnellen Aktionen: Termin eintragen, Karte ausstellen, Zeit blockieren, neuer Kunde.',
      '„Heute“ und „Als Nächstes“ zeigen deine Termine. Antippen zum Verschieben oder Absagen.',
      '„Offene Aufgaben“ sind Dinge, die auf dich warten (z. B. eine Zahlung). Sie verschwinden, sobald sie erledigt sind.']],
    termine: ['Termine', 'Alle Buchungen von Einzelstunden und Probetrainings.', [
      'Tippe einen Termin an, um ihn zu verschieben oder abzusagen.',
      'Beim Absagen entscheidest du, ob der Kunde per Mail informiert wird.',
      'Kurse siehst du unter „Kurse“, nicht hier.']],
    blockieren: ['Zeit blockieren', 'Nimmt einen Termin aus der Online-Buchung.', [
      'Nutze das, wenn jemand dich anruft und direkt bei dir bucht. Der Termin ist dann online nicht mehr wählbar.']],
    reserviert: ['Offene Zahlungen', 'Termine, bei denen gerade jemand online bezahlt.', [
      'Der Platz bleibt kurz reserviert, bis bezahlt wurde oder die Zeit abläuft.',
      'Steht hier länger etwas, kannst du den Termin freigeben.']],
    kunden: ['Kunden', 'Alle Personen, die gebucht oder eine Karte haben.', [
      'Oben suchen (Name, E-Mail, Telefon) oder mit den Filtern eingrenzen.',
      'Tippe einen Kunden an: Dort siehst du Karte, Termine, Rechnungen und Mails und stellst eine neue Karte aus.',
      'Ist jemand doppelt angelegt, kannst du die beiden im Profil zusammenführen.',
      'Das Probetraining (39 €) wird bei der ersten Karte automatisch abgezogen.']],
    kurse: ['Kurse', 'Deine Kurse anlegen, ändern und verwalten.', [
      '„+ Neuer Kurs“ führt dich in drei Schritten durch: Was & wann, Darstellung, Preis & Start.',
      'Mit „Kopieren“ legst du einen ähnlichen Kurs in Sekunden an.',
      'Status: „Entwurf“ sieht nur du, „Online buchbar“ ist auf der Website, „Buchbar, aber versteckt“ buchen nur Leute mit dem Link.',
      '„Pause“ stoppt einzelne Termine, ohne den Kurs zu löschen.']],
    mehr: ['Mehr', 'Geld und Einstellungen.', [
      '„Geld“: Rechnungen, offene Zahlungen, Karten und Gutscheine.',
      '„Einstellungen“: Preise und Regeln, Rechnungs- und Mailtexte, Erinnerungs-Mail, Mitteilungen aufs Handy.']],
    karten: ['Karten & Gutscheine', 'Alle ausgestellten Codes an einem Ort.', [
      'Suche nach Name, E-Mail oder Code.',
      'Du kannst Einheiten korrigieren oder einen Wertgutschein ausstellen.',
      'Gutschein einlösen: beim Gutschein auf „Einlösen & Termin“ tippen, Name und E-Mail der Person eintragen, Tag und Uhrzeit wählen.',
      'Eine neue Karte stellst du am einfachsten über den Kunden aus (Reiter „Kunden“).']],
    rechnungen: ['Rechnungen', 'Offene und bezahlte Rechnungen.', [
      'Hat jemand bar oder per Überweisung bezahlt, markierst du die Rechnung als bezahlt.']],
    preise: ['Preise & Buchungsregeln', 'Preise und Fristen für Personal Training, Probetraining und Karten.', [
      'Änderungen gelten sofort für neue Buchungen, bestehende bleiben, wie sie sind.',
      'Kurspreise stellst du direkt beim Kurs ein.']],
    vorlage: ['Rechnungen & E-Mails', 'Texte, die Kunden bei Karten und Rechnungen bekommen.', [
      'Rechnungstext und Zahlungsfrist stellst du hier ein.',
      'Prüfe nach einer Änderung mit einer Vorschau, wie die Mail aussieht.']],
    erinnerung: ['Erinnerungs-Mail', 'Meldet sich automatisch bei Kunden, die länger nicht da waren.', [
      'Im Testmodus passiert nichts nach außen. Erst „Live“ verschickt echte Mails, ab dem nächsten Tageslauf gegen 9 Uhr.',
      'Einzelne Kunden kannst du von den Mails ausnehmen.']],
    mitteilungen: ['Mitteilungen aufs Handy', 'Du bekommst eine Meldung, sobald jemand bucht.', [
      'Einschalten musst du es auf jedem Gerät einmal. Am iPhone geht das, nachdem die Verwaltung zum Home-Bildschirm hinzugefügt wurde.']]
  };
  var KURSFORM = ['Kurs anlegen', 'Du kannst jederzeit zwischen den Schritten springen.', [
    'Schritt 1: Name, Wochentag, Uhrzeit, Plätze, Ort. Mehr braucht es zum Start nicht.',
    'Schritt 2: Bild und Beschreibung. Die Vorschau zeigt, wie der Kurs am Handy und am Computer aussieht.',
    'Schritt 3: Preise und Status. Ein Kurs ist erst für Kunden sichtbar, wenn du „Online buchbar“ wählst.',
    'Ohne Speichern gehen deine Eingaben verloren.']];

  function aktuell() {
    var p = document.querySelector('.ad-panel:not([hidden])');
    var n = p ? p.getAttribute('data-panel') : 'heute';
    if (n === 'kurse' && document.getElementById('akKursForm')) return KURSFORM;
    return HILFE[n] || HILFE.heute;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function zu() { var o = document.getElementById('hfOv'); if (o) { o.remove(); document.removeEventListener('keydown', esc_); var b = document.getElementById('hfBtn'); if (b) b.focus(); } }
  function esc_(e) { if (e.key === 'Escape') zu(); }
  function auf() {
    zu();
    var h = aktuell();
    var o = document.createElement('div');
    o.id = 'hfOv'; o.className = 'hf-ov';
    o.innerHTML = '<div class="hf-box" role="dialog" aria-modal="true" aria-labelledby="hfT"><div class="hf-top"><span class="hf-k">Hilfe</span><button type="button" class="hf-x" id="hfX" aria-label="Schließen">&times;</button></div>' +
      '<h3 id="hfT">' + esc(h[0]) + '</h3><p class="hf-lead">' + esc(h[1]) + '</p><ul>' + h[2].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn btn-blitz hf-ok" id="hfOk">Verstanden</button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function (e) { if (e.target === o) zu(); });
    o.querySelector('#hfX').onclick = zu; o.querySelector('#hfOk').onclick = zu;
    document.addEventListener('keydown', esc_);
    o.querySelector('#hfOk').focus();
  }
  function einhaengen() {
    var r = document.getElementById('refresh');
    if (!r || document.getElementById('hfBtn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'hfBtn'; b.className = 'ad-iconbtn hf-btn'; b.setAttribute('aria-label', 'Hilfe zu diesem Bereich'); b.title = 'Hilfe'; b.textContent = '?';
    b.onclick = auf;
    var w = document.createElement('div'); w.className = 'hf-end';
    r.parentNode.insertBefore(w, r); w.appendChild(b); w.appendChild(r);
  }
  einhaengen();
})();
