# Garten · Übergabe für Codex

Lies zuerst [KONZEPT.md](KONZEPT.md). Antworte Martin knapp und technisch präzise auf Deutsch. Bei einem Planungsauftrag bleibe bei der Planung. Prüfe vor Änderungen den aktuellen Code, `git status -sb`, `git remote -v` und `git log -1 --oneline`. Lokale Änderungen und unversionierte Dateien erhalten.

## Einstieg im nächsten Chat

- **Geschenkversion 2.17.1** · Schema 18, Commit `59ee2e7`, Tag `v2.17.1`. Martin hat sie am 27.12.2026 im Chat freigegeben («Geprüft, Tag setzen»), das Prüfgerät ist nicht genannt. Neu gegenüber 2.17.0: keine Sicherungsmeldung ohne Token, Anforderung von dauerhaftem Speicher. [Veröffentlichung](DEPLOYMENT.md#veröffentlichung) für spätere Versionen nur auf ausdrücklichen Auftrag. Einrichtung und Sicherung auf dem Geschenk-iPad sind nicht dokumentiert.
- **Topfgarten** (ab 2.18.0) für Martins Handy unter `/Garten/topf/`, eigener Kanal `topf` aus `main`, Instanz `topf`, bewusst ohne GitHub-Sicherung. Kein Datenrepo-Zugriff ergänzen. Beschreibung in [KONZEPT.md](KONZEPT.md#topfgarten-für-das-handy). Prüfung am Handy steht aus. Jeder Push auf `main` aktualisiert Testkanal und Topfgarten gemeinsam.
- **Topfdekore** (ab 2.20.0, Schema 18): 55 Dekore pro Gefäss wählbar, siehe [KONZEPT.md](KONZEPT.md#topfgarten-für-das-handy). Prüfung am Handy steht aus, besonders Treffen der fünf Werkzeuge, Scrollen der Auswahl und Zoomen mit den aufwendigen Mustern.
- **Am iPad nicht dokumentiert:** Bildrate mit Leuchtkäfer, Hase und Maus, geringe Helligkeit, Treffen der kleineren Werkzeuge und der 13 schmaleren Tüten, Schnitt am niedrigen Hornklee, Übernahme eines Gartens aus Schema 16 oder 17. Offen ist auch der Abgleich der Körperzeichnung des [Leuchtkäfers](KONZEPT.md#kleiner-leuchtkäfer) mit Fotos.
- **Kein Feature offen.** Neues beschreibt Martin im Chat. Es erscheint zuerst nur auf dem Testkanal mit höherer Version. Ändert es das Speicherformat oder geprüfte Pflanzenzeiten, gilt [Formatänderungen](DEPLOYMENT.md#formatänderungen) mit Schema 19. Tiere sind flüchtig und speichern nichts. Lokale Vorschau mit `?tier=kaefer`, `?tier=blaeuling`, `?tier=hase` und `?tier=leuchtkaefer`.
- **Ton beobachten.** Meldet Martin erneut einen Ausfall, zuerst vor dem Neustart nach der Zeile **Ton** in den Debug-Informationen und nach der iPadOS-Version fragen. Bleibt die Audiouhr auch mit 2.14.2 oder neuer stehen, ist Abspielen ohne Web Audio der nächste Weg. Hintergrund unter [Tonausfall auf dem iPad](DEPLOYMENT.md#tonausfall-auf-dem-ipad).
- **Versionswechsel prüfen.** Lies [DEPLOYMENT.md](DEPLOYMENT.md#deployment-stabilisieren). Vergleiche GitHub Actions, Pages und die tatsächlich laufende PWA. Auf 2.10.0 und älter liegen die Versionsinformationen im Zahnrad, ab 2.10.1 unter Uhr → ⋯ → **Wartung** → **Debug-Informationen**. Prüfe den Wechsel mit isolierten Daten, inklusive Netzabbruch, Wiederanlauf und Offline-Start.
- **Bedienung und Spieltempo testen.** Nutze den [iPad-Testablauf](KONZEPT.md#beurteilung-am-ipad). Neue Aussaat keimt dreimal so schnell. Neun Arten zeigen frühere Triebe, und Basilikum blüht bei täglicher Pflege etwa an Tag 6–7. [Tiere.md](Tiere.md) dokumentiert die Entscheidungen zur Rötelmaus.
- **Betrieb und Wiederherstellung** stehen in [DEPLOYMENT.md](DEPLOYMENT.md). Testversion auf Martins iPad, Hauptentwicklung unter Windows 11 mit Chrome auf Sirius in `D:\PROGR\HTML\Garten`. Das zweite iPad gehört zum Geschenk und steht Martin nicht zur Verfügung.
- Alle vier Markdown-Dateien werden in Git geführt. Keine Screenshots, Zugangsdaten oder fremden Änderungen mit einem App-Push veröffentlichen.

## GitHub-Zugriff aus der Codex-Sandbox auf Sirius

In der Sandbox scheiterte die externe Namensauflösung für `github.com`, `api.github.com` und `marqqin.github.io` mit `Could not resolve host` oder `ENOTFOUND`. `localhost` funktionierte. Ausserhalb der Sandbox waren dieselben Ziele auf Sirius erreichbar.

1. Bei diesen Fehlern den benötigten Netzwerkbefehl über `exec_command` mit `sandbox_permissions: "require_escalated"` und einer kurzen deutschen `justification` erneut ausführen. Das sind Werkzeugparameter. Als lesender Gegencheck eignet sich `git ls-remote origin refs/heads/main`.
2. Funktioniert der Gegencheck, den beauftragten Git- oder Pages-Zugriff mit derselben Berechtigung fortsetzen. DNS, Proxy und Zugangsdaten auf Sirius unverändert lassen. Einen Push nur auf Martins Auftrag ausführen.
3. Der separate GitHub-Zugang kann unabhängig von der Shell funktionieren. Ein dort erstellter Commit aktualisiert die lokalen Git-Referenzen nicht. Auch `git status -sb` vergleicht nur mit dem zuletzt abgerufenen Stand. Für den Abgleich `git fetch origin main`, dann `git log --oneline HEAD..origin/main` und `git diff --stat origin/main --` verwenden. Lokale Änderungen vor einer Übernahme prüfen und erhalten.

Auf Sirius ist die GitHub CLI `gh` nicht installiert (Stand 25.12.2026). Actions-Läufe lassen sich ohne Anmeldung über `https://api.github.com/repos/MarQQin/Garten/actions/runs?head_sha=<Commit>` lesen. `Run workflow` geht so nicht. Nach einem neuen Tag startet auch ein Push auf `main` den Workflow.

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

1. [MarQQin/Garten](https://github.com/MarQQin/Garten) enthält den Code. [MarQQin/Garten-data](https://github.com/MarQQin/Garten-data) ist bewusst öffentlich. Nur Spielstände ohne vertrauliche Inhalte hochladen. Instanzen und Dateien strikt trennen. Lokal `dev.json`, Test-iPad `test.json`, Geschenk `prod.json`. Der Topfgarten bleibt nur auf dem Handy.
2. Das Geschenk als produktiv behandeln, auch wenn die Einrichtung auf dem iPad nicht dokumentiert ist. Der Hauptpfad ist dafür reserviert. Für Tests ausschliesslich den Testpfad verwenden.
3. Ab Schema 16 bleibt jeder Garten lesbar. Ältere Testformate werden abgelehnt. Vor jeder Änderung am Format oder an geprüften Pflanzenzeiten [Formatänderungen](DEPLOYMENT.md#formatänderungen) lesen. Vor einer Umwandlung sichert die App das Original unverändert. Bei Inkompatibilität das Original erhalten. Neustart oder Löschen nur nach ausdrücklicher Zustimmung für den genannten Garten.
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
