# Garten · Übergabe für Codex

Lies zuerst [KONZEPT.md](KONZEPT.md). Antworte Martin knapp und technisch präzise auf Deutsch. Bei einem Planungsauftrag bleibe bei der Planung. Prüfe vor Änderungen den aktuellen Code, `git status -sb`, `git remote -v` und `git log -1 --oneline`. Lokale Änderungen und unversionierte Dateien erhalten.

## Einstieg im nächsten Chat

- **Stand 22.12.2026** · Version 2.10.1, Schema 15. Den ausgelieferten Test-Build über [version.json](https://marqqin.github.io/Garten/test/version.json) prüfen. Die Abnahme auf Martins iPad steht aus.
- **Versionswechsel prüfen.** Lies [DEPLOYMENT.md](DEPLOYMENT.md#deployment-stabilisieren). Vergleiche GitHub Actions, Pages und die tatsächlich laufende PWA. Auf 2.10.0 und älter liegen die Versionsinformationen im Zahnrad, ab 2.10.1 unter Uhr → ⋯ → **Wartung** → **Debug-Informationen**. Prüfe den Wechsel mit isolierten Daten, inklusive Netzabbruch, Wiederanlauf und Offline-Start.
- **Offener Fehler.** **Aktualisieren** kann nach einer Geste gesperrt bleiben. Befund, Ursache und nächste Schritte stehen in [DEPLOYMENT.md](DEPLOYMENT.md#offener-fehler-aktualisieren-bleibt-nach-einer-geste-gesperrt).
- **Bedienung und Spieltempo testen.** Nutze den [iPad-Testablauf](KONZEPT.md#beurteilung-am-ipad). Neue Aussaat keimt dreimal so schnell. Sechs Arten zeigen frühere Triebe, und Basilikum blüht bei täglicher Pflege etwa an Tag 6–7. [Tiere.md](Tiere.md) dokumentiert die Entscheidungen zur Rötelmaus.
- **Betrieb und Wiederherstellung** stehen in [DEPLOYMENT.md](DEPLOYMENT.md). Testversion auf Martins iPad, Hauptentwicklung unter Windows 11 mit Chrome auf Sirius in `D:\PROGR\HTML\Garten`. Das zweite iPad gehört zum späteren Geschenk und steht Martin nicht zur Verfügung.
- Alle vier Markdown-Dateien werden in Git geführt. Keine Screenshots, Zugangsdaten oder fremden Änderungen mit einem App-Push veröffentlichen.

## GitHub-Zugriff aus der Codex-Sandbox auf Sirius

In der Sandbox scheiterte die externe Namensauflösung für `github.com`, `api.github.com` und `marqqin.github.io` mit `Could not resolve host` oder `ENOTFOUND`. `localhost` funktionierte. Ausserhalb der Sandbox waren dieselben Ziele auf Sirius erreichbar.

1. Bei diesen Fehlern den benötigten Netzwerkbefehl über `exec_command` mit `sandbox_permissions: "require_escalated"` und einer kurzen deutschen `justification` erneut ausführen. Das sind Werkzeugparameter. Als lesender Gegencheck eignet sich `git ls-remote origin refs/heads/main`.
2. Funktioniert der Gegencheck, den beauftragten Git- oder Pages-Zugriff mit derselben Berechtigung fortsetzen. DNS, Proxy und Zugangsdaten auf Sirius unverändert lassen. Einen Push nur auf Martins Auftrag ausführen.
3. Der separate GitHub-Zugang kann unabhängig von der Shell funktionieren. Ein dort erstellter Commit aktualisiert die lokalen Git-Referenzen nicht. Auch `git status -sb` vergleicht nur mit dem zuletzt abgerufenen Stand. Für den Abgleich `git fetch origin main`, dann `git log --oneline HEAD..origin/main` und `git diff --stat origin/main --` verwenden. Lokale Änderungen vor einer Übernahme prüfen und erhalten.

## Lokaler Ablauf

```powershell
node dev.mjs
```

[Entwicklung öffnen](http://localhost:5173/). Node 24, Git, Chrome. Keine npm-Installation nötig. In einem zweiten Terminal aus dem Projektordner testen.

```powershell
node --test tests/*.test.mjs
```

Die Browserfälle verwenden isolierte Profile und simulierte GitHub-Antworten. Niemals echte Gartendaten als Testfixtures bearbeiten. Im Abschlussbericht automatisierte Tests, WebKit-Simulation und tatsächlich am iPad geprüfte Funktionen unterscheiden.

- JavaScript ohne Framework, klassische Skripte in Ladereihenfolge, SVG für die Szene, Canvas für die Papierstruktur. Neue App-Dateien in `app-files.json` aufnehmen und in `index.html` einbinden. Ein neuer globaler Name kann mit anderen Skripten kollidieren.
- `garten.js` koordiniert Eingaben, Kamera, Darstellung und Zeit. `beet.js` verwaltet das Beet und prüft den Spielstand. Pflanzenlogik, Darstellung, Speicherung und flüchtige Animation getrennt halten. Pointer-Abbruch, zweiten Finger und Sichtbarkeitswechsel berücksichtigen. Ton nur nach Interaktion und mit aktivierter Tonoption.
- Bei einer App-Änderung Version in `index.html` pflegen. Auf Martins Push-Auftrag gezielt die zugehörigen Dateien auf `main` pushen, Actions und `/Garten/test/version.json` prüfen. Kein Geschenk-Tag ohne Freigabe. Tycho-Projekte und Datenrepo bleiben bei App-Arbeiten unverändert.

## Spielstände schützen

1. [MarQQin/Garten](https://github.com/MarQQin/Garten) enthält den Code. [MarQQin/Garten-data](https://github.com/MarQQin/Garten-data) ist bewusst öffentlich. Nur Spielstände ohne vertrauliche Inhalte hochladen. Instanzen und Dateien strikt trennen. Lokal `dev.json`, Test-iPad `test.json`, später Geschenk `prod.json`.
2. Das Geschenk ist noch nicht produktiv im Einsatz. Der öffentliche Hauptpfad liefert trotzdem einen alten Build. Für das aktuelle Beet ausschliesslich den Testpfad verwenden.
3. In der Testphase nur Schema 15 unterstützen. Alte Migrationen wurden bewusst entfernt. Bei Inkompatibilität das Original erhalten. Neustart oder Löschen nur nach ausdrücklicher Zustimmung für den genannten Garten. Ab Produktivstart sind verlustfreie Übernahme, unveränderte Sicherung vor Migration und geprüfte Wiederherstellung Pflicht.
4. Nach abgeschlossener Handlung Spielstand und offene Synchronisation gemeinsam in IndexedDB schreiben. Animationsbilder, Tropfen und die ersten Tierbesuche sind flüchtig. Keine Revision allein durch Beobachten einer Maus.
5. Schema, Garten-ID, lokale Revision, bestätigte Datei-SHA und Code-Commit unterscheiden. Bei fehlenden lokalen Daten vorhandene Sicherung zuerst prüfen. Niemals automatisch eine leere Datei anlegen. Bei Konflikten beide Fassungen bewahren. Kein erzwungenes Überschreiben, keine blinde Wiederholung nach verlorener Antwort. Spätere lokale Änderungen bleiben offen.
6. Token ausschliesslich über die lokale App einrichten. Keine Tokens in Code, Build, URL, Logs, Screenshots, Spielstand, Dokumentation oder Chat. Kein Tycho-Token. Keine fremden Skripte. Vor Ursprungswechsel die letzte bestätigte Revision prüfen. Änderungen seit der letzten Sicherung können bei Geräteverlust verloren gehen.

## Abnahmetests vor dem Verschenken

- Auf dem iPad giessen, schneiden, neu starten und offline wieder öffnen. Schnitt und individuelle Form bleiben erhalten.
- Offline ändern, App beenden, wieder öffnen und später verbinden. Alle Änderungen kommen genau einmal im resultierenden Zustand an.
- Veraltete SHA, ungültiger Token, beschädigtes JSON und Netzabbruch während des Speicherns simulieren. Die letzte gute Fassung bleibt abrufbar.
- Mit Testdaten leeren Browser, Wechsel des App-Repos, älteres Schema und unabhängig gesicherte Revision durchspielen. Niemals den echten Garten als Löschtest verwenden.
- Uhr zurückdrehen und lange Abwesenheit simulieren. Keine doppelte Alterung, rückgängig gemachten Schnitte oder verpasste erste Blüte.
- Ausweisen, welche Tests tatsächlich auf dem Ziel-iPad liefen und welche nur im Desktop-Browser.
