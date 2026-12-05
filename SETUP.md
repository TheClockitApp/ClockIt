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
4. Neue Länder erscheinen im Filter automatisch. Klickbar auf der Karte sind aber nur Länder, deren Umriss in `europe-map.js` einen Code hat (aktuell DE, CH, NL). Für ein weiteres Land dort bei der passenden Form `c:''` auf den Ländercode setzen.

## Social / Freunde

- Der Tab „Social“ sucht andere Nutzer nach Benutzernamen (Präfix-Suche in `publicProfiles`) und schickt Freundschaftsanfragen. Offene Anfragen erscheinen beim Empfänger im Tab „Social → Freunde“ unter „Freundschaftsanfragen“ (mit Zähler am Tab).
- Gespeichert wird in der Sammlung `friendRequests` (Dokument-ID `von_an`). Die Regeln dafür stehen in `firestore-rules.txt`: nur du selbst kannst in deinem Namen anfragen, nur der Empfänger kann annehmen, beide können löschen.
- „Zuletzt gesucht“ wird im Account gespeichert (`recentSearches`, max. 10) und über die Cloud synchronisiert.
- Das Leaderboard hat einen Filter „Personen: Alle / Freunde“.
- Funktioniert nur mit Cloud-Account (online eingeloggt). Ergänze die Datenschutzerklärung um die Freundesfunktion (Benutzername ist für andere suchbar).
- Spam-Schutz: Die App begrenzt offene Anfragen auf 50 pro Person (nur clientseitig). Für echten Schutz später App Check aktivieren.

## Karte

- Die Karte (`uni-map.js`) zeichnet Europa, Deutschland mit Bundesländern und einen Globus (weit herauszoomen oder 🌍). Mausrad, Pinch und Ziehen funktionieren.
- Die Umrisse in `europe-map.js` und `geo-data.js` sind **von Hand vereinfacht gezeichnet** und keine amtlichen Grenzen. Für exakte Grenzen die Dateien durch Natural-Earth-Daten (GeoJSON, in Längen-/Breitengrad-Ringe umgewandelt) ersetzen.
- Neues klickbares Land: in `europe-map.js` bei der passenden Form `c:''` auf den Ländercode setzen. Neue Bundesländer: Eintrag in `geo-data.js` unter `states` (Name muss exakt dem Feld `region` der Hochschulen entsprechen).

## Hochschul-Logos importieren

Das Skript `tools/import-logos.py` erzeugt aus logo.dev und/oder Wikipedia einen Ordner `logos/universities/` (ein Unterordner pro Hochschule mit `logo.png` und `uni.json` samt Farbe plus `index.json`). Hochladen genügt, die App lädt die Liste automatisch. Anleitung, Duplikatbericht und Farbkorrekturen: `tools/README-logos.md`.
