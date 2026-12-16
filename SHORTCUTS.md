# Goodnotes → Clock it (iPad/iPhone, Kurzbefehle)

Eine Web-App kann auf iOS nicht selbst erkennen, welche andere App läuft. Das geht nur über die Kurzbefehle-App (Apple).
Clock it versteht dafür zwei Links (ersetze DEINE-URL durch deine GitHub-Pages-Adresse):

- Start:  https://DEINE-URL/index.html?action=start
- Pause:  https://DEINE-URL/index.html?action=pause

## Einrichtung (einmalig, ca. 2 Minuten)
1. Kurzbefehle → **Automation** → **+** → **Persönliche Automation** → **App**.
2. App: **GoodNotes**, Haken bei **Ist geöffnet**, **Sofort ausführen** (nicht „Vor Ausführung fragen“, damit nichts nachfragt) → Weiter.
3. Aktion **Mitteilung anzeigen**: „Goodnotes gestartet – Timer starten?“ und danach **URL öffnen** mit dem Start-Link.
   (Ohne Mitteilung: nur „URL öffnen“ – Clock it fragt dann selbst „Timer jetzt starten?“.)
4. Zweite Automation: App **GoodNotes** → **Ist geschlossen** (und optional zusätzlich „Ist geöffnet“ bei anderen Apps) → **URL öffnen** mit dem Pause-Link.
5. Optional: Dritte Automation „Wenn ich **Schlafen/Fokus** aktiviere …“ oder **Aufladen** → Pause-Link, um beim Beenden des Lernens zu erinnern.

Hinweise
- iPad zuklappen (Smart Folio) ist kein Auslöser in Kurzbefehle. Nimm stattdessen „GoodNotes ist geschlossen“ oder „Bildschirm gesperrt“-ähnliche Auslöser wie Fokus/Laden.
- Clock it muss als Home-Bildschirm-App installiert sein, damit der Link die App öffnet.
- Die automatische Zeitbuchung geschieht nie ohne deine Bestätigung im Dialog.
