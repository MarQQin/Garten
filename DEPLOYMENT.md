# Garten lokal und auf Pages

## Entwicklung

Mit Node.js 24 und Git im Projektordner `node dev.mjs` starten.
[localhost:5173](http://localhost:5173/) liefert die aktuellen Arbeitsdateien ohne Cache.
Nach Änderungen die Seite neu laden. Zum Beenden im Terminal Strg+C drücken.
Die Anwendung benötigt keine npm-Pakete.

Der Browser trennt Spielstände nach Ursprung. Eine direkt geöffnete HTML-Datei,
localhost und GitHub Pages greifen auf unterschiedliche lokale Speicher zu.
Auch `127.0.0.1` und `localhost` sind unterschiedliche Ursprünge.
Der Instanzwechsel im lokalen Zahnrad ändert nur den lokalen Speicherplatz.

## Veröffentlichung

Ein Push auf `main` baut die [Testversion](https://marqqin.github.io/Garten/test/).
Die [Geschenkversion](https://marqqin.github.io/Garten/) bleibt bis zur ersten
Freigabe eine Hinweisseite. Jede Veröffentlichung enthält beide Pfade.
Die Builds legen die jeweilige Instanz fest. Ein URL-Parameter kann sie nicht ändern.

Zur Freigabe die Versionsnummer in `index.html` vor dem Test erhöhen.
Erst nach erfolgreichem Test den geprüften Commit auf main mit
`vMAJOR.MINOR.PATCH` markieren und nur dieses Tag pushen.
Die Nummer muss zu `app-version` passen. Der Build verwendet das höchste
vollständige Versionstag in der Historie von main.
Für eine Korrektur eine neue, höhere Version veröffentlichen.

`node build.mjs dist` baut lokal aus dem Git-Verlauf bis HEAD.
Das Zielverzeichnis muss neu sein. Der Workflow veröffentlicht nur die in
`app-files.json` genannten App-Dateien, die Versionsinformationen und gegebenenfalls
die Hinweisseite. Nach dem Deployment im Zahnrad mit **GitHub prüfen** den
laufenden Commit mit dem veröffentlichten Stand und main vergleichen.
Bei lokaler Entwicklung dient die Testversion als Vergleich.

Die Versionsabfrage schreibt keine Gartendaten. Der Spielstand liegt bisher
ausschliesslich in IndexedDB.
