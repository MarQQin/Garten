# Garten lokal und auf Pages

## Kanäle und Versionsstand am 22.12.2026

| Umgebung | Version | Verwendung |
| --- | --- | --- |
| [Sirius, localhost](http://localhost:5173/) | Arbeitsdateien auf Windows 11, Branch `main` | Entwicklung auf Sirius, Instanz dev |
| [Garten Test](https://marqqin.github.io/Garten/test/) | 2.10.1 · Schema 15 · [live ausgelieferter Commit](https://marqqin.github.io/Garten/test/version.json) | Martins iPad. PWA und Zugang wurden eingerichtet. |
| [Garten](https://marqqin.github.io/Garten/) | [1.0.0 · 4eb4eab](https://marqqin.github.io/Garten/version.json) · Tag `v1.0.0` · Schema 3 | Alter Geschenk-Build, öffentlich erreichbar. Das Geschenk ist noch nicht übergeben und es gibt keinen produktiven Spielbetrieb. |

Der [Pages-Lauf für 2.9.0](https://github.com/MarQQin/Garten/actions/runs/51116592769) hat Tests, Build und Deployment erfolgreich abgeschlossen. Auf dem Testpfad wurden `version.json` mit Kanal `test`, Commit `c3c07bbc11f5c9a5f1183454c872791ef0a9bb48` und `dirty: false` sowie die Startseite mit Futterschälchen und passender Skriptadresse geprüft. Der Geschenk-Build bleibt bei Tag `v1.0.0`. Die Links zeigen den jeweils aktuellen Stand. Welche Version das iPad ausführt, zeigt **Läuft hier** in der gestarteten PWA.

**Vor dem Verschenken** eine aktuelle Version mit Testdaten abnehmen, gezielt freigeben und den Hauptpfad kontrollieren. Der alte Geschenk-Build kann das heutige Beetformat nicht laden. Seit 2.3.0 gibt es keine automatische Übernahme alter Testformate. Vor echtem Produktivbetrieb die Strategie zur verlustfreien Weiterentwicklung festlegen und testen. Keine Freigabe durch blosses Erhöhen der App-Version.

[Spielkonzept](KONZEPT.md), [Arbeitsübergabe](AGENTS.md) und [Tierentwurf](Tiere.md) liegen im Projektordner. Sie gehören nicht zum PWA-Paket.

## Entwicklung

Mit Node.js 24 und Git im Projektordner `node dev.mjs` starten.
[localhost:5173](http://localhost:5173/) liefert die aktuellen Arbeitsdateien ohne Cache.
Nach Änderungen die Seite neu laden. Zum Beenden im Terminal Strg+C drücken.
Die Anwendung benötigt keine npm-Pakete.

Der Browser trennt Spielstände nach Ursprung. Eine direkt geöffnete HTML-Datei,
localhost und GitHub Pages greifen auf unterschiedliche lokale Speicher zu.
Auch `127.0.0.1` und `localhost` sind unterschiedliche Ursprünge.
Ab 2.10.1 führt die **Uhr → ⋯ → Wartung** zum Speicherstatus und zu verfügbaren Aktualisierungen. Mit **Debug-Informationen** werden Versionsvergleich, Gartenort, Sicherung und Wiederherstellung sichtbar. In älteren Builds führt das Zahnrad dorthin. Der Instanzwechsel unter Debug auf dem Entwicklungsserver ändert nur den lokalen Speicherplatz.

## Code und Datenfluss der Version 2.10.1

| Dateien | Zuständigkeit |
| --- | --- |
| `index.html`, `einstellungen.css` | Szene, SVG-Definitionen, Werkzeuge, Dialoge, Reihenfolge der klassischen Skripte |
| `garten.js` | Start, Landschaft, Kamera, Pointer Events, Ton, Werkzeugmodi, Ansichtsaufbau, Zeitgeber und Speicherauslöser |
| `mauswege.js`, `roetelmaus.js` | Deckung, Wege, Animation, Reaktionen, Futterkern und lokale Vorschau unter [localhost:5173/?maus=1](http://localhost:5173/?maus=1) |
| `giessen.wav`, `schere.wav`, `unterschlupf.wav`, `laufen.wav`, `rascheln.wav`, `knabbern.wav` | Lokale CC0-Aufnahmen. Binär ausliefern und beim Update im Offline-Paket prüfen. Quellen in [KONZEPT.md](KONZEPT.md). |
| `beet.js` | Artenliste, freie Platzierung, Validierung des Gartens, Pflanzenzeit und Wachstumsereignisse |
| `austrieb.js`, `datenformat.js`, `pflanzen.js` | Wasserhaushalt, Wachstum, Prüfung und Darstellung der ersten drei Arten. `specimen()` in `beet.js` vermittelt zwischen Beeteintrag und diesen Funktionen. |
| `winde.js` | Prunkwinde mit eigenem Blütenkalender, Schnitt, Prüfung und SVG |
| `wiese.js`, `wiesenbild.js` | Modell, Prüfung, Saatgutsymbole, SVG und Trefferflächen der sechs weiteren Arten |
| `astronomy.js`, `sterne.js`, `firmament.js`, `himmel.js` | Astronomische Berechnung, Sternkatalog, Darstellung, Ort, Zeitverschiebung und Beleuchtung |
| `instanz.js`, `sicherung.js` | Instanzbindung, IndexedDB-Transaktionen, Export, Import, Kopien und bestätigter Test-Neustart |
| `github-sync.js`, `sync-ui.js`, `einstellungen.js` | Zulässige Schreibziele, Dateiprüfung und Vergleich, Synchronisationsablauf, Einstellungen und Versionsanzeige |
| `dev.mjs`, `app-files.json`, `build.mjs`, `pwa.js`, `sw.js`, `.github/workflows/pages.yml` | Lokaler Server, Dateiliste, Build, Updates, Offline-Cache und Veröffentlichung |

Neue Skripte mit einfachem Dateinamen in `app-files.json` und in `index.html` ergänzen. Der lokale Server liefert nur die gelisteten Dateien und `version.json`. Der Build liest die Dateien aus dem gewählten Commit und schreibt Assets unter `assets/<commit>/`. Nur lokal vorhandene Dateien fehlen im Pages-Build. Die lokale Anzeige `dirty` bezieht sich auf die App-Dateiliste und deren Inhalte. Reine Test- oder Dokumentationsänderungen können trotz sauberer Versionsanzeige vorliegen.

### Aktives Datenformat

- `createGarden()`, `validateGarden()` und `loadGarden()` in `beet.js` sind massgebend. Der Spielstand enthält genau `schemaVersion, instance, gardenId, revision, createdAt, updated, appVersion, bioTime, calendar, lastSeen, soilRemainder, beds, wet, plants, settings`. Das einzige Feld in `settings` ist `sound`. Zeitwerte sind Millisekunden. Keine beliebigen Zusatzfelder anhängen.
- `plants[]` enthält je Individuum `id, slot, x, y, age, lastShoot, plant`. Die UUID `id` bezeichnet das Individuum. `slot` ist ein wiederverwendbarer Index in `beds`. Er legt keine Position fest. `plant.species` und die artspezifischen Daten enthalten Form, Entwicklung und Schnittzustand. Bei den sechs Arten in `wiese.js` bestimmt die gespeicherte Keimzeit auch den Wachstumsplan. Der Validator lädt unter Schema 15 beide Zeitpläne. Ein Rückwechsel auf 2.9.0 kann Spielstände mit neuer Aussaat oder vorgezogenen Basilikumknospen ablehnen. `beds` beginnt mit 15 Einträgen und kann bis 64 wachsen, sofern Platz ist.
- Jeder Wurzelbereich hat `reserve` und 17 Feuchtewerte. `wet` enthält bis zu 400 sichtbare Flecken im Beet. Die simulierte Erde wird in Fünf-Minuten-Schritten berechnet. Bildanimationen und Werkzeugzustände sind flüchtig.
- Die App akzeptiert lokal, beim Import und bei der GitHub-Synchronisation nur das aktuelle Schema und die passende Instanz. Für unbekannte Formate stoppen Laden und Schreiben. Einen lokal erkannten Altstand bei Bedarf zuerst exportieren. Nur in dev oder test bietet die App bei älterem Schema nach Bestätigung Archivierung und leeren Neustart an. Dabei wird die lokale Synchronisationszuordnung entfernt. Es erfolgt kein automatisches Zurücksetzen der GitHub-Datei.
- Die aktive Datenbank heisst `garten-demo`, der Store `states`. Der Schlüssel `garten-beet-<instanz>` bezeichnet den Stand, der Zusatz `:sync` die Metadaten und `:kopie:` den Beginn der Kopienschlüssel. Der separate Zugang liegt unter `garten-<instanz>:zugang`. Der Export enthält keine Sync-Metadaten, Zugangsdaten oder Debug-Einstellungen.
- Eine Änderung schreibt Snapshot und offenen Sicherungsstand gemeinsam. Bei abweichendem lokalem Basisstand wird die Transaktion abgebrochen. Für GitHub serialisiert ein Web Lock die Zugriffe pro Instanz. Der PUT verwendet die bekannte SHA. Eine Antwort bestätigt nur den übertragenen Inhalt. Eine spätere lokale Revision bleibt offen.

## Veröffentlichung

Ein Push auf `main` baut die [Testversion](https://marqqin.github.io/Garten/test/).
Die [Geschenkversion](https://marqqin.github.io/Garten/) folgt dem höchsten
freigegebenen Versionstag. Jede Veröffentlichung enthält beide Pfade.
Die Builds legen die jeweilige Instanz fest. Ein URL-Parameter kann sie nicht ändern.

Zur Freigabe die Versionsnummer in `index.html` vor dem Test erhöhen.
Erst nach erfolgreichem Test den geprüften Commit auf main mit
`vMAJOR.MINOR.PATCH` markieren und nur dieses Tag pushen. Anschliessend auf
[GitHub Actions](https://github.com/MarQQin/Garten/actions/workflows/pages.yml)
**Run workflow** auf **main** ausführen. Die Pages-Schutzregel erlaubt keine
direkte Veröffentlichung von Tags. Auch der nächste Push auf main übernimmt
das neue Tag. Nach dem Deployment beide Pfade und Commit-IDs kontrollieren.
Die Nummer muss zu `app-version` passen. Der Build verwendet das höchste
vollständige Versionstag in der Historie von main.
Für eine Korrektur eine neue, höhere Version veröffentlichen.

`node build.mjs dist` baut lokal aus dem Git-Verlauf bis HEAD.
Das Zielverzeichnis muss neu sein. Der Workflow veröffentlicht nur die in
`app-files.json` genannten App-Dateien, die Versionsinformationen und gegebenenfalls
die Hinweisseite. Nach dem Deployment in der Wartung unter **Debug-Informationen** mit **GitHub prüfen** den
laufenden Commit mit dem veröffentlichten Stand und main vergleichen.
Bei lokaler Entwicklung dient die Testversion als Vergleich.

Die Versionsabfrage schreibt keine Gartendaten. Der aktive Spielstand liegt
in IndexedDB. Die App bestimmt das Schreibziel aus Build, Instanz und Adresse.

| Umgebung | Schreibziel in MarQQin/Garten-data |
| --- | --- |
| `http://localhost:5173/` mit Instanz dev | `dev.json` |
| `https://marqqin.github.io/Garten/test/` mit Test-Build | `test.json` |
| `https://marqqin.github.io/Garten/` mit Geschenk-Build | `prod.json` |
| Alle anderen Kombinationen | Kein Schreibzugriff |

## Geschenk-iPad nach Freigabe einrichten

1. [Garten](https://marqqin.github.io/Garten/) in Safari über **Teilen → Zum
   Home-Bildschirm** als Web-App hinzufügen. Über das Symbol **Garten** online
   starten. Die Einrichtung direkt in dieser App durchführen.
2. In der Wartung **Debug-Informationen** einschalten. **Geschenk · prod**,
   die freigegebene Version und **Offline bereit** prüfen.
3. Einen [Fine-grained Token](https://github.com/settings/personal-access-tokens/new)
   für den Zugriff einrichten oder den dafür vorgesehenen gemeinsamen Token verwenden. Nur **Garten-data** auswählen, **Contents**
   auf **Read and write** setzen. Ablaufdatum vormerken. Unter
   **GitHub-Sicherung · prod.json → GitHub-Zugang einrichten** lokal speichern.
4. Bei vorhandenem Garten **GitHub-Stand laden**. Bei der ersten Einrichtung
   ohne vorhandene Sicherung **Geschenkgarten vorbereiten** wählen. Das erzeugt
   lokal die erste Revision mit trockener Erde. Zum Veröffentlichen
   **prod.json anlegen** wählen und bestätigen. Wenn bereits lokal gespielt
   wurde, entfällt das Vorbereiten. Fehlt ein erwarteter Stand, zuerst auf
   GitHub nachsehen und die Historie prüfen.
5. **Automatisch sichern** aktiviert lassen. Lokale und bestätigte Revision
   vergleichen. Die App im Flugmodus schliessen und wieder öffnen, danach
   online erneut prüfen. **Debug-Informationen** ausschalten. Die Sicherung
   läuft weiter. Bei einem Hinweis auf ein Problem die Details wieder einblenden.

Der Empfänger braucht im Alltag keinen GitHub-Zugang. Bei abgelaufenem Token
den Zugang in der Web-App ersetzen und **Jetzt sichern**. Bei Verlust des
lokalen Speichers zuerst den vorhandenen Garten laden. Änderungen seit der
letzten bestätigten Sicherung lassen sich dann nur aus separaten Kopien retten.

## Test-iPad einrichten

1. [Garten Test](https://marqqin.github.io/Garten/test/) in Safari aufrufen.
   Über Teilen und gegebenenfalls Mehr **Zum Home-Bildschirm** wählen,
   **Als Web-App öffnen** aktivieren und hinzufügen.
   Bei vorhandener Installation stattdessen über das Symbol öffnen und in der
   Wartung **Aktualisieren** wählen, sobald die neue Version bereit ist. In älteren Builds das Zahnrad öffnen.
   Die App bei ungesicherten Daten nicht entfernen.
2. Vom Home-Bildschirm aus online starten. Unter **Debug-Informationen** die Instanz
   **Test**, die aktuelle Testversion und **Offline bereit** prüfen.
   Einstellungen und Garten direkt in der Web-App vornehmen, da Safari
   einen anderen lokalen Speicher verwenden kann.
3. Den für Garten-data eingerichteten Fine-grained Token mit den unten genannten Rechten verwenden. Nur unter **Debug-Informationen** der Test-App bei
   **GitHub-Sicherung · test.json → GitHub-Zugang einrichten** einfügen.
   Nicht in Chat, Screenshots oder Sicherungsdateien übernehmen.
4. Falls `test.json` existiert und der lokale Garten leer ist, **GitHub-Stand laden**.
   Andernfalls bei der Ersteinrichtung einmal giessen und **test.json anlegen**
   ausdrücklich bestätigen. Bei einer unerwartet fehlenden Datei zuerst den
   Repo-Stand prüfen. Jede hochgeladene Version ist öffentlich.
5. Die bestätigte Revision prüfen. Im Flugmodus schneiden, App schliessen
   und wieder öffnen. Schnitt und Trieb prüfen. Online zurückkehren und
   kontrollieren, dass lokale und bestätigte Revision übereinstimmen.
   Nach dem Wechsel in den Hintergrund kann iPadOS Uploads unterbrechen.
   Im Zweifel vor dem Schliessen **Jetzt sichern** und die Bestätigung abwarten.

Der Token liegt separat in IndexedDB. Martin hat einen gemeinsamen Fine-grained Token für die drei Familieninstanzen vorgesehen. Die App speichert den Zugang je Instanz separat und verwendet getrennte Schreibsperren. Bei Widerruf eines gemeinsamen Tokens muss er auf allen betroffenen Geräten ersetzt werden. GitHub beschränkt die Schreibrechte auf das
gesamte gewählte Repository. Die Dateitrennung erfolgt in der App. Andere
Projekte unter marqqin.github.io teilen sich einen Ursprung und können bei
gemeinsamem Browserspeicher denselben Zugriff haben. Für die Geschenkversion
ist deshalb ein eigener Ursprung vorzuziehen.

## GitHub-Sicherung für dev

1. Auf [GitHub](https://github.com/settings/personal-access-tokens/new) einen
   Fine-grained Personal Access Token für MarQQin anlegen, sofern noch keiner eingerichtet ist.
   Unter **Only select repositories** ausschliesslich **Garten-data** auswählen.
   Als Repository-Berechtigung **Contents** auf **Read and write** setzen.
   Die automatisch gesetzte Berechtigung **Metadata** bleibt lesend.
   Ein Ablaufdatum wählen. Der Zugriff gilt für das ganze Datenrepo.
2. Auf [localhost:5173](http://localhost:5173/) die Instanz **dev** verwenden.
   Unter **Debug-Informationen** bei **GitHub-Zugang einrichten** den Token lokal speichern.
   Er bleibt in einem separaten IndexedDB-Eintrag. Skripte desselben Ursprungs
   können ihn lesen. Diesen Port nicht für fremde Anwendungen wiederverwenden.
3. Bei bestehender Sicherung **GitHub-Stand laden**. Andernfalls lokal eine
   Handlung abschliessen und **dev.json anlegen** ausdrücklich bestätigen.
   Das öffentliche Repo macht alle hochgeladenen Stände einschliesslich
   der Versionsgeschichte lesbar. Keine vertraulichen Inhalte speichern.
4. Unter **GitHub-Sicherung** die bestätigte Revision und SHA prüfen.
   Die automatische Sicherung ist nach Einrichtung standardmässig aktiv.
   **Token entfernen** löscht den lokalen Eintrag. Auf GitHub bei Bedarf
   zusätzlich widerrufen. Beim Ablauf über **Zugang verwalten** ersetzen.

Die App prüft vor jedem PUT den Stand auf main. Sie sendet nach 30 Sekunden
Ruhe, spätestens nach fünf Minuten fortlaufender Änderungen im Vordergrund
und prüft offene Stände nach dem Start und bei Rückkehr. **Jetzt sichern**
stösst den Vorgang manuell an. Eine verlorene Antwort wird anhand der
vorgemerkten Fassung geprüft. Zeitweilige Netzwerkfehler werden erneut geprüft.
Bei fehlendem Zugang oder beschädigten Daten die Ursache beheben und
**Stand prüfen** wählen. Eine verschwundene bestätigte Datei wird nicht neu angelegt.

Bei Abweichungen bleiben beide gültigen Stände unter **Sicherungskopien**.
Vor der Auflösung beide exportieren. **GitHub-Stand laden** übernimmt die
geprüfte Fassung und ihre SHA. Soll der frühere lokale Inhalt gelten, danach
die lokale Kopie über **Vorschau** als neue Revision übernehmen. Bei abweichender
bereits verknüpfter Garten-ID bleibt die Übernahme gesperrt.

## Optionale Kopie auf Sirius

Das iPad speichert jede Handlung lokal. GitHub behält jede bestätigte Fassung
in der Git-Historie. Eine zusätzliche Kopie schützt bei Verlust des Repos
oder seiner Historie. Es ist kein automatischer Sicherungsauftrag eingerichtet.

Für eine unabhängige Kopie in PowerShell im gewünschten Sicherungsordner
ausserhalb der Projekte einen neuen datierten [Mirror](https://docs.github.com/en/repositories/archiving-a-github-repository/backing-up-a-repository)
erstellen. Dafür reicht öffentlicher Lesezugriff.

```powershell
$ziel = "Garten-data-$(Get-Date -Format yyyyMMdd-HHmmss).git"
git clone --mirror https://github.com/MarQQin/Garten-data.git $ziel
git -C $ziel fsck --full
git -C $ziel log -5 --oneline main -- prod.json
```

Der Ordner enthält alle drei Gärten, sobald sie auf GitHub angelegt sind,
mit der bis dahin hochgeladenen Historie. Ältere Kopien aufbewahren.
Ein einzelner JSON-Export genügt, wenn nur ein Spielstand aufgehoben werden
soll. Zur Wiederherstellung eine passende JSON-Datei im richtigen Garten
importieren, die Vorschau prüfen und als neue Revision sichern.

## Lokale Sicherung

Unter **Debug-Informationen → Lokale Sicherung** exportiert **JSON exportieren** die letzte
bestätigte lokale Revision. Die Datei separat ablegen, beispielsweise in Dateien
auf dem iPad. Die automatischen Kopien liegen im selben Browserspeicher wie der
aktive Garten und gehen beim Löschen der Websitedaten ebenfalls verloren.

**JSON importieren** prüft die Datei und zeigt zuerst eine Vorschau. Öffnen
allein ändert nichts. **Übernehmen** erzeugt eine Revision oberhalb von Quelle
und Ziel. Ein vorhandener Garten behält seine ID. Bei leerem Ziel wird die
ID aus der Datei übernommen. Die Instanz muss übereinstimmen. Die Zeit seit der Sicherung wird wie beim Neustart behandelt.

Unter **Sicherungskopien** lassen sich Stände vor Import oder GitHub-Übernahme, Konfliktkopien und archivierte Teststände exportieren. Eine Wiederherstellung über **Vorschau** setzt eine passende Instanz und ein gültiges aktuelles Schema voraus. Alte Kopien bleiben exportierbar.

## Konflikt- und Wiederherstellungstests

Mit Node 24, Git und Chrome im Projektordner ausführen.

```sh
node --test tests/*.test.mjs
```

Für die isolierten Sicherungs- und Wiederherstellungsfälle genügt `node --test tests/resilience.test.mjs`.
Bei abweichendem Installationspfad kann `CHROME_BIN` auf die Chrome-Programmdatei
gesetzt werden. Der bestehende Pages-Workflow erfasst die Tests über das
Dateimuster. Die Testdateien gelangen nicht in den App-Build.

Die Browserfälle starten Chrome mit einem temporären Profil. Jeder Fall
erhält einen eigenen Loopback-Port, echte IndexedDB und einen lokalen
HTTP-Server mit synthetischer Dateihistorie. Die Testkopie im Arbeitsspeicher
verwendet nur diesen Server. Externe Anfragen der App sind gesperrt.
Der laufende Entwicklungsserver, das Datenrepo und ein PAT werden nicht benötigt.

Die Tests unterbrechen die Antwort vor und nach der simulierten Speicherung,
starten Chrome mit ausstehenden Änderungen neu und prüfen den Inhalt nach
Netzrückkehr. Ein zusätzlicher HTTP-Versuch darf keinen zweiten Commit erzeugen.
Weitere Fälle prüfen abweichende SHA, gleiche Revision mit anderem Inhalt,
Zugriffsfehler, beschädigte Daten, Abbruch einer IndexedDB-Transaktion und
Wiederherstellung auf einem neuen Ursprung.

Für den Git-Test entstehen zwei temporäre Repos und ein Git-Bundle.
Aus dem Bundle wird ein älterer Stand mit Schnitt und neuem Trieb geladen.
Die Wiederherstellung muss den vorherigen Stand als Eltern-Commit behalten.
Das prüft den Rückweg mit Testdaten. Es richtet keine regelmässige Sicherung ein.

### Teststand der Übergabe

Beim [ersten Lauf für 2.9.0](https://github.com/MarQQin/Garten/actions/runs/51115957306) bestand der lokale Testlauf, aber Chrome auf dem Windows-Runner lieferte beim Decodieren von Giess- und Scherenton mit 44,1 kHz jeweils ein Sample weniger. Die WAV-Dateien enthalten exakt 4,2 s und 0,6 s. Commit `c3c07bb` änderte nur Tests. `audioFrameError()` in `tests/browser.mjs` erlaubt beim Decodieren höchstens ein Sample Abweichung. Die beiden betroffenen Tests bestanden danach lokal und alle 94 Tests in GitHub Actions.

`tests/giessen.test.mjs`, `tests/mauswege.test.mjs` und `tests/roetelmaus.test.mjs` prüfen unter anderem Dauergiessen, Ton, Wegwahl, Füttern und den Schutz des Spielstands. Die Browserfälle laufen mit Chrome und simulierten GitHub-Antworten. Die früheren WebKit-Versuche unter Windows betrafen ältere Versionen. Für 2.9.0 sind weder eine WebKit-Simulation noch ein vollständiger Test auf dem iPad dokumentiert.

Für 2.10.0 prüfen Modelltests die Keimzeiten, die bestehenden Zeitpläne und die vorgezogene Basilikumblüte. Auf Sirius wurden die Browserfälle für Speicherung und Wiederherstellung mit Edge geprüft. Ein ergänzender Edge-Test bestätigte sichtbare Basilikumblüten nach 72, 78 und 84 Stunden Pflanzenzeit. Die Abnahme auf dem iPad steht aus.

## Deployment stabilisieren

Als Nächstes den gesamten Wechsel von einem installierten Build zum nächsten nachvollziehen. Ein konkreter Updatefehler auf Martins iPad ist bisher nicht dokumentiert.

1. **Ausgangspunkt festhalten.** Auf Martins Test-iPad vor dem Update **Läuft hier**, **Veröffentlicht**, **GitHub · main**, **Offline-Betrieb** sowie lokale und bestätigte Gartenrevision notieren. Safari und installierte PWA getrennt erfassen. Bei abweichenden Ständen zuerst den laufenden Kanal, den letzten erfolgreichen Workflow und die [Versionsdatei](https://marqqin.github.io/Garten/test/version.json) vergleichen.
2. **Zwei Builds isoliert testen.** Aus zwei Git-Ständen mit `node build.mjs <neues-Verzeichnis> <Commit>` je einen Build erzeugen. Nacheinander unter derselben lokalen Testadresse mit dem Pfad `/Garten/test/` ausliefern. Temporäres Browserprofil, Testdaten und simulierte GitHub-Antworten verwenden. Der normale Entwicklungsserver aktiviert keinen Service Worker. Im Workflow die Übergabe des geprüften Commits an Build und Deployment kontrollieren.
3. **Fehler gezielt auslösen.** Vor dem Wechsel den Download einer WAV-Datei unterbrechen und separat eine fehlerhafte Prüfsumme simulieren. Die alte Version soll offline startfähig bleiben. Nach Netzrückkehr muss die vollständige Version verfügbar werden. Prüfen, dass das Update bei einer laufenden Geste oder ausstehender lokaler Speicherung wartet.
4. **Wechsel belegen.** Nach **Aktualisieren** müssen Startseite, Skripte, Audiodateien und aktiver Service Worker zum selben Commit gehören. App schliessen, offline neu öffnen, Garten und offene Sicherungen kontrollieren. Festhalten, an welchem Schritt eine Abweichung reproduzierbar ist. Weder Website-Daten noch den echten Garten löschen.
5. **Auf dem Gerät nachvollziehen.** Die reguläre Aktualisierung in der installierten Test-PWA prüfen. Anschliessend den [Bedienungstest](KONZEPT.md#beurteilung-am-ipad) durchführen. Die Fehlerexperimente bleiben im isolierten Profil.

### Offener Fehler: Aktualisieren bleibt nach einer Geste gesperrt

Gemeldet am 22.12.2026 aus dem isolierten Wechseltest 2.10.0 → 2.10.1, in Chrome und WebKit unter Windows reproduzierbar. Noch nicht behoben.

- **Verhalten.** Wird ein Update während einer laufenden Geste bereitgestellt, kann **Aktualisieren** nach dem Loslassen deaktiviert bleiben. Erst **GitHub prüfen** gibt den Button wieder frei.
- **Ursache.** `canRestart()` in `pwa.js` sperrt bei gesetztem `drag`. `updateButton()` läuft aber nur bei `garden-storage`, in `displayWorker()` und beim Klick auf **Aktualisieren**, nicht am Gestenende.
- **Zu tun.** Buttonzustand nach jedem Gestenende neu berechnen, auch nach Abbruch. Den Versionswechsel samt diesem Fall als automatisierten Regressionstest aufnehmen, GitHub-Abfragen dabei von Anfang an simulieren.

Die übrigen Prüffälle bestanden laut Testbericht in beiden Browsern: Netzabbruch beim WAV-Download, fehlerhafte Prüfsumme, Offline-Neustart mit alter Version, erneuter Download, Sperre während der Speicherung, Aktualisierung mit Offline-Neustart sowie Erhalt von Spielstand und offener Sicherung. Die Abnahme auf dem iPad steht aus.

## Offline und Updates

Die Pages-Builds enthalten ein Manifest, App-Symbole und je einen Service Worker
für den jeweiligen Pfad. Die Testversion gehört unter `/Garten/test/`, die
freigegebene Version unter `/Garten/`. Der Cache der Geschenkversion übernimmt
keine Anfragen für die Testversion.

Auf dem iPad die Testadresse in Safari öffnen, über Teilen zum Home-Bildschirm
hinzufügen und die Web-App vom Home-Bildschirm aus online starten.
Erst unter **Debug-Informationen** dieser App **Offline bereit** prüfen, dann im Flugmodus
schliessen und wieder öffnen. Browser und installierte App können getrennte
Spielstände haben. Ein Offline-Cache ersetzt keine externe Datensicherung.

Die laufende App prüft den veröffentlichten Kanal beim Start, bei Rückkehr,
nach Netzrückkehr und alle 15 Minuten im Vordergrund. **GitHub prüfen** fragt
zusätzlich main und die Gartendatei ab. Eine neue Version wird erst nach
vollständigem Download und Prüfung aller Dateien angeboten. Mit **Aktualisieren**
wechselt die App nach Bestätigung der lokalen Speicherung zur neuen Version.
Sind alle Fenster geschlossen, kann der Browser das Update selbst aktivieren.
Die Versionsnummer und der Commit unter **Läuft hier** identifizieren den
ausgeführten Code. Den Browser-Speicher zur Aktualisierung nicht löschen.

## Historischer Anhang

<details>
<summary>Archiv der Topfversionen 1.1 bis 1.8 und ihrer damaligen Migrationen</summary>

Die folgenden Notizen beschreiben frühere Releases. Für das freie Beet gelten die Abschnitte oben. Die alten Migrationen, Topfgesten und damaligen Übernahmeregeln sind aus dem aktuellen Code entfernt.

Version 1.1.0 führt mit Schema 4 zwei Töpfe mit eigener Position und
Bodenfeuchtigkeit ein. Aus Schema 3 kommt die gesamte bisherige Feuchtigkeit
zum Basilikum. Der zweite Topf startet leer und trocken. Beim Laden einer
GitHub-Datei im Schema 3 bleibt die alte SHA als Schreibbedingung erhalten.
Die migrierte Revision wird separat zur Sicherung vorgemerkt. Ältere Apps
mit Schema 3 können den neuen Stand nicht laden. Vor einem Gerätewechsel
die App aktualisieren und offene Sicherungen prüfen.

Das Samentütchen auf die Erde im zweiten Topf ziehen oder nacheinander
Tütchen und Erde antippen. Über den Samen streichen und danach angiessen.
Jeder Schritt wird einzeln gespeichert. Die Kapuzinerkresse keimt nach
acht Minuten Spielzeit. Erneutes Giessen lässt die Keimuhr unverändert.

Version 1.2.0 speichert mit Schema 5 die individuellen Triebe des Basilikums.
Bei der Übernahme eines älteren Gartens beginnen die drei neuen Spitzen
erst beim Update zu wachsen. Der bisherige Austrieb und die Kapuzinerkresse
entwickeln sich auch während der Abwesenheit weiter. Die App kann bestehende
GitHub-Stände in Schema 3 und 4 mit der bisherigen SHA übernehmen.

Beim Ziehen der Schere markieren gestrichelte Kreise die Triebspitzen und
braune Kreise mit Querstrich die drei Schnittstellen für ganze Stiele.
Eine gekappte Spitze bildet in zwei Spielstunden zwei Seitentriebe.
Nach einem Stielschnitt wachsen zwei neue Triebe in drei Spielstunden.
Je Haupttrieb sind zwei Verzweigungsstufen möglich. Am selben Stiel kann
erneut geschnitten werden. Rückgängig stellt den vorherigen Ast wieder her.

Ab Version 1.3.0 kann die Schere einen einzelnen nachgewachsenen Zweig
direkt am Stiel greifen. Die Vorschau umfasst alle daran hängenden Triebe.
Der Zweig bleibt entfernt, bis der Schnitt rückgängig gemacht wird.
Schema 6 ergänzt dafür die Schnittliste und übernimmt alle Formen aus
Schema 5 unverändert. Die GitHub-Sicherung akzeptiert auch Schema 5 als Quelle.

Version 1.4.0 übernimmt mit Schema 7 die feuchten Stellen beider Töpfe
und startet beide Pflanzen mit voller Wasserreserve. Alle fünf Spielminuten
verteilt sich das Wasser auf Nachbarstellen. Es verdunstet und die Pflanzen
nehmen je nach Grösse Wasser auf. Nach vier trockenen Stunden sinken die
Blätter langsam, nach sechs halbiert sich das Wachstum. Eine halbe Stunde
in ausreichend feuchter Erde füllt die Reserve wieder auf.

`bioTime` bleibt die Wachstumszeit des Basilikums. `kresseTime` läuft
unabhängig davon. Die beiden Knospen erscheinen 24 und 36 Wachstumsstunden
nach dem Angiessen. Sie öffnen sich innerhalb von jeweils sechs Stunden
und bleiben auch nach längerer Abwesenheit erhalten.
Im Debug-Modus stehen 1×, 10×, 100× und 1000× zur Verfügung.

Version 1.5.0 ergänzt 10000× und migriert die Kapuzinerkresse auf Schema 8.
Zwei Ranken tragen vier weitere Schildblätter und zwei zusätzliche Blüten.
Die erste Anzeige jeder offenen Blüte im sichtbaren Garten startet ihre
48 Wachstumsstunden Blühzeit. In der Basilikum-Nahansicht startet sie nicht.
Nach zwölf Stunden Verblühen wächst über 48 Stunden eine dreiteilige
grüne Frucht. Innerhalb weiterer 48 Stunden reift sie hellbraun aus.
Die Samenstände bleiben an der Pflanze, bis man sie abschneidet.
Die Schere markiert sie mit gestrichelten Kreisen. Auch einzelne
Schildblätter lassen sich schneiden. Rückgängig folgt der Reihenfolge
der Schnitte über beide Töpfe hinweg. Es gibt keine automatische Aussaat.

Version 1.6.0 führt mit Schema 9 die Blüte nach der vierten Knospe fort.
Ohne Früchte erscheint alle 24 Wachstumsstunden eine weitere Knospe.
Jeder Fruchtstand verringert das Tempo um ein Sechzehntel des Grundtempos.
Bei acht Früchten sind es 48 Stunden. Trockenheit verlangsamt zusätzlich
die Pflanzenzeit. Abschneiden beschleunigt die laufende Knospenbildung.
Neue Blüten nutzen zuerst freie Plätze. Bei acht belegten Plätzen macht
der älteste reife Samenstand Platz. Fehlt ein reifer Samenstand, wartet
die nächste Knospe. Ungesehene Blüten bleiben geschützt.

Die neun Blattplätze erneuern sich nacheinander. Ältere Blätter vergilben
vor dem Wechsel, abgeschnittene Blätter treiben nach 24 Wachstumsstunden
frisch aus. Ein Schnitt kann bis zum Neuaustrieb an seinem Platz
zurückgenommen werden. Der Nachfolger erhält eine eigene ID.
Beim Update bleiben Formen, Blühzeiten und Schnitte erhalten. Für ältere
Schnitte ohne Zeitstempel beginnt die Wartezeit mit der Übernahme.

Version 1.7.0 ergänzt mit Schema 10 den Wachstumszyklus des Basilikums.
Bestehende Triebe behalten ihre Form und Schnitte. Ihre erste neue
Wachstumsperiode beginnt beim Update. Je nach Trieb entsteht vor der
Blüte alle 24, 30 oder 36 Wachstumsstunden ein gegenständiges Blattpaar.
Die beiden jüngsten Knoten bleiben in der Krone. Ältere Blätter vergilben.

Nach vier bis sechs Wachstumstagen wächst an der freien Spitze für einen
Tag ein Blütenstand. Die weissen Blüten öffnen sich von unten nach oben
über zwei Tage. Weitere drei Tage vergehen bis zum Ende der Samenreife.
Diese fünf Tage beginnen erst mit der Anzeige im sichtbaren Garten.
Der nächste Seitentrieb wächst am selben Ansatz. Samen werden nicht
automatisch ausgesät. Die Schere kann den Blütenstand direkt greifen.
Ein Schnitt fördert die Verzweigung. Ab der zweiten Verzweigung wächst
nach vier Wachstumsstunden ein Ersatztrieb, damit die Krone begrenzt bleibt.

Version 1.8.0 erweitert die Terrasse mit Schema 11 um eine Walderdbeere.
Das Topfsymbol öffnet die Gartenwerkzeuge. Unter „Verschieben“ zieht man
einen Topf auf der Steinplatte oder tauscht durch Ablegen auf einem
anderen Topf die Plätze. Zum Umtopfen wählt man nacheinander den Topf
der Pflanze und den Zieltopf. Bei zwei belegten Gefässen wechseln beide
Pflanzen. Gefäss und Bodenfeuchte bleiben am Platz. Die Pflanze behält
ihre Wasserreserve, Form, Schnitte und Wachstumszeit. Ein abgebrochener
Zug ändert den Spielstand nicht.

Die dritte Pflanze hat eine eigene Uhr, einen Ausläufer und drei
zeitversetzte Blüten. Rote Beeren lassen sich antippen. Am selben
Ansatz entsteht zwölf Wachstumsstunden nach der Ernte eine neue Blüte.
Die Zeit bis zur Fruchtbildung beginnt erst beim Betrachten der Blüte.

Ein kurzer Guss pro bepflanztem Topf und Spieltag reicht aus. Hängende
Blätter richten sich innerhalb einer Spielminute wieder auf. Bei
ausreichender Bodenfeuchte füllt sich die Wurzelreserve innerhalb
einer Spielstunde. Danach bleiben die Blätter auch bei trockener Erde
noch 24 Stunden aufrecht. Die Oberfläche kann schon früher aufhellen.
Bei längerer Abwesenheit gilt weiterhin die Grenze von zwölf Stunden.

</details>
