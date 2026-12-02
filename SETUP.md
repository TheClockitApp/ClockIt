# Einrichtung (ca. 10 Min.)
1. console.firebase.google.com > Projekt erstellen (Analytics aus).
2. **Firestore Database** > Datenbank erstellen > Standort **eur3 oder europe-west3 (Frankfurt)** > Produktionsmodus. Der Standort ist später nicht änderbar.
3. **Authentication** > Anmeldemethode > E-Mail/Passwort aktivieren. Unter Einstellungen > Autorisierte Domains deine Hosting-Domain eintragen.
4. Firestore > Regeln: Inhalt von `firestore.rules` einfügen > Veröffentlichen.
5. Projekteinstellungen > Deine Apps > Web (</>) > Konfig kopieren > in `firebase-config.js` eintragen.
6. Google-Konto mit 2-Faktor-Anmeldung schützen. Budgetwarnung einrichten. Später: App Check aktivieren.
7. Nie Passwörter oder "Dienstkonto"-Schlüssel weitergeben. Nur die Werte aus Schritt 5 sind nötig.
