# Einrichtung (ca. 10 Min.)
1. console.firebase.google.com > Projekt erstellen (Analytics aus).
2. **Firestore Database** > Datenbank erstellen > Standort **eur3 oder europe-west3 (Frankfurt)** > Produktionsmodus. Der Standort ist später nicht änderbar.
3. **Authentication** > Anmeldemethode > E-Mail/Passwort aktivieren. Unter Einstellungen > Autorisierte Domains deine Hosting-Domain eintragen.
4. Firestore > Regeln: Inhalt von `firestore-rules.txt` einfügen > Veröffentlichen. **Nach jedem Update neu veröffentlichen**, sonst funktionieren Freunde und die Hochschul-Datenbank nicht.
5. Projekteinstellungen > Deine Apps > Web (</>) > Konfig kopieren > in `firebase-config.js` eintragen.
6. Google-Konto mit 2-Faktor-Anmeldung schützen. Budgetwarnung einrichten. Später: App Check aktivieren.
7. Nie Passwörter oder "Dienstkonto"-Schlüssel weitergeben. Nur die Werte aus Schritt 5 sind nötig.

## Hochschul-Datenbank (Firestore-Sammlung `universities`)

Die App kennt die Hochschulen aus `app-data.js` (Fallback, funktioniert offline). Zusätzlich lädt sie die Sammlung `universities` aus Firestore und führt beide zusammen (gleiche `id` = Datenbank überschreibt lokal).

1. Firestore-Regeln neu veröffentlichen (`firestore-rules.txt` enthält jetzt den Block `match /universities/{id}`: alle dürfen lesen, niemand schreibt aus der App).
2. Firebase-Konsole → Firestore → „Sammlung starten“ → ID `universities`. Dokument-ID = Kürzel (z. B. `fu-berlin`).
3. Felder: `name`, `short`, `country` (DE/CH/NL …), `region` (Bundesland), `city`, `lat`, `lon` (Zahlen), `qs` (Zahl), `qsTie` (boolean, optional), `color` (z. B. `#99cc00`), `logo` (z. B. `logos/fu-berlin.svg`, Datei in den Ordner `logos` hochladen), `programs` (Array, optional – leer = alle).
4. Neue Länder erscheinen im Filter automatisch. Klickbar auf der Karte ist jedes Land, das mindestens eine Hochschule hat und dessen Umriss in `map-data.js` vorkommt (Europa, USA, Kanada, Mexiko, Mittelamerika, Karibik, Grönland sind enthalten). Ein neues Land braucht außerdem einen Eintrag in `COUNTRIES` in `app-data.js` (Name, Flagge).

## Social / Freunde

- Der Tab „Social“ sucht andere Nutzer nach Benutzernamen (Präfix-Suche in `publicProfiles`) und schickt Freundschaftsanfragen. Offene Anfragen erscheinen beim Empfänger im Tab „Social → Freunde“ unter „Freundschaftsanfragen“ (mit Zähler am Tab).
- Gespeichert wird in der Sammlung `friendRequests` (Dokument-ID `von_an`). Die Regeln dafür stehen in `firestore-rules.txt`: nur du selbst kannst in deinem Namen anfragen, nur der Empfänger kann annehmen, beide können löschen.
- „Zuletzt gesucht“ wird im Account gespeichert (`recentSearches`, max. 10) und über die Cloud synchronisiert.
- Das Leaderboard hat einen Filter „Personen: Alle / Freunde“.
- Funktioniert nur mit Cloud-Account (online eingeloggt). Ergänze die Datenschutzerklärung um die Freundesfunktion (Benutzername ist für andere suchbar).
- Spam-Schutz: Die App begrenzt offene Anfragen auf 50 pro Person (nur clientseitig). Für echten Schutz später App Check aktivieren.

## Karte

- Die Karte (`uni-map.js`) zeichnet Europa und Nordamerika mit Küsten und Grenzen, Deutschland mit Bundesländern und einen Globus (weit herauszoomen oder 🌍). Mausrad, Pinch und Ziehen funktionieren. Unis sind Punkte und wachsen beim Heranzoomen zu Logo-Plaketten (so groß, wie der Platz zum Nachbarn erlaubt; Unis ohne eigenes Logo bleiben Punkte).
- Die Ländergrenzen stehen in `map-data.js`. Diese Datei wird **erzeugt**: Quellen sind die Python-Dateien in `tools/mapsrc/`, gebaut wird mit `python3 tools/build-map.py` (braucht Python 3, numpy, scipy und Pillow). Beschreibung und Vorschau-Befehl: `tools/README-map.md`.
- Alle Umrisse sind **von Hand gezeichnete Näherungen** und keine amtlichen Grenzen. Für exakte Grenzen die Quellen durch Natural-Earth-Daten ersetzen. Beim starken Heranzoomen erscheinen Regionen für Deutschland (Bundesländer), die Schweiz (Kantone) und die Niederlande (Provinzen, `states-data.js`). Weitere Länder: Ankerpunkte in `tools/states/XX.txt` anlegen und `python3 tools/build-states.py` ausführen (siehe `tools/README-map.md`). Nicht enthalten: US-Bundesstaaten, kanadische Provinzen, Länder außerhalb Europas/Nordamerikas (dort gibt es nur grobe Kontinentflächen in `geo-data.js`). Hochschulen derselben Stadt liegen mit etwa 700 m Abstand nebeneinander, damit sie sich nicht überdecken.
- Neue Bundesländer von Deutschland: Eintrag in `geo-data.js` unter `states` (Name muss exakt dem Feld `region` der Hochschulen entsprechen). Kantone/Provinzen: `tools/states/*.txt` + `python3 tools/build-states.py`.
- Nach Änderungen an Kartendateien die Cache-Version in `sw.js` (`CACHE`) erhöhen.

## Hochschul-Logos importieren

Das Skript `tools/import-logos.py` erzeugt aus logo.dev und/oder Wikipedia einen Ordner `logos/universities/` (ein Unterordner pro Hochschule mit `logo.png` und `uni.json` samt Farbe plus `index.json`). Hochladen genügt, die App lädt die Liste automatisch. Anleitung, Duplikatbericht und Farbkorrekturen: `tools/README-logos.md`.

### Alle Hochschulen auf einmal (≈ 500) aus den gespeicherten Seiten
`tools/import-saved-pages.py` hat die Ordner in `logos/universities/` erzeugt (Logo, Beschreibung, Hintergrundfarbe, QS-Rang). Eine Übersicht aller Hochschulen steht in `logos/universities/uebersicht.csv` (in Excel öffnen), der Duplikatbericht in `logos/universities/duplicates-report.md`. QS-Ränge über 500 sind nur für deutsche Hochschulen bekannt; fehlende Werte kannst du in `tools/data/qs-manual.csv` eintragen und das Skript neu laufen lassen (Details: `tools/README-logos.md`).

### Hochschulen aus deinem Bilder-Ordner (`images`, ≈ 1000 Bilder)
`tools/import-uni-images.py` legt für jedes Bild einen Ordner in `logos/universities/` an (Logo 256 × 256, `beschreibung.txt` mit Ort, QS-Rang 2027, Hintergrundfarbe, `uni.json`) und trägt die Hochschule in `index.json` ein; sie erscheint dann auf der Karte. Mehrfach vorhandene Hochschulen: nur das schönere Logo bleibt (`logos/universities/duplicates-report.md`). Neue Bilder: Zeile in `tools/data/unis-new.tsv` (Stadt in `tools/data/cities.tsv`) ergänzen und das Skript erneut ausführen. Details: `tools/README-logos.md`.
