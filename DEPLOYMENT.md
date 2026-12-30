# Garten lokal und auf Pages

## Kanäle und Versionsstand zur Freigabe 2.17.1

| Umgebung | Version | Verwendung |
| --- | --- | --- |
| [Sirius, localhost](http://localhost:5173/) | Arbeitsdateien auf Windows 11, Branch `main` | Entwicklung auf Sirius, Instanz dev |
| [Topfgarten](https://marqqin.github.io/Garten/topf/) | ab 2.18.0 · Schema 18 · [live ausgelieferter Commit](https://marqqin.github.io/Garten/topf/version.json) | Handy, eigene PWA aus `main`. Spielstand nur lokal, keine GitHub-Sicherung. |
| [Garten Test](https://marqqin.github.io/Garten/test/) | ab 2.18.0 · Schema 18 · [live ausgelieferter Commit](https://marqqin.github.io/Garten/test/version.json) | Martins iPad. PWA und Zugang wurden eingerichtet. |
| [Garten](https://marqqin.github.io/Garten/) | [2.17.1 · 59ee2e7](https://marqqin.github.io/Garten/version.json) · Tag `v2.17.1` · Schema 18 | Geschenkversion. Die Einrichtung auf dem Geschenk-iPad ist nicht dokumentiert. |

Die Links zeigen den jeweils aktuellen Stand. Welche Version das iPad ausführt, zeigt **Läuft hier** in der gestarteten PWA.

Testformate vor Schema 16 werden nicht übernommen. Ab Schema 16 liest jede spätere Version ältere Gärten ein, siehe [Formatänderungen](#formatänderungen). Keine Freigabe durch blosses Erhöhen der App-Version.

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

## Code und Datenfluss der Version 2.17.0

| Dateien | Zuständigkeit |
| --- | --- |
| `index.html`, `einstellungen.css` | Szene, SVG-Definitionen, Werkzeuge, Dialoge, Reihenfolge der klassischen Skripte |
| `garten.js` | Start, Landschaft, Kamera, Pointer Events, Ton, Werkzeugmodi, Ansichtsaufbau, Zeitgeber und Speicherauslöser |
| `mauswege.js`, `roetelmaus.js` | Deckung, Wege, Animation, Reaktionen, Futterkern und lokale Vorschau unter [localhost:5173/?maus=1](http://localhost:5173/?maus=1) |
| `besuch.js`, `kaeferwege.js`, `laufkaefer.js` | Ab 2.12.0. Besuchsuhr, Wege, Flucht und Zeichnung des Goldlaufkäfers. Lokale Vorschau unter [localhost:5173/?tier=kaefer](http://localhost:5173/?tier=kaefer). `himmel.js` meldet den eingestellten Sonnenstand mit `garden-light` |
| `falterflug.js`, `blaeuling.js` | Ab 2.13.0. Flugbahnen, Haltungen, Zeichnung und Besuche des Hauhechel-Bläulings. Lokale Vorschau unter [localhost:5173/?tier=blaeuling](http://localhost:5173/?tier=blaeuling) |
| `feldhase.js`, `hasengang.js` | Ab 2.14.0. Zeichnung, Gangarten und Besuche des Feldhasen. Lokale Vorschau unter [localhost:5173/?tier=hase](http://localhost:5173/?tier=hase) |
| `leuchtflug.js`, `leuchtkaefer.js` | Ab 2.15.0. Flugbahnen, Schein, Verdeckung und Besuche des Kleinen Leuchtkäfers. Der Schein liegt in `#glow` über der Nachtabdunklung `#shade`. `garden-light` liefert dafür zusätzlich die Nummer der Nacht. Lokale Vorschau unter [localhost:5173/?tier=leuchtkaefer](http://localhost:5173/?tier=leuchtkaefer), nur dort setzt `garden-sky-preview` eine feste Himmelszeit |
| `topf.js` | Ab 2.18.0. Topfgarten für das Handy mit drei festen Beetplätzen, eigener Szene, Massstäben und Flugraum des Bläulings. Aktiv nur in der Instanz `topf`, lokal unter [localhost:5173/?instanz=topf](http://localhost:5173/?instanz=topf). Die Bonuspflanze Lavendel steht in `wiese.js` und gehört nur zu dieser Instanz |
| `topfdekore.js`, `topfwahl.js` | Ab 2.20.0. Zeichnung der 55 Topfdekore und Auswahl pro Gefäss. Gespeichert wird im `localStorage` unter `garten:toepfe:<Instanz>` je Gefäss der Schlüssel `k` des Dekors, unbekannte Schlüssel zeigen das ursprüngliche Gefäss. Schlüssel deshalb nie umbenennen. Das Übersichtsblatt `entwurf/topfdekore.html` gehört nicht zur App |
| `giessen.wav`, `schere.wav`, `unterschlupf.wav`, `laufen.wav`, `rascheln.wav`, `knabbern.wav` | Lokale CC0-Aufnahmen. Binär ausliefern und beim Update im Offline-Paket prüfen. Quellen in [KONZEPT.md](KONZEPT.md). |
| `beet.js` | Artenliste, freie Platzierung, Validierung des Gartens, Pflanzenzeit und Wachstumsereignisse |
| `austrieb.js`, `datenformat.js`, `pflanzen.js` | Wasserhaushalt, Wachstum, Prüfung und Darstellung der ersten drei Arten. `specimen()` in `beet.js` vermittelt zwischen Beeteintrag und diesen Funktionen. |
| `winde.js` | Prunkwinde mit eigenem Blütenkalender, Schnitt, Prüfung und SVG |
| `wiese.js`, `wiesenbild.js` | Modell, Prüfung, Saatgutsymbole, SVG und Trefferflächen der neun weiteren Arten |
| `astronomy.js`, `sterne.js`, `firmament.js`, `himmel.js` | Astronomische Berechnung, Sternkatalog, Darstellung, Ort, Zeitverschiebung und Beleuchtung |
| `instanz.js`, `sicherung.js` | Instanzbindung, IndexedDB-Transaktionen, Export, Import, Kopien und bestätigter Test-Neustart |
| `github-sync.js`, `sync-ui.js`, `einstellungen.js` | Zulässige Schreibziele, Dateiprüfung und Vergleich, Synchronisationsablauf, Einstellungen und Versionsanzeige |
| `dev.mjs`, `app-files.json`, `build.mjs`, `pwa.js`, `sw.js`, `.github/workflows/pages.yml` | Lokaler Server, Dateiliste, Build, Updates, Offline-Cache und Veröffentlichung |

Neue Skripte mit einfachem Dateinamen in `app-files.json` und in `index.html` ergänzen. Der lokale Server liefert nur die gelisteten Dateien und `version.json`. Der Build liest die Dateien aus dem gewählten Commit und schreibt Assets unter `assets/<commit>/`. Nur lokal vorhandene Dateien fehlen im Pages-Build. Die lokale Anzeige `dirty` bezieht sich auf die App-Dateiliste und deren Inhalte. Reine Test- oder Dokumentationsänderungen können trotz sauberer Versionsanzeige vorliegen.

### Aktives Datenformat

- `createGarden()`, `validateGarden()` und `loadGarden()` in `beet.js` sind massgebend. Der Spielstand enthält genau `schemaVersion, instance, gardenId, revision, createdAt, updated, appVersion, bioTime, calendar, lastSeen, soilRemainder, beds, wet, plants, settings`. Das einzige Feld in `settings` ist `sound`. Zeitwerte sind Millisekunden. Keine beliebigen Zusatzfelder anhängen.
- `plants[]` enthält je Individuum `id, slot, x, y, age, lastShoot, plant`. Die UUID `id` bezeichnet das Individuum. `slot` ist ein wiederverwendbarer Index in `beds`. Er legt keine Position fest. `plant.species` und die artspezifischen Daten enthalten Form, Entwicklung und Schnittzustand. `beds` beginnt mit 15 Einträgen und kann bis 64 wachsen, sofern Platz ist.
- Jeder Wurzelbereich hat `reserve` und 17 Feuchtewerte. `wet` enthält bis zu 400 sichtbare Flecken im Beet. Die simulierte Erde wird in Fünf-Minuten-Schritten berechnet. Bildanimationen und Werkzeugzustände sind flüchtig.
- Die App akzeptiert lokal, beim Import und bei der GitHub-Synchronisation Gärten ab Schema 16 bis zum aktuellen Schema und nur die passende Instanz. Für unbekannte Formate stoppen Laden und Schreiben. Einen lokal erkannten Altstand bei Bedarf zuerst exportieren. Nur in dev oder test bietet die App bei einem Schema vor 16 nach Bestätigung Archivierung und leeren Neustart an. Dabei wird die lokale Synchronisationszuordnung entfernt. Es erfolgt kein automatisches Zurücksetzen der GitHub-Datei.
- Die aktive Datenbank heisst `garten-demo`, der Store `states`. Der Schlüssel `garten-beet-<instanz>` bezeichnet den Stand, der Zusatz `:sync` die Metadaten und `:kopie:` den Beginn der Kopienschlüssel. Der separate Zugang liegt unter `garten-<instanz>:zugang`. Der Export enthält keine Sync-Metadaten, Zugangsdaten oder Debug-Einstellungen.
- Eine Änderung schreibt Snapshot und offenen Sicherungsstand gemeinsam. Bei abweichendem lokalem Basisstand wird die Transaktion abgebrochen. Für GitHub serialisiert ein Web Lock die Zugriffe pro Instanz. Der PUT verwendet die bekannte SHA. Eine Antwort bestätigt nur den übertragenen Inhalt. Eine spätere lokale Revision bleibt offen.

### Formatänderungen

Beim ersten Start nach einem Update wandelt `loadGarden()` einen älteren Garten schrittweise in das aktuelle Schema um und prüft das Ergebnis. Neuer Garten, unverändertes Original als Sicherungskopie „vor Update“ und offene GitHub-Sicherung entstehen in einer gemeinsamen IndexedDB-Transaktion. Schlägt etwas fehl, bleibt das Original an seinem Platz, und **Aktualisieren** bleibt für eine korrigierte Version verfügbar. Import, Sicherungskopien und GitHub-Stände durchlaufen dieselbe Umwandlung. Ein Rückwechsel auf eine ältere App-Version kann den umgewandelten Garten nicht lesen.

Der Topfgarten verwendet dasselbe Schema und durchläuft dieselben Schritte. Sein synthetischer Beispielgarten mit Lavendel ist `tests/topfgarten-18.json` und bleibt unverändert.

Eine neue Schemaversion ist nötig, sobald ein bereits gespeicherter Garten vom Validator abgelehnt oder anders gedeutet würde. Das betrifft neue oder umbenannte Felder ebenso wie Keimzeiten, Wachstumszeiten, Grenzwerte und feste Koordinaten. Vorgehen:

1. In `beet.js` `schemaVersion` erhöhen und unter der bisherigen Nummer einen Schritt in `migrations` ergänzen, zum Beispiel `16: state => { ... }`. Der Schritt verändert die übergebene Kopie. Die Nummer zählt `loadGarden()` hoch.
2. Validator und `createGarden()` auf das neue Format bringen.
3. Einen synthetischen Garten im neuen Format als `tests/gaerten/schema-<Nummer>.json` ergänzen. Er enthält alle Arten, auch geschnittene, und keine echten Gartendaten.
4. Veröffentlichte Schritte und vorhandene Beispielgärten nie ändern oder entfernen. Schlägt ein alter Beispielgarten im Test fehl, fehlt eine Umwandlung.

`tests/migration.test.mjs` lädt jeden Beispielgarten und lässt ihn 30 Tage weiterwachsen. Der Chrome-Test wechselt eine simulierte Geschenk-PWA auf ein künftiges Format, einschliesslich fehlerhafter Zwischenversion, verlorener GitHub-Antwort, Offline-Neustart, Wiederherstellung einer alten Kopie und Laden auf einem leeren Gerät.

## Veröffentlichung

### Freigabe 2.17.1

Martin hat [`59ee2e7`](https://github.com/MarQQin/Garten/commit/59ee2e721f8eea6962f0b0f96979f95d8c8bbf14) am 27.12.2026 nach eigener Prüfung als `v2.17.1` freigegeben. Das Prüfgerät ist nicht genannt. Ohne GitHub-Token erscheint keine Sicherungsmeldung mehr über dem Garten. Die App fordert dauerhaften Browser-Speicher an (`navigator.storage.persist()`), das Ergebnis steht in den Debug-Informationen unter **Lokal**. Schema 18 bleibt. Alle 146 automatisierten Tests bestanden lokal in Chrome unter Windows und in GitHub Actions. Ein früherer CI-Lauf scheiterte im Zeittest «Giesskanne mit Halo, kurzer Tipp, Abbruch und Pinch», vermutlich weil die simulierte Berührung länger als 130 ms dauerte.

### Freigabe 2.17.0

Martin hat [`e63422a`](https://github.com/MarQQin/Garten/commit/e63422afb09acaf8086444c7031879b767558a63) am 27.12.2026 im Chat als `v2.17.0` freigegeben. Das Prüfgerät ist nicht genannt. Neu gegenüber 2.16.0 ist Lein. Schema 18 ergänzt nur diese Art, die Umwandlung von Schema 17 lässt den Garten sonst unverändert. Ein Rückwechsel auf 2.16.0 gelingt nur mit der Kopie „vor Update“. Das Saatgutmenü hat 7 Spalten mit etwas schmaleren Trefferflächen (136 statt 160 Einheiten) und kleinerer Beschriftung. Alle 143 automatisierten Tests bestanden lokal in Chrome unter Windows und in GitHub Actions. Nicht dokumentiert sind WebKit, Treffen der schmaleren Tüten und der Wechsel von 2.16.0 auf dem Geschenk-iPad.

Der Laufkäfertest verlangt im vollen Beet mit 64 Pflanzen nicht mehr, dass jede Wegplanung gelingt. In rund 0,4 % der Versuche bleibt kein Weg frei, vor und nach der Änderung gleich häufig. Dann fällt der Besuch aus.

### Freigabe 2.16.0

Martin hat [`8bad11c`](https://github.com/MarQQin/Garten/commit/8bad11cafbb7e771ebdb9adadb5d03c172097f77) am 26.12.2026 im Chat als `v2.16.0` freigegeben. Das Prüfgerät ist nicht genannt. Gegenüber 2.14.3 kommen auch Leuchtkäfer (2.15.0) und kleinere Werkzeuge (2.15.1) dazu. Neu sind Hornklee und Kornblume. Schema 17 ergänzt nur die beiden Arten, die Umwandlung von Schema 16 lässt den Garten sonst unverändert. Ältere Versionen melden dadurch ein neueres Datenformat. Ein Rückwechsel auf eine ältere Version gelingt nur mit der Kopie „vor Update“. Das Saatgutmenü zeigt 6 × 2 Tüten. Alle 142 automatisierten Tests bestanden lokal in Chrome unter Windows und in GitHub Actions. Nicht dokumentiert sind Bildrate, WebKit und der Wechsel von 2.14.3 auf dem Geschenk-iPad.

### Testversion 2.15.1

Die Werkzeuge im Vordergrund sind halb so gross, ihre Trefferflächen (`.hit` in `index.html`) messen weiterhin rund 92 Einheiten. Sonst wie 2.15.0.

### Testversion 2.15.0

Neu ist der Kleine Leuchtkäfer. Schema 16 und die Pflanzenzeiten bleiben unverändert. Alle 139 automatisierten Tests bestanden lokal in Chrome unter Windows. Auf dem iPad ist die Version noch nicht geprüft, ein Freigabe-Tag gibt es nicht. Beim gleichzeitigen Start aller Testdateien blieb `feldhase.test.mjs` auf Sirius einmal hängen, die Ursache ist nicht belegt. In Gruppen mit `--test-concurrency=2` lief alles durch.

### Freigabe 2.14.3

Martin hat [`862ce6c`](https://github.com/MarQQin/Garten/commit/862ce6c6f0362d4d8b0c684f69313de9bf4c9a3f) nach einem Test auf seinem iPad als `v2.14.3` freigegeben. Neu gegenüber 2.11.1 sind Goldlaufkäfer, Hauhechel-Bläuling und Feldhase sowie die überarbeitete [Wiederherstellung des Tons](#tonausfall-auf-dem-ipad). Schema 16 und die Pflanzenzeiten bleiben unverändert. Alle 129 automatisierten Tests bestanden lokal und in GitHub Actions. Nicht einzeln dokumentiert sind Bildrate mit allen Tieren, WebKit und der Wechsel von 2.11.1 auf dem Geschenk-iPad.

### Freigabe 2.11.1

Martin hat [`246e7df`](https://github.com/MarQQin/Garten/commit/246e7df08c736744dee84d607c4138a05f9cc194) nach einem kurzen Test auf seinem iPad als `v2.11.1` freigegeben. Einzige Änderung an der App ist die [Wiederherstellung des Tons](#tonausfall-auf-dem-ipad), Schema 16 bleibt. Alle 113 automatisierten Tests bestanden lokal und in GitHub Actions.

### Freigabe 2.11.0

Geprüft ist [`e482f6f`](https://github.com/MarQQin/Garten/commit/e482f6f3a96c9f12c2ee9ceac4da2de33e4a5f38) mit Schema 16. Martin bestätigt die Abnahme auf seinem Test-iPad.

- Alle 112 automatisierten Tests bestanden. Zusätzlich liefen in Chrome und WebKit isolierte Geschenk-Builds mit Testdaten und simulierter GitHub-Sicherung. Geprüft wurden Spielen ohne Token, abgebrochener und beschädigter Download, Offline-Neustart, nachträgliche Einrichtung und einmalige Übernahme einer Offline-Änderung. Beide Builds verwendeten 2.11.0. Der Wechsel vom alten Geschenk-Build mit Schema 3 war kein Teil des Tests.
- Lokal beide Kanäle aus dem geprüften Commit gebaut. Kanal, Versionsangabe, Manifest, Startadresse und alle 32 Prüfsummen je Kanal stimmen. Die lokale Vorschau unter `dist/` ist kein Freigabe-Tag. Für einen weiteren Build ein neues Zielverzeichnis verwenden.
- Bei der Vorbereitung war der Dateibaum von `Garten-data/main` bei `508dfcf` leer. Vor der Übergabe den aktuellen Stand erneut prüfen. Bei einem erwarteten Spielstand die Historie prüfen und keine leere Sicherung anlegen.

Martin hat den geprüften Commit als `v2.11.0` freigegeben. Der Dokumentationscommit auf main startet den Pages-Workflow mit dem neuen Tag. [Hauptpfad](https://marqqin.github.io/Garten/version.json) auf `prod`, `2.11.0`, `e482f6f` und `dirty: false` prüfen, [Testpfad](https://marqqin.github.io/Garten/test/version.json) auf `test` und den gebauten main-Commit. Erst danach den Geschenklink weitergeben und das [Geschenk-iPad einrichten](#geschenk-ipad-nach-freigabe-einrichten).

### Ablauf für weitere Versionen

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

## Adresse der Geschenkversion

Martin hat am 22.12.2026 entschieden, dass das Geschenk unter `https://marqqin.github.io/Garten/` bleibt. Eine eigene Organisation oder Domain ist nicht vorgesehen. Die Projekte unter diesem Ursprung stammen alle von Martin, der Token soll nur auf das öffentliche Garten-data schreiben dürfen, und auf dem Geschenk-iPad ist nur diese App vorgesehen.

**Nach der Übergabe GitHub-Namen und Repo-Namen `Garten` nicht mehr ändern.** Der lokale Garten und der Zugang hängen am Ursprung, die installierte App und ihre Updates an der ganzen Adresse. Bei einem unvermeidbaren Umzug zuerst die letzte Revision auf GitHub bestätigen, die erlaubte Adresse in `github-sync.js` anpassen, die App neu installieren, den Token neu eintragen und den GitHub-Stand laden.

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
ist das bewusst akzeptiert, siehe [Adresse der Geschenkversion](#adresse-der-geschenkversion).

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

Unter **Sicherungskopien** lassen sich Stände vor Import oder GitHub-Übernahme, Konfliktkopien und archivierte Teststände exportieren. Eine Wiederherstellung über **Vorschau** setzt eine passende Instanz und ein lesbares Schema ab 16 voraus. Ältere Kopien bleiben exportierbar.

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

Für 2.10.0 prüften Modelltests die Keimzeiten, die damaligen Zeitpläne und die vorgezogene Basilikumblüte. Auf Sirius wurden die Browserfälle für Speicherung und Wiederherstellung mit Edge geprüft. Ein ergänzender Edge-Test bestätigte sichtbare Basilikumblüten nach 72, 78 und 84 Stunden Pflanzenzeit. Auf dem iPad hat Martin erst 2.11.0 abgenommen.

### Tonausfall auf dem iPad

Bis 2.11.0 verstummten auf Martins iPad nach jedem App-Wechsel alle Geräusche bis zum Neustart. Vermutete Ursache ist ein `AudioContext`, den iPadOS nach einer Unterbrechung nicht wieder startet. Ähnliche Fälle beschreiben [WebKit 273511](https://bugs.webkit.org/show_bug.cgi?id=273511) und [291892](https://bugs.webkit.org/show_bug.cgi?id=291892). Ab 2.11.1 baut `garten.js` den Kontext am Ende der ersten Berührung nach einer Rückkehr in die App neu auf. Dasselbe geschieht, wenn er 1,5 s nach einer Berührung nicht läuft oder seine Uhr steht. Diese erste Berührung kann stumm bleiben. **Debug-Informationen → Ton** zeigt Zustand, Neuaufbauten seit dem Start und den letzten Fehler.

`tests/ton.test.mjs` simuliert die Ausfälle in Chrome. Nach einem kurzen Test mit 2.11.1 auf seinem iPad meldet Martin den Ausfall als scheinbar behoben. Eine längere Beobachtung steht aus.

Mit 2.14.0 fehlte auf demselben iPad einmal nur der Mauston, die Giesskanne klang. Nach einem Neustart war er wieder da. Die Ursache ist nicht belegt. Passend wäre eine einzelne Aufnahme, deren Laden oder Decodieren scheiterte. Bis 2.14.0 wurde sie erst nach einem Neustart erneut geladen. Ab 2.14.1 holt sie die nächste Berührung nach, frühestens nach 2 Sekunden. **Debug-Informationen → Ton** nennt fehlende Aufnahmen und das zuletzt stumm gebliebene Geräusch. Bei einem erneuten Ausfall diese Zeile vor dem Neustart festhalten.

Mit 2.14.1 blieb nach einem App-Wechsel auch die Giesskanne stumm. Die Tonzeile zeigte «running», vier Neuaufbauten und «Audiouhr steht». Neue Kontexte halfen also nicht. Dasselbe Bild beschreibt [WebKit 263627](https://bugs.webkit.org/show_bug.cgi?id=263627), dort half einmal Anhalten und Fortsetzen. Vermutung: Bis 2.14.1 öffnete die App den neuen Kontext vor dem Schliessen des alten und startete die hängende Ausgabe dadurch nie neu. Ab 2.14.2 hält sie den Ton beim Verlassen an, schliesst bei der ersten Berührung zuerst den alten Kontext und versucht bei der nächsten Anhalten und Fortsetzen. Die Tonzeile listet diese Versuche mit Ergebnis. Der Test bildet die Vermutung in Chrome nach. Martin meldet 2.14.2 auf seinem iPad als «soweit gut». Die Tonzeile und die iPadOS-Version dazu fehlen, eine längere Beobachtung steht aus.

## Deployment stabilisieren

Für weitere Freigaben den gesamten Wechsel von einem installierten Build zum nächsten nachvollziehen. Ein konkreter Updatefehler auf Martins iPad ist bisher nicht dokumentiert.

1. **Ausgangspunkt festhalten.** Auf Martins Test-iPad vor dem Update **Läuft hier**, **Veröffentlicht**, **GitHub · main**, **Offline-Betrieb** sowie lokale und bestätigte Gartenrevision notieren. Safari und installierte PWA getrennt erfassen. Bei abweichenden Ständen zuerst den laufenden Kanal, den letzten erfolgreichen Workflow und die [Versionsdatei](https://marqqin.github.io/Garten/test/version.json) vergleichen.
2. **Zwei Builds isoliert testen.** Aus zwei Git-Ständen mit `node build.mjs <neues-Verzeichnis> <Commit>` je einen Build erzeugen. Nacheinander unter derselben lokalen Testadresse mit dem Pfad `/Garten/test/` ausliefern. Temporäres Browserprofil, Testdaten und simulierte GitHub-Antworten verwenden. Der normale Entwicklungsserver aktiviert keinen Service Worker. Im Workflow die Übergabe des geprüften Commits an Build und Deployment kontrollieren.
3. **Fehler gezielt auslösen.** Vor dem Wechsel den Download einer WAV-Datei unterbrechen und separat eine fehlerhafte Prüfsumme simulieren. Die alte Version soll offline startfähig bleiben. Nach Netzrückkehr muss die vollständige Version verfügbar werden. Prüfen, dass das Update bei einer laufenden Geste oder ausstehender lokaler Speicherung wartet.
4. **Wechsel belegen.** Nach **Aktualisieren** müssen Startseite, Skripte, Audiodateien und aktiver Service Worker zum selben Commit gehören. App schliessen, offline neu öffnen, Garten und offene Sicherungen kontrollieren. Festhalten, an welchem Schritt eine Abweichung reproduzierbar ist. Weder Website-Daten noch den echten Garten löschen.
5. **Auf dem Gerät nachvollziehen.** Die reguläre Aktualisierung in der installierten Test-PWA prüfen. Anschliessend den [Bedienungstest](KONZEPT.md#beurteilung-am-ipad) durchführen. Die Fehlerexperimente bleiben im isolierten Profil.

### Automatisierter Versionswechsel

`tests/update.test.mjs` baut aus dem Arbeitsstand zwei Builds mit verschiedenen Commits und wechselt in Chrome unter `/Garten/test/` vom einen zum anderen. Geprüft werden Netzabbruch und falsche Prüfsumme beim WAV-Download, Offline-Neustart mit alter und neuer Version, die Sperre bei laufender Geste und ausstehender Speicherung sowie der Erhalt von Spielstand und offener Sicherung. Profil, Garten und GitHub-Antworten sind isoliert. WebKit und das iPad deckt der Test nicht ab.

Bis 2.10.1 kann **Aktualisieren** gesperrt bleiben, wenn das Update während einer Geste ohne Speicherung bereit wird, etwa beim Schwenken. **GitHub prüfen** gibt den Button dort wieder frei. Ab 2.11.0 meldet `putDown()` in `garten.js` jedes Gestenende mit `garden-gesture-end`, und `pwa.js` berechnet den Buttonzustand neu.

## Offline und Updates

Ab 2.20.1 enthält das Manifest zusätzlich `icon-android-512.png` mit `purpose: maskable`. Android füllt damit den ganzen Kreis, iPadOS verwendet weiterhin `icon-180.png`. Vorlage ist `garten-icon-android.svg`. Geschenk-Tags ohne diese Datei werden unverändert gebaut.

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
