<!--
  - SPDX-FileCopyrightText: 2026 Thomas Scheel and Cantoria contributors
  - SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Roadmap Cantoria

Cantoria ist eine Nextcloud-App für Chöre. Sie führt das
Werkverzeichnis eines Notenarchivs in Nextcloud. Die Dateien selbst (Scans,
MusicXML, MuseScore) bleiben, wo sie sind, in einem Ordner der Nextcloud.

Die App ist aus den Anforderungen von fünf Beteiligten entstanden: Sänger,
Chorleitung, Rechteinhaber, Vereinsorgane und Archivverwaltung (Notenwarte).

Unterstützt werden Nextcloud 33 bis 35.

## Leitlinien

Dauerhafte Ziele jeder Runde: **einfach gebaut (KISS), barrierefrei, sicher
und nutzerfreundlich** (Leitlinien 11, 13, 14 und 15).

1. **Die App schlägt vor, Menschen entscheiden.**
   - Einen Rechtestatus bestätigt die Archivverwaltung.
   - Welche Fassung „gilt“, legt die Chorleitung fest.
   - Kein Import und keine Automatik setzt eins von beiden.
2. **Rechte hängen an der Fassung, nicht am Werk.**
   - Ein Ausschnitt ist rechtlich so viel wie das Ganze.
   - Interne Erhaltungskopien werden nie weitergegeben, abgespielt oder
     exportiert.
3. **Nichts wird gelöscht.**
   - Exemplare bekommen einen Status.
   - Jede Änderung wird protokolliert: wer, wann, alt, neu, Grund.
   - Die gesetzliche Ausnahme: Nach Ablauf der Aufbewahrungsfrist
     (Standard zehn Jahre, `audit_retention_years`) entfernt die App Konto
     und Namen aus den Protokolleinträgen; der Eintrag selbst bleibt.
4. **Dateien werden nur gelesen.** Die App ändert, verschiebt und benennt
   keine Datei um. Sie schreibt nur in ihren eigenen Unterordner
   `_cantoria-app` (Exporte und Stände des Werkverzeichnisses) und in den
   Sicherungsordner außerhalb des Archivordners. Es gibt drei Ausnahmen:
   - Eine kleine Korrektur einer MusicXML (Tonhöhe, Vorzeichen, Silbe)
     speichert die App als neue Datei neben der alten. Die alte bleibt
     unverändert, die Änderung steht im Protokoll.
   - Der Spiegelordner für die Druckstation, nur mit seinem Modul: Die App
     schreibt nur in den eigenen Zielordner, nie in den Archivordner. Dort
     ersetzt oder entfernt sie nur Dateien, die sie selbst geschrieben hat.
     Jede Schreib- und Löschaktion steht im Protokoll.
   - Der Übergabeordner an das Chorsystem (`choir_handover`), nur mit
     seinem Modul und nach denselben Regeln wie der Spiegelordner; MusicXML
     nur geprüft und bereinigt.
5. **Rollen statt Personen.**
   - Rollen werden Nextcloud-Gruppen zugeordnet.
   - Jede Rolle schreibt nur ihre Felder.
   - Wer keine Rolle hat, sieht die App nicht.
   - Chormitglieder sind eine eigene Rolle, aber keine Archivrolle: Sie sehen
     nur „Mit mir geteilt“ mit den Stücken und Ausschnitten, die mit ihnen geteilt
     sind, und das nur, solange das Modul eingeschaltet ist.
6. **Werkzeuge schlagen vor, Menschen übernehmen.** Massenänderungen aus
   Skripten landen in einem Eingang.
7. **Es gibt immer einen Rückweg.** Ein datierter Export (CSV) liegt
   regelmäßig in `_cantoria-app` im Archivordner; die Sicherungen liegen in
   einem eigenen Ordner außerhalb davon.
8. **Papier bleibt die Rückfallebene.** Alle Listen lassen sich in A4
   schwarzweiß drucken.
9. **Keine fremden Server.** Notensatz, Schriften und Klänge sind in der App
   enthalten. Es gibt kein CDN und keine Telemetrie.
10. **Keine Rechtsberatung.** Die Rechte-Hilfen bilden deutsches Recht ab
    (Stand der jeweiligen Version). Sie unterstützen eine Entscheidung,
    ersetzen sie aber nicht.
11. **Barrierefrei und inklusiv.**
    - Ziel ist WCAG 2.2 AA.
    - Alles ist per Tastatur und mit Bildschirmleser bedienbar.
    - Information steht nie nur in der Farbe; Kontraste stimmen im hellen und
      im dunklen Design.
    - Zoom bis 200 % geht ohne Verlust; reduzierte Bewegung wird beachtet.
    - Zum Notenbild gibt es Alternativen: Textverweis, Textbeschreibung des
      Ausschnitts und Abspielen.
    - Die deutsche Oberfläche verwendet neutrale, einfache Sprache.
    - Chormitglieder lesen keine Rechts- und Verwaltungsbegriffe; jede
      Meldung sagt den nächsten Schritt (P13, 29. Dezember 2026).
12. **Nur, was gebraucht wird.**
    - Jede Funktion außerhalb des Kerns ist ein Modul, das die Administration
      abschalten kann. Zum Kern gehören Werkverzeichnis, Dateiabgleich,
      Rollen, Protokoll, Import, Export und Sicherung.
    - Ein abgeschaltetes Modul ist auch auf dem Server aus: keine Routen,
      keine Hintergrundjobs, keine Meldungen. Seine Daten bleiben erhalten.
    - Jede Person kann Bereiche ausblenden, die sie nicht braucht.
13. **Einfach und fehlerfrei.** Die App wird von Ehrenamtlichen ohne
    IT-Hintergrund bedient.
    - Fehler vermeiden statt melden: Die Einrichtung ist geführt, Eingaben
      werden vorab geprüft, Folgen stehen vor dem Speichern da, und es gibt
      einen Rückweg.
    - Jede Meldung sagt, was los ist und was zu tun ist, mit Verweis auf die
      passende Stelle der Doku. Leere Ansichten nennen den nächsten Schritt.
    - Die Doku ist nach Aufgaben je Rolle gegliedert und hat einen Abschnitt
      „Häufige Probleme“.
14. **Einfach gebaut (KISS).**
    - Die einfachste Lösung, die trägt; keine Abstraktion auf Vorrat.
    - Vorhandene Dienste werden wiederverwendet, statt eine Regel ein zweites
      Mal zu bauen.
    - Eine neue Abhängigkeit nur, wenn sie deutlich Aufwand spart.
    - Viele Module heißen nicht viel Komplexität je Modul.
    - Neue Übe-Funktionen entstehen nur als gemeinsamer Baustein unter
      `src/score/` (wie `usePlayback.ts`), nicht zweimal in beiden
      Notenansichten (K11, 29. Dezember 2026).
15. **Sicher von Anfang an.**
    - Jede Route prüft Rolle und Modul auf dem Server; Tests prüfen das für
      alle Routen.
    - Sichere Voreinstellungen: Was etwas nach außen öffnet, ist anfangs aus.
    - Begrenzte Aufrufe, keine Kontonamen nach außen, keine Geheimnisse in
      Protokollen.
    - Das Bedrohungsmodell steht in `SECURITY.md`.

## Benachrichtigungen (Querschnitt)

Die App meldet sich über die Nextcloud-Benachrichtigungen, die auf Wunsch
auch als E-Mail-Zusammenfassung kommen. Dafür gilt:

- Meldungen gehen nur an Rollen (Archivverwaltung, Chorleitung), nie an
  Sänger.
- Sie enthalten keine personenbezogenen Daten.
- Sie lassen sich bündeln.
- Eine erledigte Aufgabe nimmt ihre Meldung zurück.

Ab welchem Meilenstein welcher Anlass gemeldet wird, steht bei den
Meilensteinen.

## Meilensteine

Jeder Meilenstein ergibt eine Minor-Version (0.6 → 0.6.0, 0.7 → 0.7.0);
interne Zwischenstände heißen `0.7.0-dev.1` usw. (siehe `docs/release.md`).

### Stand auf einen Blick

Stand: 29. Dezember 2026. **Fertig** heißt: im Code, getestet und in einer
Version auf `main`. **Auf `main`** heißt: im Code, getestet und in `main`
zusammengeführt, aber noch in keiner Version mit Tag. **Im Review** heißt:
fertig im Code und grün in der CI, aber noch nicht in `main`
zusammengeführt. **Geplant** heißt: noch nicht begonnen.

| Meilenstein | Stand | Wo |
|---|---|---|
| 0.1 Fundament bis 0.6 Agenten und Prüfung | fertig | Version 0.6.0 |
| 0.7 Teilen, Mappen und Druckstation | fertig | Version 0.9.0 |
| 0.8 Archiv und Abspielen | fertig (Übersetzungen außer Deutsch: muttersprachliche Prüfung offen) | Version 0.9.0 |
| 0.9 Benutzerführung | fertig | Version 0.9.0, 0.9.1 |
| 0.10 Verlässlich bauen und sichern | fertig | Version 0.15.0 |
| 0.11 Rechte und Datenschutz schärfen | fertig | Version 0.15.0 |
| 0.12 Klar bedienen und an das Chorsystem übergeben | fertig | Version 0.15.0 |
| 0.13 Üben in der Notenansicht | fertig (nicht in einem echten Nextcloud abgenommen) | Version 0.15.0 |
| 0.14 Text und Tonhöhe beim Mitsingen | fertig (nicht in einem echten Nextcloud abgenommen) | Version 0.15.0 |
| 0.15 Ohne Netz üben und vortragen | fertig bis auf die Abnahme auf echten Geräten | Version 0.15.0 |
| Umbenennung in Cantoria (App-ID `cantoria`, Tabellen `cantoria_*`) | fertig | Version 0.16.0, 0.16.1 |
| 0.17 Bereit zur ersten Veröffentlichung | fertig, Version 0.18.0 (0.17.0 nie getaggt); offen beim Maintainer: Signaturzertifikat (beantragt am 30. November 2026) und Registrierung im App Store; erledigt sind die Markenprüfung (Registerrecherche vom 16. November 2026 in `docs/de/namensrecherche-cantoria.md`, am 30. November entschieden: ohne anwaltliche Einschätzung), der Branch-Schutz mit „CI result“ sowie Beschreibung und Topics des Repositorys; die Schrift Liberation bleibt als GPL-2.0 mit Font-Ausnahme ausgewiesen (entschieden am 16. November 2026) | PR #14, #15, #16 |
| 0.18 Rechte auf allen neuen Wegen | fertig, Version 0.18.0; die drei Reste (alte MusicXML neu bereinigen, Wiedervorlage bei „unbekannt“, Abfragen in `attribution()` bündeln) erledigt; offen: drei Entscheidungen des Maintainers (R B9, S N2, ob „unbekannt“ als Rechtekonflikt gilt) und die anwaltliche Bestätigung zu MusicXML auf Geräten (R B26) | PR #14, #16, #21 |
| 0.19 Üben und Vortragen am Gerät | fertig, Version 0.18.0; auch `usePlayback` und die eigene Startadresse des Home-Bildschirms; offen: Geräte-Prüfung nach `docs/de/geraete-pruefung.md` (auch für 0.13 bis 0.15) | PR #14, #16, #21 |
| 0.20 Einführen und umsteigen | fertig, Version 0.18.0; offen: neue Bilder nach den Textänderungen (D17), Demo oder Video (die Bilder von 0.18.0 stammen aus Nextcloud 33) | PR #14, #16, #21 |
| Zahlen aus den Noten, Programmheft, Großdruck, geführte Einrichtung, Vergleich mit dem Chorsystem | auf `main`, Version 0.18.0 | PR #17 bis #20 |
| Werkverzeichnis zum Mitnehmen (Modul `portable_catalog`): eine HTML-Datei und ein statisches Paket mit Noten | auf `main`, Version 0.18.0; offen: Abnahme auf echten Geräten | PR #23 |
| UX- und Design-Review vom 16. November 2026 | Version 0.18.0: 26 von 27 Befunden umgesetzt; offen: ein gemeinsames CSS der Notenansichten (siehe „Nach 1.0“) und die Prüfung auf Geräten und mit Screenreader | PR #21 |
| Review vom 4. Dezember 2026 (Chorpraxis, Gestaltung, Psychologie, Pädagogik, Kritik, Technik) | die kleinen Punkte umgesetzt (Rechteprüfung von Programmheft und Übe-Audio, Tonhöhenanzeige, Bühnenansicht, Stimmwahl, Texte und Doku); der Rest steht unten als *Ergänzt am 4. Dezember 2026* | PR #26 |
| Review vom 29. Dezember 2026, Runde 1 (Chorpraxis, Technik, Gestaltung, Psychologie, Pädagogik, Kritik) | die kleinen Punkte umgesetzt (Zahlen aus den Noten, Protokoll und Links der Chormitglieder, Tonhöhe in Lage-Worten, Musikfolge, Leihfrist im Programm, Wörter, „Deine erste Woche“, Gerätecheckliste); der Rest steht unten als *Ergänzt am 29. Dezember 2026 (Runden 1 bis 3)* | Zweig `claude/project-thread-ayp26e` (auf PR #26) |
| Review vom 29. Dezember 2026, Runde 2 (dieselben sechs Fächer) | die kleinen Punkte umgesetzt (Übe-Dateien über „Mit mir geteilt“ ohne Namen, für Archivrollen im Archiv erst in Runde 3; Zusage zum Üben, kein Pfeil an der Tonhöhe, ein Wort je Abspielart, „Weiteres Exemplar dieser Fassung“, Importbericht, Fehlertexte, kürzerer Schnellstart, deutsche Geräte-Prüfung); der Rest steht unten als *Ergänzt am 29. Dezember 2026 (Runden 1 bis 3)* | Zweig `claude/project-thread-ayp26e` (auf PR #26) |
| Review vom 29. Dezember 2026, Runde 3 (dieselben sechs Fächer, letzte Runde) | die kleinen Punkte umgesetzt (Übe-Dateien auf allen Wegen ohne Konto und Namen, auch im Archiv; „Weiteres Exemplar“ mit Fassung im Treffer und Regel; API v1 behält ihre Zahlen; Dauern aus Excel-Zeitzellen; Rückschritte aus Runde 2 behoben; kürzerer Changelog); der Rest steht unten als *Ergänzt am 29. Dezember 2026 (Runden 1 bis 3)* | Zweig `claude/project-thread-ayp26e` (auf PR #26) |
| 1.0 Stabil | geplant; begonnen sind die Lasttests (Sicherung mit 120 000 Zeilen, „Mit mir geteilt“ mit 200 Links) | – |

#### Nächste Version 0.19.0

Die Version 0.19.0 ist nicht der Meilenstein 0.19; der kam mit 0.18.0.
In 0.19.0 kommen höchstens diese zehn Punkte (K4):

1. Erster Schritt: diesen Zweig (`claude/project-thread-ayp26e`) und
   PR #26 nach `main` bringen, als `0.19.0-beta.1` taggen, nicht für den
   Store; keine weitere Review-Runde auf dem Zweig (K2; K1, Runde 3).
2. Aus `feature/roles-table-playback-rights` die Rollen-Erklärung neu auf
   `main` setzen; die zwei Module zum Abspielen nur nach Entscheidung (K2).
3. Strophe wählen für Mitlesen, Text-Lernmodus und gesungene Stimme (PD2).
4. „Weiteres Exemplar“ im Neuzugang (E3) – *umgesetzt (Runden 2 und 3)*.
5. Voreinstellungen vereinfachen: nur die vier Szenarien in Oberfläche,
   Store-Text und README; „Archiv in Ordnung halten“ mit Neuzugang, Rechten
   und Zusammenführen (K9, K11). Leihmaterial im Neuzugang (E5) wartet.
6. Englische Begriffe „Work group“ und „Music report“, Hinweise für die
   Felder des Exemplars (E6, E8).
7. Programmheft nennt den richtigen Grund bei geänderten Noten (T7);
   das Protokoll sagt, wofür es da ist (P12).
8. Doku-Test für Knopfnamen in den Abschnitten zum Üben (PD8).
9. Bilder neu nach den Textänderungen (D17).
10. Abnahme mit Menschen und Geräten (`docs/device-check.md`, deutsch
    `docs/de/geraete-pruefung.md`) vor dem Store-Release, nicht vor dem
    Merge; mit Protokoll (K10; K3, Runde 3).

Fertig ist 0.19.0, wenn diese Punkte auf `main` sind, die CI grün ist und
ein Protokoll der Abnahme vorliegt. Was neu dazukommt, wartet auf die
Version danach.

**Offene Entscheidungen des Maintainers** (Runden 1 bis 3; Kürzel ohne
Zusatz aus Runde 1). *Vorschlag (K12, Runde 3):* eine Frist setzen; was
bis dahin offen ist, gilt wie vorgeschlagen.

- Zweige (K2; K1, Runde 3): erst dieser Zweig, dann
  `feature/roles-table-playback-rights` neu schneiden,
  `release/0.19.0-dev.1` löschen. Patch 0.18.1 mit X1, X2 und X5 oder
  ausdrücklich streichen (K1).
- Sprachen (K13; K10, Runde 3): die fünf maschinellen einfrieren und im
  Store „unvollständig, rund 80 %“ nennen (539 Texte fehlen) oder einmal
  vor 0.19.0 nachziehen, danach nur zum Release.
- Voreinstellung „Standard“: ohne `transcription_review` (K12), mit dem
  Jahresbericht (Modul „Auswertungen“, E14, Runde 3); nur die vier
  Szenarien in der Oberfläche (K9, Runde 2).
- Stück und Konzert: Pflichtfelder wie Titelquelle und Herkunft (D14);
  Warnungen in zwei Stufen (P8; P15, Runde 2); Spalten Signatur und
  Rechtestatus in der Musikfolge (E2); eine Dauer aus dem Programm auch an
  die Fassung, von selbst oder per Kästchen (E8, Runde 3).
- Protokoll: Übe-Dateien als Tagessumme je Fassung statt einzeln, dann
  verrät auch die Reihenfolge im Export nichts (T2, Runde 3); Lesekreis
  nur Bestand, Betrieb und Lesen (P14, Runde 2); alte Details und
  Zählerstände per Reparaturschritt leeren oder nur in der Anzeige kürzen
  (T2, K10, Runde 2). Den Namen bei Übe-Dateien von Archivrollen (P2
  Teil 2, Runde 2) lässt Runde 3 schon weg.
- Wörter: „Stumm“ statt „Ohne“ als vierte Abspielart (D5, Runde 3); ein
  Wort für den Ausdruck „Notenliste“ (D15), Signatur auf Etiketten als
  „5-12“ (E11), Dateinamen im Übergabeordner (E13), Kinder mit eigenem
  Konto oder einem je Familie (PD10, alle Runde 2); Wortlaut von „Wer
  entscheidet über die Rechte?“ (P9).

#### Versionen und Reviews

Die letzte Version mit Tag ist 0.18.0 (30. November 2026), vorgesehen als
erste Version im App Store. Die App heißt seit 0.16.0 Cantoria, vorher „Notenarchiv“;
0.17.0 wurde nie getaggt, ihr Inhalt kam mit 0.18.0. Die Meilensteine 0.10 bis 0.15 kamen
mit 0.15.0 (PR #10 bis #12). Das Experten-Review vom 29. Oktober 2026 (UX,
Design und Barrierefreiheit, Architektur, Sicherheit, Recht, Tests und CI,
Wettbewerb) hat auf Stand 0.16.1 keine kritischen Befunde ergeben. Seine
Punkte stehen in den Meilensteinen 0.17 bis 0.20 und in 1.0; die Kürzel in
Klammern verweisen auf die Befunde der Berichte (U = UX, D = Design,
A = Architektur, S = Sicherheit, R = Recht, T = Tests und CI,
W = Wettbewerb).

PR #14, #15 und #16 sind in Version 0.18.0. Das Experten-Review vom
3. November 2026 (`main`, `e174aa5`, dieselben sieben Fächer) fand nichts
Kritisches; seine Punkte stehen als *Ergänzt am 3. November 2026* in den
Meilensteinen, mit eigenen Nummern (z. B. U22, D18, S N12, R B19, W B14);
ältere Kürzel wie „U 7“ zählen anders.

Am Nachmittag des 3. November 2026 hat eine zweite Runde mit denselben
sieben Fächern den Stand von PR #16 (Commit `a2073a5`, `0.17.0-dev.2`)
nach den Korrekturen geprüft; neu hoch waren nur U37 (Pedal beim Laden),
W B22 (Angaben auf GitHub) und W B23 (kein All-in-One). Ihre Punkte stehen
als *Ergänzt am 3. November 2026, zweite Runde* in den Meilensteinen; die
Nummern setzen die Berichte vom Vormittag fort.

Am 16. November 2026 haben ein UX- und ein Design-Review den Stand auf
`main` (`0.18.0-dev.1`) noch einmal durchgesehen, diesmal nur die
Oberfläche: 13 und 14 Befunde, keiner kritisch. Ihre Kürzel tragen einen
Bindestrich (U-1 bis U-13, D-1 bis D-14) und stehen so auch in den
Kommentaren im Code. Umgesetzt und auf `main` sind 26 davon, alle außer
D-14 (im CHANGELOG unter 0.18.0: geteilte Seiten, ablaufende Links,
leere Zustände, Druck, Dialoge, niedriges Fenster, Szenarien).

Offen bleibt D-14, ein gemeinsames CSS der Notenansichten (unter „Nach
1.0“), und im Browser die Frage, ob im niedrigen Fenster der Fokus unter
den Knopf der Navigation gerät. Zwei Durchsichten des Codes fanden 13
Punkte, keinen kritischen; sie sind behoben, darunter Grenzen für den
Speicher beim Lesen einer Sicherung und ein Manifest öffentlicher Links,
das nicht verrät, ob das Modul an ist. Geräte und Screenreader prüfen die
Geräte-Prüfung (0.19) und der Nutzertest (1.0).

Am 4. Dezember 2026 haben sechs Gutachten den Stand auf `main`
(`bf20515`, Version 0.18.0) und den Zweig
`feature/roles-table-playback-rights` gelesen, diesmal mit neuen
Blickwinkeln: Chorpraxis und Notenarchiv (F), Gestaltung (G), Psychologie
(P), Musikpädagogik und Chorleitung (PD), ein bewusst skeptischer Kritiker
(K) und Technik für das, was seit dem 16. November dazukam (X). Kein
Befund ist kritisch. Die Berichte liegen außerhalb des Repositorys unter
`reviews/2026-12-04/`; ihre Kürzel stehen unten in den Blöcken
*Ergänzt am 4. Dezember 2026*. Die wichtigsten Aussagen:

- **Üben ohne Druck (P, PD):** Die Tonhöhenanzeige urteilte, ein Tipp
  machte in der Bühnenansicht Klang, ein Tipp auf die eigene Stimme änderte
  nichts Hörbares; mit PR #26 behoben.
- **Archivpraxis (F):** Leihmaterial, Chorbücher und Sammelbände,
  Pauschalverträge und Zugang und Eigentum passen noch nicht ins
  Datenmodell; zu entscheiden vor 1.0, wenn API und Exportformat stabil
  werden.
- **Erstkontakt (G):** bis zu 26 Einträge in der Navigation, ohne
  Werkverzeichnis fast nur Leerseiten, Begriffe mit zwei Bedeutungen.
- **Kritik (K):** 62 Modulschalter, 188 Routen und sieben Sprachen sind
  für eine Person zu viel, und kein Chor hat die App benutzt. Einen
  Funktionsstopp bis zu einem Pilotbetrieb hat der Maintainer am
  4. Dezember 2026 abgelehnt; die übrigen Vorschläge stehen unten.
- **Technik (X):** Zwei Lücken bei Rechten und veraltete Zahlen aus den
  Noten sind mit PR #26 behoben. Der Zweig mit den Modulen „abspielen
  unabhängig von den Rechten“ braucht vor dem Merge Tests mit einer
  Erhaltungskopie (X4) und angepasste Rechtsseiten (X10).

Am 29. Dezember 2026 haben sechs Gutachten in drei Runden den Zweig
`claude/project-thread-ayp26e` (auf PR #26) gelesen: Chorpraxis (E),
Technik (T), Gestaltung (D), Psychologie (P), Pädagogik (PD) und Kritik
(K). Jede Runde prüfte, was die vorige umgesetzt hatte; die Kürzel zählen
je Runde neu. Die Berichte liegen unter `reviews/2026-12-29-runde1/` bis
`reviews/2026-12-29-runde3/`, die Gesamtübersicht in
`reviews/2026-12-29-gesamt.md`. Die wichtigsten Aussagen:

- **Zusage zum Üben:** Erst standen Stimme und Takte der Chormitglieder
  im Protokoll (Runde 1, T2). Runde 2 kürzte das nur für „Mit mir
  geteilt“; Sänger mit Archivrolle üben aber im Archiv (Runde 3, P1).
  Seit Runde 3 stehen Übe-Dateien auf allen Wegen nur mit Tag, Exemplar
  und Format im Protokoll, ohne Konto und Namen; Einträge des laufenden
  Tages sehen Archivrollen nicht (T2).
- **Neue Fehler aus eigenen Vorschlägen:** „etwas höher“ als Anweisung
  (Runde 1, P1), dann der Pfeil (Runde 2, P1), leere Werke durch einen
  Hinweis (Runde 2, E1), „Jedes zweite Wort fehlt“ paarweise und Tipp auf
  ein Wort in der Bühnenansicht (Runde 3, PD1, T1); alle behoben.
- **Archivpraxis (E):** „Weiteres Exemplar dieser Fassung“, Importbericht
  und Dauern aus Excel stimmen jetzt. Strophen (PD2), Jahresbericht,
  Inventur, Etiketten und Dauern im Programm stehen unten.
- **Kritik (K):** Runde 1 hat erklärt statt vereinfacht (+42 Texte);
  Runde 2 und 3 haben Schnellstart (−44 %), Changelog und Texte gekürzt.
  Der Zweig umfasst 179 Dateien, und kein Mensch hat die gut 20
  Änderungen an der Übe-Seite auf einem Handy gesehen (Runde 3, K1, K3).
  Deshalb oben: erst zusammenführen, dann eine Runde mit Menschen und
  Geräten statt mit Gutachtern.

### 0.1 Fundament

*Fertig, Version 0.6.0.*

- **Datenmodell** in vier Ebenen:
  - Werk
  - Fassung (Satz, Bearbeitung, Ausgabe)
  - Exemplar (Signatur)
  - Datei
  - dazu ein Protokoll
- **Rollen und Gruppen.** Der Server prüft jeden Zugriff, und die App ist für
  andere unsichtbar.
- **Import** eines vorhandenen Werkverzeichnisses aus CSV:
  - Datei aus der Nextcloud wählen
  - Bericht und Schnappschuss
  - Wiederholung möglich
- **Dateiabgleich** mit dem Archivordner über das Signatur-Präfix im
  Dateinamen
- **Liste, Suche, Filter und Werkansicht**, auch am Smartphone, mit
  Rechteampel
- **Pflege mit Protokoll.** Status statt Löschen.
- **CSV-Export**, rundlauffähig zum Import

### 0.2 Rechte und Verantwortung

*Fertig, Version 0.6.0.*

- **Rechte bestätigen**, mit Begründung und Beleg als Pflicht
- **Drei getrennte Freigaben:**
  - digitale Bereitstellung für Mitglieder
  - Veröffentlichung
  - Prüfstand
- **Lizenzen mit einzelnen Nutzungsarten**, Stückzahl und Gültigkeit
- **Erhaltungskopien** als harte Kennzeichnung mit Prüfung des Originals
- **„Gilt für den Chor“** nur durch die Chorleitung, mit Historie
- **Soll/Ist-Abgleich** für das Chorsystem, in dem die Sänger üben, und für
  eine Druckstation
- **Vorschlags-Eingang** für Werkzeuge
- **Automatischer, datierter Export** (CSV/ODS mit Protokoll) als
  Hintergrundjob
- **Benachrichtigungen, Grundlage:**
  - neuer Vorschlag
  - Fassung herabgestuft, aber noch bereitgestellt
  - Lizenz läuft ab
  - Export fehlgeschlagen
- **Erste Veröffentlichung im App Store**, als experimentell gekennzeichnet
  – *verschoben: Die erste Version im App Store ist 0.18.0.*

### 0.3 Aufgaben, Rückfragen und Teilen

*Fertig, Version 0.6.0.*

- **Rückfragen und Prüfaufgaben** mit Stelle: Seite, Takt von–bis, Stimme,
  Strophe. Dazu Adressat-Rolle und Status.
- **Startseite „fällig“** je Rolle, mit Druckliste
- **Benachrichtigungen:** neue Rückfrage an meine Rolle; Rückfrage
  beantwortet, zu übernehmen
- **MusicXML-Ansicht in der App:**
  - gedruckte Taktnummern
  - Ausschnitt nach Taktbereich, mit der Scan-Seite daneben
  - gewählte Stimme hervorgehoben, auch innerhalb eines Systems (z. B.
    Tenor II in „Tenor I/II“)
- **Teilen nach Stück, Takt und Stimme:**
  - **Textverweis ohne Noten:** für alle Werke, frei weitergebbar
  - **Ausschnitt-Link:** für angemeldete Archivrollen. Er zeigt den
    Taktbereich mit allen Stimmen; die gewählte Stimme ist der Fokus und wird
    hervorgehoben. Der Server prüft bei jedem Aufruf. Der Link läuft ab, lässt
    sich widerrufen und zeigt „Stand geändert“, wenn sich die Datei ändert.

### 0.4 Programme, Listen und Aufführungen

*Fertig, Version 0.6.0.*

- **Programme und Notenlisten:**
  - Fassung je Programmpunkt
  - Status Entwurf → fest → gesungen
  - Rechtewarnungen und Fristen
- **„Gesungen“ buchen.** Repertoire, Aufführungszahl und „zuletzt gesungen“
  werden daraus abgeleitet.
- **Ausgaben:**
  - Musikfolge (CSV/PDF) für Verwertungsgesellschaft und Programmheft
  - Konzertmappenliste
  - Notenliste
- **Import einer vorhandenen Aufführungsliste.** Mehrdeutige Zeilen werden zu
  Rückfragen.
- **Benachrichtigungen:**
  - Konzertfristen
  - „gesungen“ bestätigen
  - wählbare wöchentliche Zusammenfassung statt Einzelmeldungen

### 0.5 Bestand pflegen

*Fertig, Version 0.6.0.*

- **Neuzugang-Assistent:**
  - schlägt die nächste freie Signatur vor
  - fragt die Pflichtfelder ab
  - druckt Etiketten als PDF
- **Personenregister und Beteiligungen:**
  - Rollen: Komponist, Text, Bearbeitung, Übersetzung
  - Lebensdaten mit Genauigkeit und Quelle
  - Schutzende nur als Vorschlag; unbekannte Daten gelten als geschützt
  - Wiedervorlage
- **Werke zusammenführen** per Vorschlag, rücknehmbar
- **Benachrichtigung:** Wiedervorlage zum Schutzfristende
- **Inventurliste und Prüfsummenvergleich**

### 0.5.1 Module und Voreinstellungen

*Umgesetzt mit App-Version 0.1.27* (Register: `lib/Service/Modules.php`;
Beschreibung im Admin-Guide, Abschnitt „Modules and presets“, und in
`docs/api.md`).

- **Modul-Schalter in den Admin-Einstellungen**, gruppiert und mit
  Beschreibung. Abhängigkeiten werden angezeigt (z. B. Übe-Audio braucht die
  Notenansicht, der Kalender die Konzerte). Dazu ein `occ`-Befehl.
- **Die Server-Seite erzwingt die Schalter:**
  - Routen eines abgeschalteten Moduls antworten nicht.
  - Hintergrundjobs, Benachrichtigungen, Fällig-Karten, Dashboard-Widget und
    Navigation lassen es aus.
  - Ein Test stellt sicher, dass jede Route zum Kern gehört oder einem Modul
    zugeordnet ist.
- **Voreinstellungen:** „Einfach“ (Werkverzeichnis, Dateien, Notenansicht),
  „Standard“ und „Vollständig“.
  - Bestehende Installationen behalten alle bisherigen Funktionen.
  - Die Agenten-Schnittstelle ist anfangs aus.
- **Persönliche Ansicht:** Jede Person blendet Bereiche aus, die sie nicht
  braucht. Die Rechte ändern sich dadurch nicht.
- **Benachrichtigungen** lassen sich je Anlass abschalten.

### 0.6 Agenten und Prüfung der Übertragungen

*Umgesetzt mit Version 0.6.0: die Schnittstelle für Agenten (Beschreibung in
`docs/api-v1.md`, Einrichtung im Admin-Guide, Abschnitt „Agents and the
API“, MCP-Server in `tools/mcp`) mit Prüfstand, Prüfpunkten,
Korrekturaufträgen und dem Einreichen von Berichten, sowie Übertragung
prüfen, Prüfen in der Notenansicht, Korrigieren und die
Benachrichtigungen dazu, als Module `transcription_review` und
`corrections` (Beschreibung in `docs/api.md`, Abschnitt „Reviewing
transcriptions and corrections“, und im Benutzerhandbuch, Abschnitt
„Reviewing transcriptions“).*

- **Schnittstelle für Agenten:**
  - eine feste, versionierte API (OCS, `api/v1`) mit OpenAPI-Beschreibung
    für Lesen, Fällig-Liste, Vorschläge, Rückfragen und Prüfpunkte
    – *umgesetzt; Prüfstand und Prüfpunkte eines Exemplars,
    Korrekturaufträge und Berichte (`bericht/1`) als Routen von v1.*
  - ein MCP-Server, der lokal neben dem Agenten läuft, mit App-Passwort
    eines eigenen Kontos – *umgesetzt.*
  - Schreibende Werkzeuge erzeugen nur Vorschläge, Rückfragen und
    Prüfergebnisse. Der Server begrenzt sie über die Rolle. – *umgesetzt:
    Prüfergebnisse kommen als Bericht einer Übertragung und werden zu
    Prüfpunkten; entscheiden (Lesung richtig, korrigieren, verwerfen) und
    Korrekturen speichern bleiben bei Chorleitung und Archivverwaltung in
    der App.*
  - Ein Agentenlauf gegen den Demo-Bestand läuft in der CI mit.
    – *umgesetzt (`tools/ci/integration-demo.sh`, Schritt 7).*
  - Das Modul „Schnittstelle für Agenten“ ist anfangs aus und in keiner
    Voreinstellung enthalten, auch nicht in „Vollständig“.
- **Übertragung prüfen** (umgesetzt):
  - Der Bericht einer Übertragung (`bericht.json`, Format `bericht/1`) kommt
    über den Dateiabgleich oder die API.
  - Unsicherheiten, Auslassungen und Rückfragen werden zu Prüfpunkten mit
    Takt und Stimme.
  - Rechte und Werkverzeichnis-Felder gehen als Vorschläge in den Eingang.
  - Der Prüfstand steht bei der Fassung und lässt sich filtern.
- **Prüfen in der Notenansicht** (umgesetzt):
  - Ein Prüfpunkt springt zu den Takten, hebt die Stimme hervor und spielt
    die Stelle. Die Scan-Seite steht daneben.
  - Entscheidungen: Lesung richtig, korrigieren oder Rückfrage.
  - Musikalische Fragen entscheidet die Chorleitung, Material- und
    Rechtefragen die Archivverwaltung.
- **Korrigieren** (umgesetzt):
  - Kleine Korrekturen (Tonhöhe, Vorzeichen, Silbe) gehen in der App über
    ein Formular je Takt und Stimme, mit Vorschau. Die App speichert sie als
    neue Datei.
  - Alles Größere geht als Korrekturauftrag an die Werkzeugkette. Deren
    neue Datei und Bericht schließen die Punkte.
- **Benachrichtigungen** (umgesetzt): neue Prüfpunkte an die zuständige
  Rolle; Korrektur eingetroffen.

### 0.7 Teilen, Mappen und Druckstation

Auch Funktionen, über deren Nutzung der Verein noch entscheiden muss, werden
gebaut: als Module, die anfangs aus sind. Was etwas nach außen öffnet, steht in
keiner Voreinstellung. Ob eine Funktion genutzt wird, entscheidet der Verein
mit dem Schalter.

*Umgesetzt mit Version 0.9.0: das Teilen über die Archivrollen hinaus (ganze
Stücke und Ausschnitte, auf Wunsch mit Scan), als Module
`member_links`, `member_practice_audio`, `public_links` und
`public_repertoire` in der Gruppe „Teilen über die Archivrollen hinaus“, alle
in keiner Voreinstellung (Beschreibung in `docs/api.md`, Abschnitt „Sharing
beyond the archive roles“, im Benutzerhandbuch, Abschnitt „Sharing with choir
members and the public“, im Admin-Guide, Abschnitt „Sharing with choir members
and the public“, und in `SECURITY.md`), dazu Mappenbuch und Spiegelordner
für die Druckstation (siehe unten).*

- **Links für Chormitglieder** mit Abspielen – *umgesetzt:*
  - eine eigene Rolle „Chormitglieder“ (Gruppen wie bei den anderen Rollen),
    die nur die für sie freigegebenen Ausschnitte sieht, nicht das
    Werkverzeichnis
  - die gewählte Stimme wird betont (solo oder lauter, die übrigen leiser)
  - nur für Fassungen, die für die digitale Bereitstellung freigegeben sind;
    der Server schneidet den Taktbereich zu
- **Öffentliche Links** für Fassungen mit Veröffentlichungsfreigabe: Ausschnitt
  ansehen und abspielen ohne Anmeldung, mit Ablaufdatum, Abrufzähler und
  Begrenzung der Aufrufe; keine Downloads, keine Kontonamen. – *umgesetzt;
  dazu braucht es die bestätigte Gemeinfreiheit oder eine Lizenz mit der neuen
  Nutzungsart „Online-Veröffentlichung“.*
- **Öffentliche Repertoireseite** mit gemeinfreien Werken und Links zu CPDL
  und IMSLP (nur Links, nichts wird von dort geladen). – *umgesetzt.*
- **Übe-Audio je Stimme für Chormitglieder** bei freigegebenen Fassungen.
  – *umgesetzt.*
- **Mappenbuch:** Ausgabe und Rücknahme von Chormappen, mit Löschfristen für
  die Personenangaben. – *Umgesetzt als Modul `folder_book` (in
  „Vollständig“): Mappen mit Inhalt, Zustand und fehlenden Blättern, Ausgabe
  an ein Nextcloud-Konto oder einen Namen, Rücknahme, Hinweis auf nicht mehr
  geltende Fassungen, Druckliste; Namen, Konten und Notizen werden nach der
  Löschfrist (Standard 12 Monate nach der Rücknahme) auch im Protokoll
  anonymisiert. Beschreibung im Benutzerhandbuch, Abschnitt „Folder book“,
  und im Admin-Guide, Abschnitt 15.*
- **Spiegelordner für die Druckstation:** freigegebene PDFs in einem eigenen
  Zielordner, nie im Archivordner (Ausnahme zu Leitlinie 4, nur mit Modul).
  – *Umgesetzt als Modul `print_mirror` (in keiner Voreinstellung):
  Zielordner mit Prüfung, Vorschau, täglicher Abgleich nach dem ersten
  Abgleich von Hand, Manifest mit Prüfsummen, Bericht und Protokoll.
  Beschreibung im Admin-Guide, Abschnitt 16, und in `docs/api.md`.*

### 0.8 Archiv und Abspielen

Aus der Parallelentwicklung (ein Fork des Orchestra Scores Manager, der
dieselben Anforderungen auf einem anderen Weg umgesetzt hat):

- **Stände einer Fassung:**
  - Jede Korrektur ergibt einen neuen, unveränderlichen Stand, mit
    Änderungsnotiz (Takte, Stimmen, Grund) und Prüfsumme je Datei.
  - Innerhalb der geltenden Fassung legt die Archivverwaltung den geltenden
    Stand fest.
  - Eine Fassungszeile (Signatur · Fassung · Stand · gültig seit) steht auf
    jeder Ausgabe.
  - Zwei Stände lassen sich takt- und stimmweise vergleichen. Daraus entsteht
    eine kurze Notiz für Chormitglieder.
  - Aufführungen merken sich den gesungenen Stand.
  - *Umgesetzt als Modul `version_states` (Standard und Vollständig): Ein
    Stand ist ein Datensatz mit Verweis auf die MusicXML-Datei, Prüfsumme,
    Notiz, wer und wann; die App kopiert keine Datei. Korrekturen in der App
    und der Dateiabgleich erfassen neue Stände, der erste Dateiabgleich nach
    dem Einschalten den ersten. Den geltenden Stand legt die
    Archivverwaltung fest; der Vergleich läuft im Browser auf den beiden
    Dateien. Beschreibung in `docs/api.md`, Abschnitt „Revisions of a
    version“, und im Benutzerhandbuch.*

*Umgesetzt mit Version 0.9.0: der Teil „Archiv“ (Schutzfrist-Sonderfälle, Nutzungsart,
Nextcloud-Suche, Lückenbericht, Jahresstand, Lizenzvermerk, Vorlagen für
Infomaterial; Beschreibung in `docs/api.md`, im Benutzerhandbuch und im
Admin-Guide), das Abspielen (Einzähler, Schleife, Startpunkt, Abspielfolge)
und die Stände einer Fassung sowie weitere Sprachen (Französisch, Spanisch,
Italienisch, Niederländisch, Polnisch; KI-erstellt, muttersprachliche
Prüfung offen).*

- **Schutzfrist-Sonderfälle** als Schalter: wissenschaftliche Ausgaben
  (§ 70 UrhG) und nachgelassene Werke (§ 71 UrhG). – *umgesetzt im Modul
  „Schutzfristen“, mit dem Jahr des ersten Erscheinens; Herausgabe zählt
  dann mit 25 Jahren statt 70 Jahren nach dem Tod.*
- **Lizenz-Nutzungsart „Weitergabe an Nachfolger“.** – *umgesetzt als
  „Weitergabe an die Rechtsnachfolge“, mit Erklärung.*
- **Nextcloud-Suche** nach Signatur, Titel und Person. – *umgesetzt, Modul
  `unified_search` (Standard und Vollständig).*
- **Abspielen:**
  - Einzähler, A–B-Schleife, Klick auf eine Note als Startpunkt
  - Abgleich der Abspielfolge mit den dortigen Testfällen: dreifache Volte,
    `times="3"`, D.C. al Fine, D.S. al Coda, Sprungzeichen nur in einer Stimme

  – *umgesetzt in der Notenansicht und in der Ansicht geteilter Ausschnitte:
  Einzähler (1 oder 2 Takte, je Person gemerkt, auch für Übe-Dateien),
  Schalter „Wiederholen“ für die Takte aus „Von Takt“/„Bis Takt“, Klick auf
  Note oder Takt, Pfeiltasten als Tastatur-Weg. Die Testfälle sind eigene
  MusicXML-Tests; behoben: Rücksprung zur letzten Vorwärts-Wiederholung,
  `times="3"` mit vierter Volte, Sprungzeichen aus allen Stimmen, gedruckte
  Segno- und Coda-Zeichen.*
- **Lückenbericht der Signaturen** je Mappe, nur zur Information; Nummern
  werden weiter nie wiederverwendet. – *umgesetzt im Modul „Inventur“.*
- **Jahresstand einfrieren** (CSV, JSON, Prüfsummen-Manifest) und mit dem
  Vorjahr vergleichen. – *umgesetzt, Modul `annual_snapshot` (Vollständig),
  auf Knopfdruck und zum Jahreswechsel.*
- **Lizenzvermerk aus der MusicXML** anzeigen (`<identification><rights>`).
  – *umgesetzt: beim Dateiabgleich gelesen, als ungeprüft angezeigt,
  höchstens ein Vorschlag im Eingang.*
- **Vorlagen für Infomaterial** (Flyer, Banner) mit eigenem Absender je Chor.
  – *umgesetzt als Werkzeug `tools/outreach` (Flyer DIN lang, Visitenkarte,
  zwei Banner), nicht Teil der App.*
- **Weitere Sprachen** (z. B. Französisch, Spanisch, Italienisch,
  Niederländisch, Polnisch), zuletzt, wenn die Texte stehen. – *umgesetzt:
  je Sprache `tools/l10n/translations.<lang>.mjs` mit Glossar
  (`tools/l10n/glossary.md`); fehlende Texte fallen auf Englisch zurück.*

### 0.9 Benutzerführung

*Umgesetzt mit Version 0.9.0: Hilfe am Ort an den Fachbegriffen,
Meldungen und leere Ansichten mit nächstem Schritt, Folgen vor dem Bestätigen
der Rechte, Sammelliste „Geltende Fassungen festlegen“, gefaltete Filter,
Doku nach Aufgaben je Rolle mit „Häufige Probleme“, Durchgang ohne Vorwissen
im Testaufbau und Abnahme im Browser auf Nextcloud 33; Handbücher auf Deutsch
und Englisch. Die geführte Einrichtung kam schon mit den Einstellungen.*

- **Geführte Einrichtung** unter Administration → Cantoria: Archivordner,
  Rollen und Gruppen, Zugriffsprüfung, Import, Dateiabgleich, mit Status je
  Schritt.
- **Hilfe am Ort:** kurze Erklärungen an Feldern und Ansichten, Verweise auf
  die Doku aus Meldungen und leeren Ansichten.
- **Durchgang ohne Vorwissen:** die wichtigsten Aufgaben je Rolle, nur mit
  Oberfläche und Doku gelöst; was dabei stolpert, wird behoben.
- **Doku nach Aufgaben** („Wie mache ich …“) je Rolle, Schnellstart, häufige
  Probleme.

### 0.10 Verlässlich bauen und sichern

*Fertig in 0.15.0 (PR #10). Umgesetzt (Review Oktober
2026):* CI grün, Sicherungen außerhalb des
Archivordners und ohne Link-Token, Löschfristen, Sicherung als Datenstrom mit
Meldung bei alter Sicherung, Läufe gegeneinander gesperrt, Grenzen der
delegierten Einstellungsseite, `SECURITY.md` als Tabelle „Zusage → Test“.

### 0.11 Rechte und Datenschutz schärfen

*Fertig in 0.15.0 (PR #10). Umgesetzt:* eine Regel für Erhaltungskopien auf allen Wegen, Link-Token
gehasht und verschlüsselt, Ausschnitte ohne Kommentare und Zusatzfelder,
neue Nutzungsarten für Lizenzen, Rechtekonflikte, Datenschutz-Paket,
rechtlicher Hintergrund DE/EN.

### 0.12 Klar bedienen und an das Chorsystem übergeben

*Fertig in 0.15.0 (PR #10). Umgesetzt:* Begriffe bereinigt, Fehlermeldungen mit nächstem Schritt, Fokus
und Handy-Ansichten, Ausdrucke mit Kopfzeile, Modul `choir_handover`
(Übergabeordner) und Vergleich mit dem Export des Chorsystems, Leitfaden
„Cantoria neben einem Chorsystem“, Erklärung zur Barrierefreiheit.

### 0.13 Üben in der Notenansicht

*Fertig in 0.15.0 (PR #11). Alle Punkte umgesetzt.*

Aus dem Vergleich mit der Chor-App cori (Oktober 2026): was Sänger beim Üben
eines geteilten Stücks erwarten und der Notenansicht noch fehlt. Dafür gilt:

- Alles läuft im Browser. Über das Üben einzelner Personen wird nichts auf
  dem Server gespeichert oder ausgewertet.
- Keine fremden Server (Leitlinie 9); das Mikrofon nur nach einem Klick, und
  Aufnahmen verlassen den Browser nicht.
- Jedes Werkzeug ist per Tastatur und mit Bildschirmleser bedienbar und
  sagt sein Ergebnis an (Leitlinie 11).
- Die Werkzeuge gehören zum Abspielen: Wo nicht abgespielt werden darf, gibt
  es sie nicht.

Punkte:

- **Anfangstöne:** der erste Ton jeder Stimme ab der Startstelle,
  nacheinander von unten und dann zusammen; mit „Nur diese Stimme“ nur die
  eigene. – *umgesetzt, mit Ansage der Tonnamen (deutsch mit H).*
- **Metronom beim Abspielen**, in den Zählzeiten des Einzählers.
  – *umgesetzt.*
- **Tonhöhe ändern:** bis zu sechs Halbtöne höher oder tiefer, die Noten
  bleiben, wie sie notiert sind; Übe-Dateien übernehmen die Tonhöhe (MIDI mit
  passender Tonart). – *umgesetzt.*
- **Mischpult:** Lautstärke je Stimme, 0 % stumm, zusätzlich zu „Stimmen
  beim Abspielen“; die Übe-Datei eines geteilten Stücks klingt wie das
  Mischpult. – *umgesetzt.*
- **Übe-Stellen merken:** Taktbereiche mit eigenem Namen je Stück, im
  Browser gemerkt, mit einem Klick als Schleife. – *umgesetzt.*
- **Selbst aufnehmen:** zur Wiedergabe singen, die Aufnahme anhören und
  zusammen mit der Begleitung abspielen; die Aufnahme bleibt im Browser und
  kann nur heruntergeladen werden. – *umgesetzt; die Seiten erlauben dafür
  das Mikrofon nur für sich selbst (`microphone 'self'`) und Medien aus dem
  Browser-Speicher (`media-src blob:`).*
- **Blättern mit Fußpedal:** Bild auf und Bild ab (wie sie Bluetooth-Pedale
  senden) gehen zum vorigen oder nächsten System. – *umgesetzt, auch nach
  einem Klick auf Abspielen; Eingabefelder und Regler behalten die Tasten.*

### 0.14 Text und Tonhöhe beim Mitsingen

*Fertig in 0.15.0 (PR #11). Alle Punkte umgesetzt.*

- **Mitlaufender Text:** die Textzeile der gewählten Stimme groß unter den
  Noten, die gesungene Silbe hervorgehoben; Strophe wählbar. – *umgesetzt,
  über den Noten in der Leiste, die oben stehen bleibt, mit der nächsten
  Zeile darunter; die Strophe folgt dem Durchgang der Wiederholung.*
- **Text-Lernmodus:** Buchstaben des Texts stufenweise ausblenden, bis er
  sitzt. – *umgesetzt, in drei Stufen bis zu den Anfangsbuchstaben.*
- **Mitsingen mit Tonhöhen-Anzeige:** Mikrofon an, die gesungene Tonhöhe als
  Linie neben den Soll-Tönen der eigenen Stimme, Erkennung im Browser. Kein
  Punktestand, keine Auswertung auf dem Server. – *umgesetzt: Töne der
  Fokusstimme als Kästchen, der Gesang als Linie in der Oktave der Stimme,
  dazu in Worten (sauber bis 30 Cent, etwas oder zu hoch/tief); Erkennung
  mit YIN im Browser, das Mikrofon nur, solange der Schalter an ist.*

### 0.15 Ohne Netz üben und vortragen

*Fertig in 0.15.0 (PR #12). Umgesetzt bis auf die Abnahme
auf echten Geräten.* Aus der Planung
„Offline-Betrieb ohne eigene Apps“ (Oktober 2026). Ziel: Stücke, die online
bewusst „auf diesem Gerät gespeichert“ wurden, lassen sich ohne Netz
ansehen, abspielen und üben, mit allen Werkzeugen aus 0.13 und 0.14. Keine
native App, kein neuer Server: ein Service Worker innerhalb der
Nextcloud-App.

- **Vorab, nur Doku:** Den Übergabeordner (`choir_handover`, 0.12)
  schreibgeschützt mit den Chormitgliedern teilen und in der Nextcloud-App
  „Offline verfügbar“ setzen. Liefert Scans und Dateien, aber keine
  Übe-Werkzeuge. – *umgesetzt, im Administrationshandbuch unter „Übergabe
  an ein Chorsystem“.*
- **Lesen offline** für „Mit mir geteilt“: – *umgesetzt als Modul
  `offline` (aus, in keiner Voreinstellung).*
  - Service Worker über eine eigene Route (`GET /offline-worker`, Scope der
    App, CSP mit `worker-src 'self'` nur auf den Seiten, die Stücke
    speichern), als eigenes Skript gebaut; je Seite ein eigener Speicher; ist
    kein passendes Modul an, entfernt er sich und alles Gespeicherte
  - Liste der Freigaben als JSON (`GET /api/member/links`)
  - je Stück „Auf diesem Gerät speichern“: MusicXML, auf Wunsch der Scan;
    dazu die Seite und ihre Skripte samt Notensatz
  - Abgleich bei jedem Start mit Netz; Ablauf und Widerruf werden
    durchgesetzt, gesperrt nach 30 Tagen ohne Abgleich, nie länger als der
    Link gilt (auch der Service Worker antwortet dann nicht vom Gerät)
  - Hinweis ohne Netz mit Stand, Bereich „Auf diesem Gerät“ mit
    Speicheranzeige und „Alles auf diesem Gerät löschen“; ein anderes Konto
    im selben Browser beginnt leer
  - offline nicht verfügbare Funktionen sichtbar abgeschaltet, mit Grund
    („Übe-Datei“ braucht die Freigabe des Servers)
  - „Alle … Stücke auf diesem Gerät speichern“ auf einmal
  - der Scan in der Seite statt im neuen Tab, ohne Netz aus dem Speicher
    des Browsers (`frame-src blob:`)
  - öffentliche Links: nur für bestätigt gemeinfreie Fassungen (eine Lizenz
    deckt das öffentliche Zeigen, keine Kopie bei jedem Besucher), je
    Browser gespeichert, jeder Besuch mit Netz ist der Abgleich
  - *offen:* Abnahme auf iPad, Android und Firefox in einem echten
    Nextcloud, mit beiden URL-Formen (`/index.php/apps/…` und `/apps/…`)
- **Übe-Daten offline:** Übe-Einstellungen je Stück dauerhaft und
  versioniert, mit einem stabilen Schlüssel statt Titel und Komposition. –
  *umgesetzt: Tempo, Tonhöhe, Metronom und Mischpult je Fassung
  (`practiceKey`, ein Hash ohne Katalog-IDs), Übe-Stellen ziehen einmal vom
  alten Schlüssel um; alles im Browser gebündelt (`src/storage.ts`).*
  Aufnahmen bleiben wie bisher nur im Speicher.

Dafür gilt: Geschrieben wird offline nur im Browser (Übe-Stellen,
Einstellungen), nie auf den Server (Leitlinie 3). Gespeichert wird nur auf
ausdrücklichen Wunsch, getrennt je Konto. Gespeichert werden darf ein Stück
nur, wenn Chormitglieder die Noten speichern und drucken dürfen (wie beim
Scan); eine Freigabe nur zum Ansehen und Abspielen reicht nicht.

- **Konzertmappe der Chorleitung** (Phase 3 der Planung): – *umgesetzt als
  Modul `concert_folder` (aus, in keiner Voreinstellung).* Eine eigene
  Seite für Chorleitung und Bestand mit den Programmen, die noch zu singen
  sind, in ihrer Reihenfolge, je Stück Noten (mit allen Übe-Werkzeugen) und
  Scan, „Weiter“ zum nächsten Stück; ein ganzes Programm auf einmal auf dem
  Gerät speichern. Rechte wie in der Notenansicht, nie eine interne
  Erhaltungskopie; Abgleich und Sperre wie bei „Mit mir geteilt“. Die Mappe
  liest nur.

Schreiben ohne Netz (eine Warteschlange, die offline gemachte Änderungen
später an den Server schickt) ist nicht vorgesehen: Es verträgt sich nicht
mit Leitlinie 3, und „gesungen“ bestätigt die Chorleitung ohnehin nach dem
Konzert mit Netz.

### 0.17 Bereit zur ersten Veröffentlichung

*Auf `main` (PR #14, #15). Umgesetzt bis auf drei Schritte, die nur der
Maintainer gehen kann: amtliche Markenprüfung, Antrag auf das
Signaturzertifikat und Branch-Schutz mit Pflicht-CI auf GitHub. Das
Review vom 3. November 2026 bestätigt Migrationen (eingefroren mit
Prüfsumme), Release-Workflow, Audit und Dependabot; die neuen Punkte
stehen am Ende des Abschnitts.* Was nach dem ersten Release im App
Store nur noch schwer zu ändern ist, kommt zuerst.

- **Migrationen zusammenfassen und einfrieren:** die 17 Migrationen zu
  einer Grundmigration zusammenfassen und den Upgrade-Code für Vorversionen
  entfernen, die es nie gab (`ModuleDefaults`, `moveOldBackups`,
  `moveOldMarks`, Datenmigrationen). Ab dem ersten Release sind
  Migrationen unveränderlich; eine CI-Prüfung schlägt an, wenn sich eine
  veröffentlichte Migration ändert (A, T2).
- **Pflicht-CI auf `main`:** Branch-Schutz mit den CI-Jobs als Pflicht,
  kein `cancel-in-progress` auf `main`, Tags je Version (T1, A).
- **Name absichern:** amtliche Markenprüfung für „Cantoria“ (DPMA,
  EUIPO/TMview, USPTO; dort ist „CANTORIA“ in Klasse 9 eingetragen) und
  Werktitel gleichnamiger Apps, bevor das Signaturzertifikat für
  `cantoria` beantragt wird (R B13, W). Die Notiz zum App Store auf
  `cantoria` umstellen (T3).
- **Lizenztexte vollständig:** fehlende Texte in `LICENSES/` (u. a.
  LGPL-3.0 und GPL-3.0 für Verovio, OFL-1.1 für die Notenschriften, MIT,
  Apache-2.0), Hinweise zu Drittkomponenten im Release-Archiv, `reuse lint`
  auch bei reinen Doku-Änderungen (R B12, T9).
- **Release-Workflow:** `release.yml` baut ein reproduzierbares Archiv,
  prüft Tag, sauberen Arbeitsbaum, CHANGELOG-Eintrag und Signatur
  (T4, `docs/release.md`).
- **Ehrliche Texte:** Aussagen wie „nie die Notendatei“, „keine Downloads“
  und „nie eine Datei des Archivs“ in App, `info.xml` und README
  berichtigen; Abschnitt „Backups“ auf den Stand seit 0.15 bringen
  (R B5, R N7, W).
  Die Leitlinien 4 und 7 an den Code anpassen: Seit 0.15 liegen die
  Sicherungen in einem eigenen Ordner außerhalb des Archivordners (A).
- **Abhängigkeiten:** `zod` im MCP-Server aktualisieren; `npm audit` und
  `composer audit` als Pflichtschritt in der CI, Dependabot oder Renovate
  (S N10, T).

*Ergänzt am 3. November 2026; auf `main` (PR #16), umgesetzt bis auf die
Klärung der Schriftlizenz Liberation in Verovio (Version 1.04 von 2007
stand unter GPL-2.0 mit Font-Ausnahme, Verovio nennt OFL; Sache des
Maintainers, gegebenenfalls anwaltlich) und die amtliche Markenprüfung.
Der Upgrade-Job von der letzten veröffentlichten Version folgt mit dem
ersten Tag.*

- **Lizenzhinweise fertig:** die Copyright-Vermerke der Notenschriften
  (die OFL verlangt sie), die in Verovio einkompilierten Bibliotheken und
  `reuse lint` über das fertige Archiv (Rest von R B12).
- **Version auf `main` hochziehen:** `0.17.0-dev.1` in `info.xml`, damit
  Testinstanzen das neue Schema und die neuen Routen bekommen (A15, T23).
- **Release-Weg schließen:** das Archiv in jeder CI bauen und in den
  Integrationstests installieren statt einer kopierten Dateiliste; nur
  versionierte Dateien ins Archiv; den Release an eine grüne CI binden;
  das CI-Artefakt signieren oder den lokalen Build dateiweise damit
  vergleichen (bis auf `signature.json`); auf dem Rechner mit dem
  Schlüssel kein `npm ci` mit Installationsskripten; Container-Image per
  Digest, `info.xsd` mit Prüfsumme; Entwurfs-Release auf GitHub
  (A16, S N12, T16, T17, T19).
- **Migrationsliste erzwingen:** `package.sh` bricht ab, wenn eine
  Migration der Version nicht in `RELEASED` steht; der Schritt steht in
  `docs/release.md`, der Upgrade-Test vor dem Upload (T15, A16).
- **CI auf `main` ohne Lücken:** eine Concurrency-Gruppe je Commit, damit
  kein wartender Lauf verworfen wird (T14, T1).
- **Sicherungsformat vorziehen** (aus 0.20): logische Tabellennamen und
  Ablehnung einer Sicherung ohne bekannte Tabelle, weil das Format mit dem
  ersten Release zum Vertrag wird (A3).
- **Ehrliche Texte zum Scan und zum Üben ohne Netz:** `info.xml`, README
  und Szenario „Auch öffentliche Seiten“ stellen den Scan in öffentlichen
  Links nicht als rechtegeprüft dar, solange 0.18 offen ist (R B19);
  „practise on the train“ vorsichtig fassen bis zur Geräteabnahme (W B4);
  README-Reste wie „never a file of the archive“ berichtigen (R B5, W B21).
- **Markenprüfung als Schritt in `docs/release.md`:** vor dem Antrag auf
  das Zertifikat; nach einer nicht amtlichen Quelle ist „CANTORIA“ in den
  USA für Monotype in Klasse 9 und 16 eingetragen (R B13, W B6). Danach
  über den Namen des Repositorys entscheiden und die Store-Bilder auf den
  Tag der Version statt auf `main` verweisen lassen (W B20).
- **Positionierung im Store-Text und README:** Archiv und Rechte für den
  vorhandenen Bestand, neben dem Chorsystem; README verlinkt
  `alongside-a-choir-system.md` und `for-choir-members.md` (W B13, W B14).

*Ergänzt am 3. November 2026, zweite Runde; auf `main` (PR #16), umgesetzt
bis auf den Probelauf der Release-Kette (erst nach dem Merge möglich), den
Vergleich der Migrationsliste mit dem vorigen Tag und die Punkte des
Maintainers: Branch-Schutz mit dem Pflicht-Check „CI result“, Angaben des
Repositorys auf GitHub (W B22), anwaltliche Klärung der Schrift Liberation
(bis dahin als GPL-2.0 mit Font-Ausnahme ausgewiesen) und die Unterlage für
den App Store, die noch `package.sh --sign` nennt (T3).*

- **Kleine Fehler im neuen Code, vor der nächsten Version:** Das Pedal
  überspringt kein Stück mehr, wenn man während des Ladens drückt
  (`offerNext` beim Stückwechsel zurücksetzen), und ein Aufruf mit
  `?item=` setzt den Fokus in die Noten (U37). Eine öffentliche Seite mit
  einem Stück, das nicht behalten werden darf, löscht nicht mehr alle
  offline behaltenen öffentlichen Stücke (A24). Das Screenshot-Werkzeug
  bricht nicht mehr beim ersten Bild ab (`this.look = null` im
  Konstruktor verdeckt die Methode `look()`, D31). „Not available.“ ist
  übersetzt (A27).
- **Probelauf der Release-Kette:** `release.yml` ist noch nie gelaufen.
  Nach dem Merge einmal per Dispatch, den finalen Weg mit Tag in einem
  Fork, dazu Build-Provenance; die Concurrency-Gruppe enthält
  `github.workflow`, damit ein manueller Lauf den Lauf des Pushs nicht
  abbricht (T25, T28, A26).
- **Branch-Schutz möglich machen:** ein Sammel-Check `ci-ok` und die
  Entscheidung über die Pfade im Workflow statt `paths-ignore`, damit
  Pflicht-Checks reine Doku-PRs nicht blockieren; danach `main` schützen
  (T26).
- **Worker-Test in der CI echt:** Der Test des Service Workers läuft heute
  nur mit gebautem `js/` und prüft im Unit-Job nichts. Das Einsetzen in
  den Worker als reine Funktion testen oder vor den Unit-Tests bauen,
  übersprungene Tests als Fehler werten (T24).
- **Migrationsliste:** ein Unit-Test „jede Migration steht in
  `RELEASED`“ schon im PR, der Vergleich mit dem vorigen Tag, und nur
  `-dev.N` gilt als nicht final, sonst liefe ein `1.0.0-rc.1` ohne die
  Prüfungen auf Tag und CHANGELOG (T27, T30, A26).
- **Pinnen wie zugesagt:** das Image der REUSE-Action (`fsfe/reuse:6`)
  oder `reuse` selbst in fester Version mit `--require-hashes`,
  `curl --retry`; signieren mit `occ` aus einem nicht installierten
  Server-Archiv (T29, S N21).
- **Texte zur Release-Kette:** `SECURITY.md` (Abschnitt „Releases“ nennt
  noch `package.sh --sign`), die Unterlage für den App Store, CHANGELOG
  (`0.17.0-dev.2`) und `tests/README.md` auf `sign.sh` und `compare.sh`
  umschreiben; „four routes“ bei `MemberController`, ODS in
  `SECURITY.md` (S N20, T31, T3, N5).
- **Repository herrichten (Maintainer):** Auf GitHub ist das Repository als
  Fork von `Bibo-Joshi/orchestrascoresmanager` geführt, mit dessen
  Beschreibung und Homepage, ohne Topics und ohne Release. Fork lösen
  (über den GitHub-Support) oder neu anlegen, Beschreibung, Homepage und
  Topics setzen (W B22).
- **PostgreSQL:** – *umgesetzt: Die App lässt sich auch auf PostgreSQL
  installieren und damit in Nextcloud All-in-One; die Integrationstests
  laufen in der CI auf Nextcloud 33 und 35 je mit MariaDB 11.8 und
  PostgreSQL 17 (W B23).* SQLite und Oracle bleiben ausgeschlossen.
- **Store-Text und README nennen die Grenzen:** Chormitglieder
  brauchen ein Nextcloud-Konto oder einen öffentlichen Link; Abgrenzung
  zum Orchestra Scores Manager 2.0.0 (W B32, W B26).
- **Schriftlizenz Liberation:** als GPL-2.0 mit Font-Ausnahme ausweisen,
  mit Lizenztext und Quellverweis (R B25). *Entschieden am 16. November
  2026: Das bleibt so, statt anwaltlich zu klären, ob Verovios Angabe OFL
  auch für die Version 1.04 gilt; die Hinweise stimmen damit für beide
  Fälle.*

*Ergänzt am 10. November 2026: fünf Optimierungsrunden über alle Aspekte
(PR #18), umgesetzt.*

- **Keine verlorenen Eingaben:** Dialoge behalten das Getippte, wenn das
  Speichern scheitert, und die Seite warnt vor dem Verlassen mit
  ungespeicherten Änderungen.
- **CI mit Upgrade-Test:** ein Job aktualisiert eine Instanz mit dem Stand
  des Zielzweigs und dessen Testdaten auf das neue Archiv, führt die
  Migrationen aus und prüft, dass keine Tabelle Zeilen verliert.
- **Liederbuch:** aus einem Programm oder einer Auswahl im Werkverzeichnis
  ein PDF mit Titelblatt, Inhaltsverzeichnis und Seitenzahlen, nur mit
  Stücken, deren Rechte Kopien für die Mappen oder die Druckstation
  erlauben; jedes Liederbuch steht im Protokoll (Modul „Liederbücher“).
- **Repertoire finden und wiederverwenden:** Filter nach Besetzung, Sprache
  und Höchstdauer, Sortierung nach „lange nicht gesungen“; ein neues
  Programm aus einem bestehenden.
- **Bestand pflegen:** Hinweis auf mögliche Dubletten beim Neuzugang;
  Leihmaterial mit Verleiher und Rückgabedatum und einer Karte auf der
  Startseite, wenn die Rückgabe naht.
- **Chormitglieder:** die gewählte Stimme bleibt auf dem Gerät gemerkt und
  wird mit den übrigen Übe-Daten gelöscht.
- **Performance:** Zählen in der Datenbank statt alle Programmpunkte zu
  lesen; Aufgaben und Zusammenführungen lesen nur die betroffenen
  Exemplare und Programmpunkte; der Start lädt Werkverzeichnis und
  Startparameter parallel.
- **Dokumentation:** englischer Schnellstart, Architekturübersicht für die
  Entwicklung, Angaben zum Sicherungsordner berichtigt.

### 0.18 Rechte auf allen neuen Wegen

*Geplant (Review 29. Oktober 2026); der erste Punkt ist auf `main`
(PR #14).* Leitlinie 2 gilt auch für die Wege, die mit 0.12 bis 0.15
dazukamen. Das Review vom 3. November 2026 zählt diesen Meilenstein als
größten offenen Block vor 1.0; zuerst kommen der Scan in öffentlichen
Links (R B2) und die Exporte (S N1).

- **Konzertmappe an die Speicherregel binden:** – *umgesetzt:
  `ConcertFolderService::keepDenial` prüft das Speichern auf dem Gerät,
  die Mappe zeigt keine Erhaltungskopien (R B1, B3 laut Review vom
  3. November erledigt).* Auf dem Gerät gespeichert
  wird nur, was Chormitglieder speichern und drucken dürfen, wie bei
  „Mit mir geteilt“; heute prüft `ConcertFolderService::keepDenial` nur
  Ansehen und Erhaltungskopie (R B1). Ob die Mappe interne
  Erhaltungskopien überhaupt zeigen darf, wird entschieden und
  dokumentiert (R B3).
- **Server sagt, was bleiben darf:** ein Header (z. B. `X-Cantoria-Keep`),
  den der Service Worker beachtet, statt jede 200-Antwort zu speichern
  (S N5).
- **Exporte ohne Erhaltungskopien:** `/api/export` und die CSV-Dateien in
  `_cantoria-app/` filtern Erhaltungskopien und Konten-IDs nach Rolle; der
  Paritätstest deckt alle Rollen ab, auch `reader`, `member` und Admins
  (S N1, T6).
- **Scan in öffentlichen Links:** eigene Nutzungsart für den Download des
  Scans; eine Lizenz zur Online-Veröffentlichung reicht nicht (R B2).
  Veröffentlichung bei einem Rechtekonflikt aussetzen (R M4).
- **Übergabeordner:** nur bereinigte MusicXML (ohne Kommentare und
  Encoder-Angaben), wie bei Ausschnitten (S N4).
- **Nutzungsarten schärfen:** MusicXML und fremde Aufnahmen brauchen eine
  eigene Nutzungsart, „Download und Ausdruck“ deckt sie nicht (R B6, B7).
- **Offline-Kopien an das Lizenzende koppeln:** Läuft eine Lizenz ab oder
  endet eine Freigabe, wird die Kopie auf dem Gerät beim nächsten Abgleich
  gelöscht, nicht nur gesperrt (R B8).
- **„Traditionell“ nicht als gemeinfrei vorschlagen,** solange ein
  Bearbeiter oder die Quelle fehlt; Doku zu § 66 UrhG berichtigen (R B4).
- **Sicherungsordner absichern:** Eigentümer und Freigaben vor der
  Wiederverwendung prüfen, den Ordner nicht an das Konto einer einzelnen
  Person hängen (S N2, A).
- **Kleinere Lücken:** Aufgaben zu Erhaltungskopien nur für Rollen, die sie
  sehen dürfen (S N3); Delegation über Unteradmins absichern (S N7); beide
  Prüfungen auf Erhaltungskopie über `RightsPolicy` (S N8); Download der
  Vollsicherung protokollieren (S N9).
- **Zweites Datenschutz-Paket:** Auskunft um `createdBy` und `decidedBy`
  ergänzen, Löschkonzept für das Protokoll (Leitlinie 3 nennt die
  gesetzliche Ausnahme), rechtlicher Hintergrund und Vorlagen um Üben ohne
  Netz, Konzertmappe, Mikrofon und Speicher im Browser (§ 25 TDDDG)
  ergänzen (R B9–B11).
- **Abmelden und gemeinsames Gerät:** prüfen und dokumentieren, was nach
  dem Abmelden auf dem Gerät bleibt; `SECURITY.md` danach berichtigen
  (S N6).

*Ergänzt am 3. November 2026; auf `main` (PR #16). Mit PR #16 sind auch die
früheren Punkte dieses Meilensteins umgesetzt (Exporte, Scan in
öffentlichen Links, Übergabeordner, Nutzungsarten, Lizenzende, § 66 UrhG,
Aufgaben, Delegation, Protokoll, Datenschutz-Paket, Abmelden am
gemeinsamen Gerät, Bestätigungsdialog für die neuen Wege). Am gemeinsamen
Gerät räumen Firefox, Safari und Edge schon beim Abmelden auf, Chrome erst
beim nächsten Aufruf einer Seite von Cantoria; Abmeldungen über SSO und
abgelaufene Sitzungen deckt das nicht ab (S N6, `SECURITY.md`). Zwei
Entscheidungen liegen beim Maintainer: ob „Konto vergessen“ die Konto-IDs in Belegen wie `createdBy`
entfernt (R B9), und ob der Sicherungsordner vom Konto der
Archivverwaltung gelöst wird (S N2; heute nur in einen privaten Ordner
dieses Kontos, sonst hält die Sicherung an).*

- **Links verlängern mit Grenzen:** eine feste Obergrenze ab Erstellung
  und höchstens bis zum Ende der Lizenz; abgelaufene öffentliche Links
  nur mit neuem Token; Rate Limit auf der Route; das Lizenzende geht mit
  auf das Gerät (S N14, R B20, R B8).
- **Programm teilen nachschärfen:** nie einen Link verkürzen und das
  nicht „verlängert“ nennen; Notiz und Scan gelten auch für verlängerte
  Links; nur die gewählten Programmpunkte beschreiben; Hinweis, wenn die
  Lizenzanzahl kleiner ist als die Gruppe der Chormitglieder
  (U23, A18, W B17).
- **Erhaltungskopien in Programmen nach Rolle:** Konzertdetail in App und
  Agenten-API sowie `share-options` zeigen sie nur Rollen, die sie sehen
  dürfen; der Paritätstest deckt Programme ab (S N13).
- **Echte Rollentests** für Programm teilen, Verlängern und die neuen
  Routen statt weggestubbter `Roles`; `SECURITY.md` um Verlängern,
  Programm teilen und die Release-Kette ergänzen (T18, S B10).
- **Drucken nach den Rechten:** Die Druckansicht für Mitglieder,
  öffentliche Links und Konzertmappe gibt es nur, wenn die Nutzungsart
  Ausdruck erlaubt (§ 53 Abs. 4 UrhG); die Anleitung für Chormitglieder
  sagt, was sie mit den Noten dürfen und was das Mikrofon tut
  (R B21, R B23).
- **`X-Cantoria-Keep` auch für die Mappe,** den Worker nur mit dem Modul
  „Üben ohne Netz“ ausliefern (S N5).
- **Bestätigungsdialog** um die neuen Wege ergänzen, Bestätigung beim
  Abspielen nach außen prüfen (R B14, B15, M4).

*Ergänzt am 3. November 2026, zweite Runde; auf `main` (PR #16), umgesetzt
bis auf: ob ein Schutzstatus „unbekannt“ auch als Rechtekonflikt gilt
(würde viele öffentliche Links schließen; Entscheidung des Maintainers).
Die Entscheidung zu MusicXML auf Geräten (R B26) ist vorsichtig getroffen
und sollte vor 1.0 anwaltlich bestätigt werden.*

*Am 16. November 2026 nachgezogen (auf `main`):* Das Manifest des
Übergabeordners merkt sich bei MusicXML neben dem Stand der Quelle auch
die Fassung der Bereinigung (`HandoverService::CLEANING`); ändert sie
sich, schreibt der nächste Lauf alle alten Dateien neu. Unter „Schutz“
kommen bestätigte gemeinfreie Fassungen wieder vor, deren Vorschlag jetzt
„unbekannt“ lautet, weil der Bearbeiter fehlt (eigene Gruppe, zählt bei
den offenen Rechten der Startseite mit; Links schließt das nicht).
„Mit mir geteilt“ liest die Personen aller Beteiligten eines Stücks in
einer Abfrage und die Lizenzen je Fassung einmal je Aufruf; ein Lasttest
mit 200 Links auf 50 Stücke zählt die Abfragen (Rest von A25).

- **Eine Regel für Behalten und Drucken:** heute steht sie an fünf
  Stellen, und öffentliche Links prüfen bei einem Rechtekonflikt nur
  `isConfirmed()`. Eine gemeinsame `deviceDenial` und `printDenial` in
  `RightsPolicy` für Mitglieder, öffentliche Links, Konzertmappe und die
  Hinweise im Frontend, die Liste der Nutzungsarten an einer Stelle, ein
  Matrixtest (A23, R B30).
- **Ordner räumen, wenn Rechte wegfallen:** Übergabe- und Spiegelordner
  entfernen Dateien, die die Rechte inzwischen verbieten; eine Datei gilt
  erst nach der Prüfung als behalten (A22).
- **MusicXML auf Links:** entscheiden und dokumentieren, ob eine Lizenz
  zur Online-Veröffentlichung die vollständige MusicXML deckt; heute geht
  sie an alle Besucher. Das Handbuch nennt das „als Notenbild“ (R B26).
- **Liedfolge und Statistik ohne Erhaltungskopien:** die CSV der
  Liedfolge und die Statistik prüfen `isPreservationCopy` und Rolle, der
  Paritätstest deckt beide ab (S N17).
- **Löschfrist auch für Protokollwerte:** Aufbewahrungsfrist und Löschung
  entfernen Konten auch aus den alten und neuen Werten (bei Bestätigungen
  steht das Konto dort); die Auskunft umfasst diese Werte (R B27, R B9).
- **Bearbeiter-Regel für alle Bearbeitungen,** nicht nur bei
  traditionellen Melodien; „Original“ in der Meldung eindeutig erklären;
  „Traditionell (gemeinfrei)“ umbenennen, Präzisierungen zu § 66 UrhG
  (R B24, R B33).
- **§ 25 TDDDG vollständig:** Neu-Markierung, Hash des Kontos und
  Registrierung des Workers in die Vorlagen; die Ausnahme nach § 25
  Abs. 2 Nr. 2 nicht ohne Vorbehalt zusagen; Speicherungen ohne Zutun
  verringern (R B28).
- **Konzertmappe an das Lizenzende:** `keepUntil` auch für die Mappe, der
  CHANGELOG sagt das schon (R B29).
- **Freigaben im Sicherungsordner:** auch geteilte Dateien und Unterordner
  (`annual-snapshots`) erkennen, mit `getSharesInFolder` rekursiv und
  Test (S N16).
- **Gemeinsames Gerät:** die Listen-Seite nur ohne Netz vom Gerät
  beantworten oder vorher das Konto prüfen; `SECURITY.md` dazu genauer
  fassen, Test für den Worker (S N19).
- **Upgrade-Job jetzt:** vom Basiszweig aus, nicht erst mit dem ersten
  Tag; die neue Migration aus PR #16 ist der erste Fall (M1, A15).
- **Testlücken der neuen Wege:** Integrationstests für
  `AccountRecordFinder`, `pseudonymizeBefore`, Programm teilen und
  Verlängern; Tests für `ProgrammeShareDialog.vue` und `ModulesCommand`;
  eine Rollen-Hilfe in den Tests statt zwei (T32).
- **Kleinigkeiten:** kein Konto im Log von `ReviewService`, HMAC für
  Programmschlüssel und `practiceKey`, unbekannte Gruppen-IDs ablehnen
  (S N20, S N21).
- **Werkverzeichnis zum Mitnehmen** (Modul `portable_catalog`, in keiner
  Voreinstellung) – *umgesetzt (30. November 2026).* Ein neuer Weg nach
  außen für Menschen ohne Konto und für Tage ohne die Nextcloud, an
  dieselbe Regel gebunden wie ein öffentlicher Link auf einem Gerät
  (Leitlinie 2). Stufe 1: das Werkverzeichnis als eine HTML-Datei mit
  Suche, Filtern und Druckansicht, die sich aus einem Ordner öffnet.
  Stufe 2: ein Paket statischer Dateien für einen beliebigen Webspace,
  mit Notenansicht und Übehilfen für Fassungen, die zur Veröffentlichung
  freigegeben und als gemeinfrei bestätigt sind, und einem Service
  Worker, der das ganze Paket auf dem Gerät hält. Weder PHP noch
  Datenbank noch Nextcloud am Zielort; die App lädt nichts hoch. Eine
  ausgegebene Kopie lässt sich nicht zurückholen, deshalb nie Noten unter
  einer Lizenz, keine Erhaltungskopien, Notizen, Ausleihen oder Konten.
  Offen: Geräte-Prüfung (Teil 1, Punkt 23); ein Auftrag, der
  das Paket regelmäßig auf einen Webspace legt, bleibt Sache des Chors
  (`occ cantoria:portable-catalog`).

### 0.19 Üben und Vortragen am Gerät

*Auf `main` (PR #14). Umgesetzt:* Sängeransicht mit einem Übe-Bereich in
benannten Abschnitten in beiden Ansichten, Faltung nach der Höhe, Leiste
in der Höhe begrenzt, Vortragsmodus der Konzertmappe, ein Muster für „ohne
Netz speichern“ mit Hinweis auf den Home-Bildschirm, Skripte bei jedem
Start mit Netz, Programm mit dem Chor teilen und Links verlängern,
Kontrastmodus und Auswahl nicht nur über Farbe, Druck der Noten.
*Offen:* Scan am Handy als eigene Ansicht, gemeinsames `useKeptPieces`,
Vortragsmodus in der Notenansicht des Archivs, Geräte-Prüfung.
Das gemeinsame `usePlayback` kam am 16. November 2026 (auf `main`).

- **Sängeransicht neu ordnen:** zuerst die Stimme, dann was von ihr
  abhängt; die Übe-Werkzeuge in benannte Abschnitte statt über 20
  Bedienelemente in einem Bereich; die Anzeige „Aufnahme läuft“ immer
  sichtbar (U 1, D4, D7).
- **Die Noten bleiben sichtbar:** Faltung auch nach der Höhe (Handy im
  Querformat), die oben haftende Leiste in der Höhe begrenzt; Mitscrollen
  und Blättern kennen die Leiste (U 2, D2, D5).
- **Vortragsmodus** für Konzertmappe und Notenansicht: Vollbild,
  Bildschirm wach halten, „Weiter“ auch unten und per Fußschalter-Taste
  (D1, U 7).
- **Offline nach einem App-Update:** Der Service Worker lädt beim Start mit
  Netz alle Skripte aus dem Vite-Manifest vor, nicht erst beim Speichern
  eines Stücks (A, `worker.ts`, `device.ts`).
- **Ein Muster für „ohne Netz speichern“** auf allen drei Seiten, mit
  verständlichen Fehlern statt „Load failed“; der Hinweis auf den
  Home-Bildschirm kommt vor dem Speichern, mit dem getrennten Speicher
  unter iOS (U 4, U 6). Die Konzertmappe speichert nur, wenn das Modul
  „Üben ohne Netz“ an ist (U 7).
- **Scan am Handy:** PDF nicht im Rahmen unter den Noten, sondern als
  eigene Ansicht; auf iOS und Android prüfen (U 3, D8).
- **Programm mit dem Chor teilen:** ein Link für ein ganzes Programm,
  Links verlängern statt neu anlegen (U 5).
- **Eine Notenansicht:** Archiv- und Sängeransicht teilen
  `usePlayback` und `useKeptPieces`, gleiche Faltgrenzen, gleiche
  Knopfnamen (A, D6). Das gemeinsame CSS steht unter „Nach 1.0“.
- **Barrierefreiheit:** Windows-Kontrastmodus (`forced-colors`), Auswahl
  in Listen nicht nur über Farbe, offene Befunde aus 0.9.1 (D3, D9, U, D).
- **Geräte-Prüfung** nach `docs/de/geraete-pruefung.md`, mit Protokoll,
  auch für 0.13 bis 0.15.

*Ergänzt am 3. November 2026; auf `main` (PR #16), auf Geräten ungeprüft.*

*Am 16. November 2026 nachgezogen (auf `main`):* Die Abspiel-Logik steht
einmal in `src/score/usePlayback.ts`; die Notenansicht des Archivs und die
geteilten Seiten nutzen sie beide, mit eigenem Test. Konzertmappe und
öffentliche Links liefern ein eigenes Manifest mit ihrer Adresse als
Startadresse (`/concert-folder/manifest`, `/p/{token}/manifest`) und
setzen es an die Stelle des Manifests des Themings (U25). Bis zur
Geräte-Prüfung bleibt der Hinweis auf das Lesezeichen.

- **Bühnenansicht reparieren:** Vollbild für das ganze Dokument statt nur
  für den Abschnitt des Stücks, damit Rückfragen und Auswahllisten
  sichtbar bleiben; nach jedem Stückwechsel liegt der Fokus in den Noten,
  damit das Pedal sofort blättert, mit Test (D18, U22, U26). Vor der
  nächsten Version.
- **Bühnenansicht fertig:** Einstellungen im Modus eingeklappt, Ausgang in
  der Leiste, Escape auch ohne Vollbild, Zielgrößen 48 px; Bühnenansicht
  auch in der Sängeransicht (D19).
- **Offline fertig bauen:** Vite-Manifest, Vorladen im `install` des
  Workers, die Korrektur beim Start auch in `PublicApp.vue`, ein Prüffall
  „Update zwischen Speichern und Konzert“ (A1, A17).
- **Erst `useKeptPieces`, dann `usePlayback`:** Die gemeinsame Bedienung
  steht, die Logik ist noch doppelt (32 gleichnamige Funktionen) (A6, M5).
- **Home-Bildschirm und Zurück:** prüfen, welche Adresse der
  Home-Bildschirm öffnet (Konzertmappe statt Archiv); der Hinweis für
  iPhone und iPad auch beim Knopf „Alle … ohne Netz“; die Zurück-Geste
  führt zur Liste, nicht aus der Seite (U25, U27, U29).
- **Konzertmappe nennt, was fehlt:** „10 von 12 Stücken“ mit Grund
  (U28).
- **Barrierefreiheit der neuen Teile:** haftende Leisten verdecken den
  Fokus nicht (`useStickyHeader` in beiden Notenansichten, WCAG 2.4.11);
  Auswahl im Kontrastmodus über einen echten Rahmen statt `box-shadow`;
  eine gemeinsame Höhengrenze; Überschriften im Übe-Bereich klar von
  Feldbeschriftungen getrennt (D20, D21, D23, D25).

*Ergänzt am 3. November 2026, zweite Runde; auf `main` (PR #16), umgesetzt
und in Chromium geprüft; der Rest gehört zur Geräte-Prüfung.*

- **Bühnenansicht beginnt bei den Noten:** Kopf, Scan-Knopf, Textverweis,
  Notiz und Anleitungslink im Modus einklappen; heute beginnen die Noten
  bei 37 % der Höhe (iPad quer) und bei 52 % in „Mit mir geteilt“, am
  Handy quer bleiben 28 px. Zielgrößen 48 px auch außerhalb der Leiste;
  Escape mit offenem Dialog schließt nur den Dialog (D27, D32, D33, U48).
- **Fokus nie verlieren:** nach dem Schließen der Scan-Ansicht am Handy
  und nach der Löschbestätigung zurück auf den auslösenden Knopf, mit
  Komponententests (D28).
- **Zurück schließt den Scan:** Die Zurück-Geste schließt den Scan im
  Vollbild; die Einträge im Verlauf je Stück führen vorhersehbar zurück
  (U39).
- **„Aufnahme verwerfen?“ lesbar:** die Antworten nicht abschneiden
  (D29).
- **Ein Name fürs Aufräumen:** „Von diesem Gerät entfernen“ sagt, dass
  auch die Übedaten gehen, und heißt überall gleich; zwei Knöpfe mit
  derselben Bestätigung zusammenlegen; zwei Knöpfe „Anzeigen“
  unterscheiden (U43, D36).
- **iPad-Hinweis einheitlich** in der App und in den Handbüchern (U38).
- **„Mit mir geteilt“:** Programmüberschriften sehen anders aus als
  Stücktitel, „Neu“ gehört zum zugänglichen Namen; die Scroll-Polsterung
  gilt nur, wo eine Leiste haftet (D35, U49, D34).

*Ergänzt am 4. Dezember 2026; geplant, außer wo „umgesetzt“ steht.*

- *Umgesetzt in PR #26:* Tonhöhe beschreiben statt bewerten (P1),
  Bühnenansicht ohne Überraschungen (P2, P3), Tipp auf die eigene Stimme
  macht sie lauter (PD1), Text unter den Noten ab Stufe 1 aus (P7, PD2).
  Offen: ein Wort per Tipp aufdecken, Stufe je Stück merken.
- **Zwei Aufnahmen vergleichen:** die vorige Aufnahme bleibt bis zum
  Verlassen des Stücks, „Vorige anhören“ (P6; ein Hinweis, dass eine neue
  Aufnahme die letzte ersetzt, ist in PR #26).
- **Werkzeuge im Lernweg:** gemerkte Stellen bei „Takte und Tempo“ (PD3)
  und die Abspielart „Ohne diese Stimme“, auch in Übe-Dateien (PD4) –
  *umgesetzt in PR #26.* Offen: Anfangstöne bei „Takte und Tempo“, „Ab
  hier“/„Bis hier“ und Taktnummern an jedem fünften Takt (PD3, PD8).
- **Handy:** Die Übe-Leiste nimmt mehr als die Hälfte des Bildschirms ein;
  eine kompakte Leiste und gemerkte Einstellungen (G4, G5, G13, G14, G17).
- **„Ohne Netz nutzbar bis …“** sichtbar in „Mit mir geteilt“ und in der
  Konzertmappe, hervorgehoben ab sieben Tagen vorher (P9).
- **Abnahme in einer echten Nextcloud:** Geräte-Prüfung, Teil 3 (X9, X).

*Ergänzt am 29. Dezember 2026 (Runden 1 bis 3); geplant.*

- **Strophe wählen** für Mitlesen, Text-Lernmodus und gesungene Stimme;
  der Link setzt sie vor (PD2).
- **Lernstufe in der Leiste:** allein · lauter · ohne neben den
  Stimm-Knöpfen, mit der kompakten Leiste (PD3).
- **Eine Übe-Leiste** als gemeinsamer Baustein für Archiv und Sänger, mit
  Takt und Stimm-Chips auch im Archiv; das Tempo nur an einer Stelle (D10,
  D9); ein Knopfpaar – / + am Transponieren, falls −2 am Handy schwer zu
  treffen ist (PD2, Runde 3).
- **Abweichungen auch im Archiv zeigen:** „Transponiert“ und „Mischpult
  geändert“ mit Zurücksetzen auch in der Notenansicht des Archivs (PD5).
- **Bilder neu** nach den Textänderungen, vor 0.19.0 (D17).
- **Geräte-Prüfung auf Deutsch** (K10) – *umgesetzt am 29. Dezember 2026
  (Runde 2)*; neue Prüfpunkte kommen dorthin, nicht in die Roadmap.
- **Ohne Noten lernen (Runde 2):** „Ganzer Text“ auch ohne Abspielrecht (PD12);
  Stellen nach Wörtern benennen und finden (PD13b); eine Lernstufe
  „Auswendig“, die die Noten einklappt (PD14).
- **Klein (Runde 2):** Anstimmzettel mit `beat-unit` („♩. = 60“, D19); ein Test in
  `usePlayback.test.ts` prüft nur sich selbst (T11).

### 0.20 Einführen und umsteigen

*Teilweise auf `main` (PR #14). Umgesetzt:* Einrichtung nach Szenarien als
eigener Schritt, Begriffe (Chorportal, Chorsystem, „Mit mir geteilt“,
Tonhöhe und Transponieren, englische Rollennamen) mit Glossar und
Doku-Test, der zitierte Meldungen gegen die Oberfläche prüft, die Meldung
„für Chormitglieder abgeschaltet“ statt „keine Rolle“, einseitige
Anleitung für Chormitglieder, neues App-Icon, Store-Text.
Mit PR #16 dazu: Import aus CSV, XLSX und ODS mit Vorlage und neutralem
Spaltennamen, Doku für Hoster, Sicherung mit logischen Tabellennamen und
`cantoria_mirror_files`.
*Offen:* Demo, freie Zuordnung der Spalten (nach 1.0); die Bilder von
0.18.0 stammen aus Nextcloud 33, neue Bilder nach den Textänderungen
(D17, 29. Dezember 2026). Download und Wiederherstellung der Sicherung als
Datenstrom kamen am 16. November 2026 (auf `main`).

- **Import-Assistent:** XLSX und ODS neben CSV, eine Vorlagedatei und
  neutrale Spaltennamen (heute z. B. „Auf Singste seit“); die freie
  Zuordnung der Spalten kann nach 1.0 kommen (W).
- **Einrichtung nach Szenarien:** ein Einrichtungsschritt „Was macht Ihr
  Chor?“ statt (heute) 62 Modul-Schaltern, mit Anzeige, welche Voreinstellung gilt
  (U 8).
- **Begriffe:** Chorportal und Chorsystem, „Tonhöhe“ für Transponieren und
  für den eigenen Gesang, englische Rollennamen vereinheitlichen; Glossar
  und Doku-Test erweitern (U 9). Die Meldung für ein abgeschaltetes Modul
  sagt das, nicht „keine Rolle“ (U 11).
- **Doku und Bilder auf Stand 0.16:** Screenshots neu, auch vom Handy, vom
  Üben und von der Konzertmappe, mit axe-core beim Erzeugen; eine
  einseitige Anleitung für Sänger; Doku für Hoster (Datenbank,
  MuseScore-Dateien, Home-Bildschirm) (U 10, D12, W).
- **Neues App-Icon** für Cantoria, unterscheidbar von Dateien und
  Konzertmappe, Dashboard-Icons ohne feste Farbe (D10).
- **Rückweg fertig:** Sicherung mit logischen Tabellennamen und Prüfung
  beim Einspielen, `cantoria_mirror_files` in der Sicherung, ODS, Download
  und Wiederherstellung als Datenstrom (A).
- **Zeigen, was es kann:** Demo oder kurzes Video, Store-Text und
  Doku-Seite „Cantoria neben anderen Lösungen“ (W).

*Ergänzt am 3. November 2026; auf `main` (PR #16), umgesetzt bis auf die
neuen Bilder: Das Werkzeug kennt die neuen Szenen und prüft mit
axe-core, aufnehmen lässt es sich nur in einer Nextcloud mit den
Demodaten.*

- **Die Sänger erfahren von neuen Stücken:** nach dem Teilen eines
  Programms ein Text zum Kopieren für die Nachricht an den Chor;
  „Mit mir geteilt“ nach Programmen und in ihrer Reihenfolge, mit
  „neu“-Markierung; die Anleitung für Chormitglieder immer erreichbar
  (U24, U33).
- **Ablaufende Links sichtbar:** Hervorhebung vor dem Ablauf, ein
  beschrifteter Knopf „Verlängern“ statt nur eines Symbols (U30).
- **Einrichtung in einer Reihenfolge:** Schritt „Funktionen“ vor
  „Rollen“, die Checkliste prüft die Rollen des gewählten Szenarios,
  Voreinstellungen eingeklappt unter den Szenarien; ein Test prüft die
  Szenarien gegen die Voreinstellungen (U31, A19).
- **Import mit Vorlage:** das Spaltenformat dokumentieren, Vorlage als
  CSV und ODS; im Export ein neutraler Spaltenname statt „Auf Singste
  seit“, der alte Name bleibt beim Import gültig (U32, W B15, W B16).
- **Bilder neu:** das Screenshot-Werkzeug kennt Übe-Bereich, Konzertmappe,
  Bühnenansicht, Speichern ohne Netz, Programm teilen, Handy, Kontrastmodus
  und Druck und prüft mit axe-core; danach alle Store-Bilder und die
  deutschen Bilder neu (W B18, D22, D12, U12).
- **Erklärung zur Barrierefreiheit belegen:** nur Prüfungen nennen, die es
  mit Werkzeug oder Protokoll gibt, und die bekannten Grenzen ergänzen
  (D22).
- **Begriffe und Texte nachziehen:** Modul, Rolle und Store-Text sprechen
  nicht nur von „Ausschnitten“; die Begriffsregel per Test auch über
  `docs/de`; der Zitat-Test deckt die Anleitung für Chormitglieder ab;
  `extract.mjs` erfasst auch Gründe in `'message' =>`; das CHANGELOG nennt
  keine Gruppenwahl, die es nicht gibt (U34–U36, T20, A20, R B22).
- **Doku für Hoster:** Datenbankprüfung und MusicSheet Viewer ergänzen
  (W B11).

*Ergänzt am 3. November 2026, zweite Runde; auf `main` (PR #16), umgesetzt
bis auf die neuen Bilder selbst (das Werkzeug ist repariert und kennt die
Szenen, aufnehmen geht nur in einer Nextcloud mit den Demodaten).*

*Am 16. November 2026 nachgezogen (auf `main`):* Die Sicherung wird beim
Herunterladen Block für Block gesendet und beim Wiederherstellen Zeile
für Zeile gelesen (`BackupReader`), erst ganz geprüft und dann in einer
Transaktion geschrieben; die Obergrenze liegt bei 512 MB statt beim
Arbeitsspeicher von PHP, ein Lasttest liest 120 000 Zeilen mit weniger
als 2 MB Zuwachs. Die Abgrenzung zum Orchestra Scores Manager steht in
`alongside-a-choir-system.md` (deutsch und englisch) und mit einem Satz
im Store-Text. Der Versionshinweis für den Store („Seit 0.16 auf einen
Blick“) steht im `CHANGELOG.md`, `docs/release.md` nennt den Schritt.

- **Abgelaufene Links zeigen:** Sie erscheinen heute nirgends, also lässt
  sich ein Link nach dem Ablauf nicht mehr verlängern (U40).
- **Datum vom Server:** Der Dialog zum Verlängern schlägt das späteste
  Datum vor, das der Server erlaubt, statt heute plus 183 Tage; die
  Vorschau in „Programm teilen“ nennt den richtigen Grund (U41).
- **Programm teilen** verwendet keine vorhandenen Links mit Stimme oder
  Tempo wieder (U45).
- **Nachricht an den Chor:** bearbeitbar, mit Datum, Anmeldung, Anleitung
  und einem Hinweis, was die Sänger mit den Noten dürfen (U42, R B32,
  W B29).
- **Import:** Die Beispielzeile der Vorlage wird nicht importiert und
  verdrängt kein echtes „1-1“; die Signaturspalte ist als Text
  formatiert; Datumszellen aus Excel werden umgerechnet statt als
  Seriennummer gespeichert; die Regel für Signaturen (Zahl-Zahl)
  dokumentieren oder lockern; CSV auch mit Komma (U44, W B24, W B25,
  W B28, W B30).
- **Texte auf den Stand des Codes:** Die Erklärung zur Barrierefreiheit
  nennt noch behobene Mängel, die Handbücher alte Knöpfe und
  „Gespeicherte Stücke“, die Sie-Fassung hat zwei Stellen mit „du“;
  Szenario, Modultexte, `info.xml`, README und Bestätigungsdialog nennen
  die neuen Nutzungsarten. Der Abgleich wird ein Schritt in
  `docs/release.md` (D30, U46, U47, R B31, T31).
- **Bilder mit den Szenen der Positionierung:** Übergabe an das
  Chorsystem, Einrichtung nach Szenarien, Import mit Vorlage, Programme
  unter „Mit mir geteilt“, auch auf Deutsch; zuerst das Werkzeug
  reparieren (W B27, D31).
- **Versionshinweis im Store** zu dem, was sich seit 0.16 geändert hat
  (W).

*Ergänzt am 4. Dezember 2026; geplant, außer wo „umgesetzt“ steht.*

- **Erstkontakt:** Ohne Werkverzeichnis öffnet „Neuzugang“ wieder und die
  Leerseite bietet „Erstes Stück erfassen“ (G2) – *umgesetzt in PR #26.*
  Konzerte und Notenlisten öffnen auch ohne Werkverzeichnis, die Leerseite
  nennt Excel und OpenDocument (D2) – *umgesetzt am 29. Dezember 2026*.
- **Begriffe mit einer Bedeutung:** „Musikfolge“ statt „Liederfolge“,
  „Werkgruppe“ statt „Werk-Nr.“, „Lizenzierter Ausdruck“ (F6, F10) –
  *umgesetzt in PR #26.* „Konzertmappe“ nur digital, die Papiermappen als
  „Chormappen“ (G3) – *umgesetzt am 29. Dezember 2026* (D1). Offen:
  „Archivverwaltung“ nur für die Personen (G3).
- **Ansicht je Rolle:** eine Grundeinstellung der Navigation je Rolle,
  damit der Vorstand nicht die Werkzeuge der Bestandspflege sieht (G1,
  Teil 1).
- **Importvorlage zweiteilen:** eine einfache Vorlage mit den Spalten der
  Praxis und deutschen Namen als Aliasse, deutsche Werte für alle
  Auswahlfelder, die weiteren Spalten im Administrationshandbuch erklärt
  (F8).
- **Leihmaterial:** Status „zurückgegeben“, der in Auswertungen nicht als
  Abgang zählt (F1). Den Weg mit eigener Archivmappe und Grund im
  Protokoll beschreibt das Benutzerhandbuch seit PR #26.
- **Tour fertig:** Pflicht-Alternativtexte, Links auf gerenderte Seiten,
  Handy-Bilder für „Ich singe im Chor“, eine öffentliche Adresse der Tour
  (G10, G11, X).
- **Pädagogik:** Pause zwischen den Durchgängen der Schleife und
  Nachsingen in der Pause, Tempo je Durchgang steigern (PD5); Anfangstöne
  mit Namen wie c' sichtbar und mit Tonart (PD6); sichtbarer Einzähler
  (PD15); Vorlagen im Chorprofil für Kinder-, Jugend-, Frauen-, Männer-
  und Seniorenchor (PD14).
- **Weiter bei Takt …:** der letzte Stand je Stück, nur im eigenen
  Browser, ein überschriebener Wert ohne Verlauf (P10; an der Grenze zu
  „keine Übe-Statistik“, deshalb ausdrücklich ohne Zahl und Verlauf).
- **Vorschläge des Kritikers (K):** Am 4. Dezember 2026 entschieden: kein
  Funktionsstopp, es geht nach dieser Roadmap weiter. Als Vorschläge
  bleiben: ein Pilotbetrieb mit zwei bis drei Chören (einer ohne MusicXML),
  eine Sammelbestätigung der Rechte für den Normalfall „gekauft, auf
  Papier“ und die Voreinstellung „Einfach“ mit Rechten (K1, K2, K4, K5).
  Die Seite „Deine erste Woche“ – *umgesetzt am 29. Dezember 2026* (K8).
  Benachrichtigungen haben schon seit dem 30. Oktober 2026 einen eigenen,
  eingeklappten Abschnitt der Einstellungen.

*Ergänzt am 29. Dezember 2026 (Runden 1 bis 3); geplant.*

- **„Weiteres Exemplar“** (E3) – *umgesetzt am 29. Dezember 2026 (Runde 2,
  geschärft in Runde 3)*. Ein Programmpunkt tauscht sein Exemplar
  innerhalb derselben Fassung, die Leihwarnung nennt ein vorhandenes
  (E9, Runde 3).
- **Leihmaterial im Neuzugang:** „Geliehen von“ und „Zurück bis“; dann ist
  „Herkunft“ nicht Pflicht (E5).
- **Begriffe in allen Sprachen:** englisch „Work group“ und „Music report“,
  die anderen Sprachen sinngemäß (E6); Hinweise in `Fields::HINTS` für die
  Felder des Exemplars und für „Werkgruppe“ (E8).
- **Warnungen der Konzertseite in zwei Stufen:** Rechte als Warnung,
  Ordnung als Hinweis ohne Dreieck (P8, Entscheidung offen); beim
  Exemplar „zurück vor dem Termin“ und „fehlt“ als Warnung, „verliehen“
  als Hinweis (P15, Runde 2).
- **Texte:** Das Programmheft nennt bei Rechtekonflikt und geänderten Noten
  den richtigen Grund (T7); das Protokoll sagt, wofür es da ist (P12); der
  Servertext zu Links sagt nicht „widerrufen“ (P7); Benachrichtigungen
  „Neue Rückfrage“ oder „Neue Aufgabe“ je Art (D3).
- **Doku-Test für Knopfnamen** in den Abschnitten zum Üben, gegen
  `l10n/de.json` (PD8; PD12 vom 4. Dezember).
- **Melodie auf neutraler Silbe:** Klang „Orgel / Gesungen mit Text /
  Gesungen auf ‚u‘“ (PD7 vom 4. Dezember, PD9).
- **Nachträge Gestaltung vom 4. Dezember (D1):** im Katalog eine kurze
  Plakette „gemeinfrei?“, die Zahl nur einmal und der Standardfilter
  sichtbar (G12); Mitwirkende ohne doppeltes „Bearbeitung:“ (G15);
  Einrichtungsstufen als nummerierte Leiter (G16); Startseite „Was
  ansteht“ statt „Fällig“, Druckhinweis am Knopf (G18).
- **Vereinfachungen vom 4. Dezember (K3):** nur vier Rollen sichtbar,
  „Betrieb“ und „Vorschläge“ eingeklappt (K6); Vorschläge aus Reviews
  zuerst in eine Liste „Ideen, nicht geplant“ (K7); Ausnahmen von den
  Leitlinien in einer Liste mit Datum (K8); Roadmap kürzen, Erledigtes
  nach `docs/history.md` (K9, K4); Vorschläge für Dateien ohne Signatur
  nach dem Abgleich (K10); die fünf maschinellen Sprachen einfrieren
  (K11, Entscheidung K13); `tools/outreach` auslagern oder löschen (K12,
  K15). Vorschlag des Kritikers: auf jede neue Funktion eine Vereinfachung
  in derselben Version (K3).
- **Konzert (Runde 2):** Konzert-Detail ordnen, Zustandsschritt primär, „Ausgeben“
  an einem Ort (D4); „keine geltende Fassung“ auch im Katalogfilter nur
  bei mehreren Fassungen (P8); Fristen mit Stand („3 offen“), ohne Offenes
  keine Benachrichtigung, wer packt, steht am Programm (P9, mit F6); die
  Mappenliste druckt „Hefte“ und „Zurück bis“ (E12).
- **Archiv (Runde 2):** Importbericht als CSV (E6); Etiketten mit Anzahl, ein
  kleines Format für Hefte, Zeile „Eigentum“ (E11); bei doppelten Titeln im
  Übergabeordner die Besetzung anhängen (E13).
- **Chorleitung (Runde 2):** Notizen je Stück an den Chor, Rezept „Probe
  vorbereiten“ (PD9); Baustein „Information für Eltern“ in den
  Datenschutz-Vorlagen (PD10).
- **Texte (Runde 2):** 403 je Ursache erklären (D7); eine Längenbremse,
  die nur sinkt: `LONG_TEXTS` auf 75 mit Pluralen (76 – *umgesetzt in
  Runde 3*), Zeilengrenzen für Schnellstart und Anleitung für
  Chormitglieder (K4). Doku-Reste: Benachrichtigungen im
  Administrationshandbuch (T13, P9), „keine Rolle im Notenarchiv“ (P11),
  Anker (D17), zwei ungenutzte Bilder; Jahresbericht im `user-guide.md`
  (E9) – *umgesetzt in Runde 3*.
- **Runde 3:** Aufgaben-Status am Handy als Auswahl (D10); bei 412 auf
  der Mitgliederseite „Deine Einstellungen und gemerkten Stellen
  bleiben.“ (P5); „min“ im Werkverzeichnis zum Mitnehmen, „Neuzugang“ im
  Glossar (D13).

### 1.0 Stabil

*Geplant.*

- Abnahme auf der niedrigsten unterstützten Nextcloud-Version
- Übersetzungen, muttersprachlich geprüft
- Dokumentation für Archivverwaltung und Admins
- Mindestens zwei Maintainer, dazu `docs/architecture.md`, CODEOWNERS und
  ein Runbook für Releases (A, T)
- Testmatrix Nextcloud 33–35 × PHP 8.2–8.4 × MySQL/MariaDB, ein Upgrade-Job
  von der letzten veröffentlichten Version, Auswertung des Nextcloud-Logs
  und Hintergrundjobs über cron in den Integrationstests (T)
- Browser-Tests mit Playwright und axe-core, auch für Service Worker und
  Offline; eine Matrix Route × Rolle (T5, T, U)
- Lasttest mit 10.000 Exemplaren und dokumentierter Obergrenze; lange Läufe
  als `QueuedJob`, Sperre über eine eigene Tabelle statt der Dateisperre
  (A)
- API v1 stabil: Prüfung, dass `openapi.json` kompatibel bleibt (A)
- Entscheidung zu SQLite (A, T, W); PostgreSQL ist seit dem 3. November
  2026 unterstützt und in der CI getestet
- Nutzertest mit Sängern und Chorleitung und ein Durchgang mit
  Screenreader (U, R3, R4 im UX-Bericht)
- Tests für Service Worker, Bühnenansicht, Verlassen-Schutz und die neuen
  Komponenten (T21); der erste Test, der Vue-Komponenten einbindet, kam
  mit PR #16
- `tools/outreach` im Audit der CI oder aus Dependabot nehmen,
  `persist-credentials: false` in allen Checkouts (S N15, T22) –
  *mit PR #16 umgesetzt; `tools/outreach` meldet noch drei hohe Befunde in
  Entwicklungsabhängigkeiten (S N21)*
- *Ergänzt am 3. November 2026, zweite Runde:* ODS und XLSX mit
  `XMLReader` lesen oder die Zahl der Elemente vor `loadXML` begrenzen,
  weil `memory_limit` beim DOM nicht greift (S N18); Abfragen je Link
  bündeln (heute etwa 14), die Rollenprüfung an einer Stelle, toter Code
  in `RightsPolicy`, im Lasttest messen (A25; die Personen und Lizenzen
  in `attribution()` sind seit dem 16. November 2026 gebündelt und im
  Lasttest gezählt, auf `main`); Auskunft und Löschung ohne
  `occ` (R B34); eine Anleitung in der App
  und der Nutzertest mit Chorleitung und Sängern (U)

- *Ergänzt am 4. Dezember 2026:* Integrationstests für die Wege seit 0.18:
  Zahlen aus den Noten, Programmheft, Anstimmzettel, Großdruck,
  Werkverzeichnis zum Mitnehmen (X3); das Paket zum Mitnehmen als
  Hintergrundaufgabe und die Speicherquote des Browsers vor dem Speichern
  prüfen (X9); Datenmodell vor der stabilen API entscheiden: Sammelbände
  und Chorbücher (ein Exemplar mit mehreren Fassungen, F2), Rahmenverträge
  mit Geltungsbereich (F3), Zugang, Herkunft und Eigentum am Exemplar
  (F4), Materialart (F5), ausgehende Leihe mit Empfänger und Frist (F1),
  frühere Signatur und Werkverzeichnis des Komponisten (F8, F10);
  Konzert mit Veranstalter und Art des Auftritts, „Musikfolge versandt“
  als Fälligkeit (F6); Inventur mit den Noten in den Chormappen (F7);
  Stellen der Chorleitung mit Hinweis in geteilten Stücken, ohne
  Rückmeldung an sie (PD9); Navigation mit einklappbaren Gruppen,
  Dauern in Worten, Konzertseite mit einem primären Knopf, Ausdruck mit
  Uhrzeit und Datum (G1, G7, G8, G9); der Nutzertest mit Ungeübten,
  Älteren und einem Jugendchor und mit Fragen nach erlebtem Druck und
  Vertrauen (P, PD); zweite Person im Projekt als Bedingung für 1.0 (K3).
- *Ergänzt am 29. Dezember 2026 (Runden 1 bis 3):* Nachträge vom 4.
  Dezember (E9): ein Feld Anlass/Schlagworte am Werk mit Filter und
  Importspalte (F9) und „Zurück bis“ bei der Ausgabe im Mappenbuch mit
  Fällig-Karte (F13), beide vor der stabilen API; eine druckbare
  Differenzliste der Inventur (F7); Fristen je Art des Auftritts und
  „Leihmaterial zurückgeben“ nach dem Konzert (F6); bei geliehenem
  Material Anzahl erhalten, Rückgabetag und Zustand (F1); Verlag und
  Bestellnummer als eigene Felder, „Druckstation“ im Glossar (F11). Dazu:
  ein Stück in mehrere Chormappen legen, auch aus dem Programm (E10, vor
  F7); eine ungefähre Zahl der Sänger im Chorprofil und ein Hinweis im
  Programm, ob die Noten reichen (E11); Studierbuchstaben als Sprungziel
  (PD8 vom 4. Dezember, PD9); die Katalogfilter aus der Navigation in die
  Liste (D11, zu G1); `docs/api.md` mit erzeugter Routentabelle und
  Prüfung in der CI, bis dahin `POST /api/persons/derive` nachtragen, die
  Eigenschaft `planned` in `Modules.php` streichen (K14, K15). Runde 2:
  Jahresbericht mit Abgängen und Bestand aus dem Jahresstand (E9); die
  Inventur fragt nach „vermisst“ und „wieder aktiv“, mit F7 (E10);
  Protokoll: Zweck und Lesekreis (P12 aus Runde 1, P14) und alte Details
  und Zählerstände (T2, K10), beide nach Entscheidung; im Nutzertest
  beobachten, ob der Einzähler vor einem Tipp auf eine Note stört (PD7).
  Runde 3: den Tag der Übe-Einträge in der Zeitzone der Instanz kürzen
  statt in UTC (T3); im Nutzertest fragen „Was glaubst du, sieht die
  Chorleitung von deinem Üben?“ (P11).

### Nach 1.0

*Vorschläge aus dem Review 29. Oktober 2026, nicht vor 1.0 nötig.*

- Übergabeordner je Konzertprogramm mit nummerierten PDFs für
  Notenpult-Apps (W)
- Freie Zuordnung der Spalten beim Import (W)
- Vorbereitung auf Nextcloud 36, Rector, Coverage und JUnit-Ausgabe (A, T)
- Kompakte Listen, Feinschliff am Designsystem, Druck-CSS für die
  Notenansicht (D11, D13–D17)
- Offene Lizenzen (CC, CPDL) und Hinweis auf das anwendbare Recht
  (R B16, B17)
- Feinschliff aus dem Review vom 3. November 2026: die Sperrseite weist
  auf den neuen Tab hin (Rest von D26; App-Icon, Icon der Konzertmappe,
  ein „Nächstes“ und `aria-haspopup` sind mit PR #16 erledigt, die
  Szenario-Namen sind seit dem 16. November 2026 Überschriften); ein Satz
  in der Doku zu Partituren, die MuseScore aus Scans erkennt, und warum
  die Prüfung der Übertragung dann zählt (W B19)
- Ein gemeinsames CSS für die Notenansicht des Archivs und der geteilten
  Seiten (D-14 aus dem Review vom 16. November 2026)

- Aus dem Review vom 4. Dezember 2026: relative Solmisation als Modul
  (PD16), geteilte Stimmgruppen im Chorprofil (PD14), Sammelbände
  vollständig umsetzen (F2), Verlust und Ersatz verbinden (F12), die
  Linie der Tonhöhe erst nach dem Durchgang zeigen (P1), Archiv-Werkzeuge
  als eigene Ansicht (G19). Menschliche Übe-Aufnahmen teilen nur nach
  einer Rechtsprüfung, weil eine Aufnahme eigene Rechte hat (PD17,
  Leitlinie 2).

## Bewusst nicht vorgesehen

- **Funktionen eines Chorsystems:** Termine, Anwesenheit, Nachrichten an
  Sänger. Geübt wird nur in der Notenansicht (0.13, 0.14); Lernpfade,
  Punkte, Übe-Serien, Ranglisten und Übe-Statistiken über einzelne Sänger
  gibt es nicht.
- **Eine eigene (native) App fürs Üben ohne Netz.** Ohne Netz üben im
  Browser kam mit Meilenstein 0.15.
- **Notizen und Zeichnungen im Notenbild.** Hinweise der Chorleitung gibt es
  als Text je Stelle (Übergabe, 0.12).
- **Ausgabe und Rücknahme am Probenabend** als eigener Ablauf (Anwesenheit,
  Erfassen an der Tür). Das Mappenbuch hält nur fest, wer welche Mappe hat.
- **Notensatz** über kleine Korrekturen hinaus
- **Hochladen zu externen Notenbibliotheken**
- **Automatische Urheberrechts- oder Lizenzvermerke**
- **Auswertung einzelner Menschen:** keine Rückmeldung an die Chorleitung,
  ob jemand eine Stelle geübt hat, auch nicht freiwillig; keine
  Aufrufzahlen an Links für Chormitglieder (seit PR #26 nicht mehr
  angezeigt, seit dem 29. Dezember 2026 auch nicht mehr gezählt, T3);
  keine Auswertung der Arbeit einzelner Ehrenamtlicher aus dem
  Protokoll (Review vom 4. Dezember 2026, P5, P8, P11, PD).
- **Ein Einsing-Programm oder ein Lernmodus, der Schritte vorgibt und
  freischaltet.** Einsingen braucht ein Gegenüber; die Reihenfolge beim
  Lernen steht in der Anleitung für Chormitglieder.
- **Erinnerungen an Sänger, Übe-Kalender, „Tage in Folge“ oder ein
  Gesamtwert für die Intonation.**
