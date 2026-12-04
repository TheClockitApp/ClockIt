# Einrichtung (ca. 10 Min.)
1. console.firebase.google.com > Projekt erstellen (Analytics aus).
2. **Firestore Database** > Datenbank erstellen > Standort **eur3 oder europe-west3 (Frankfurt)** > Produktionsmodus. Der Standort ist später nicht änderbar.
3. **Authentication** > Anmeldemethode > E-Mail/Passwort aktivieren. Unter Einstellungen > Autorisierte Domains deine Hosting-Domain eintragen.
4. Firestore > Regeln: Inhalt von `firestore.rules` einfügen > Veröffentlichen.
5. Projekteinstellungen > Deine Apps > Web (</>) > Konfig kopieren > in `firebase-config.js` eintragen.
6. Google-Konto mit 2-Faktor-Anmeldung schützen. Budgetwarnung einrichten. Später: App Check aktivieren.
7. Nie Passwörter oder "Dienstkonto"-Schlüssel weitergeben. Nur die Werte aus Schritt 5 sind nötig.

## Hochschul-Datenbank (Firestore-Sammlung `universities`)

Die App kennt die Hochschulen aus `app-data.js` (Fallback, funktioniert offline). Zusätzlich lädt sie die Sammlung `universities` aus Firestore und führt beide zusammen (gleiche `id` = Datenbank überschreibt lokal).

1. Firestore-Regeln neu veröffentlichen (`firestore-rules.txt` enthält jetzt den Block `match /universities/{id}`: alle dürfen lesen, niemand schreibt aus der App).
2. Firebase-Konsole → Firestore → „Sammlung starten“ → ID `universities`. Dokument-ID = Kürzel (z. B. `fu-berlin`).
3. Felder: `name`, `short`, `country` (DE/CH/NL …), `region` (Bundesland), `city`, `lat`, `lon` (Zahlen), `qs` (Zahl), `qsTie` (boolean, optional), `color` (z. B. `#99cc00`), `logo` (z. B. `logos/fu-berlin.svg`, Datei in den Ordner `logos` hochladen), `programs` (Array, optional – leer = alle).
4. Neue Länder erscheinen im Filter automatisch. Klickbar auf der Karte sind aber nur Länder, deren Umriss in `europe-map.js` einen Code hat (aktuell DE, CH, NL). Für ein weiteres Land dort bei der passenden Form `c:''` auf den Ländercode setzen.
