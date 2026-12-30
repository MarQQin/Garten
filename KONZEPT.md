# Garten · Spielkonzept und aktueller Stand

[Garten Test](https://marqqin.github.io/Garten/test/) · Version **2.19.0** · Schema **18**

Ein persönliches Geschenk für einen Biologen und Ornithologen. Auf einem einzigen iPad entsteht mit der Zeit ein eigener kleiner Garten. Der schönste Test für das Spiel ist, ob man eine frisch gegossene Pflanze gleich noch einmal giessen möchte.

## Was feststeht

- Kein Zeitdruck, keine Punkte, Aufgaben, Stufen, Belohnungsserien oder Warnungen wegen versäumter Pflege. Auch nach Wochen bleibt der Garten ein schöner Ort.
- Die Freude liegt im Berühren, Giessen, Schneiden, Pflanzen und Beobachten. Man darf auch einfach zuschauen.
- Pflanzen sollen glaubwürdig aussehen. Wenige gut beobachtete Merkmale reichen. Kein Bestimmungsbuch, keine detaillierte physiologische Simulation.
- Eigene zweidimensionale Linienillustrationen. Der Zen-Garten aus Plants vs. Zombies dient als Referenz für die ruhige Pflege. Gestaltung, Pflanzen und Bedienung entstehen eigenständig.
- Die persönliche Entwicklung des Gartens muss Updates, Neustarts und einen Wechsel des Code-Repos überstehen. Dafür braucht es eine lokale Kopie, eine externe Versionsgeschichte und einen erprobten Rückweg.

## Was heute spielbar ist

Der Garten beginnt mit einem leeren, organisch geformten Beet. Im Vordergrund liegen eine Samentüte, ein Futterschälchen, eine kleine Schaufel, eine Schere und die Giesskanne. Warme Linien, leichte Unregelmässigkeiten und eine feine Papierstruktur prägen die Ansicht. Ausgangspunkt ist das iPad im Querformat. Die Werkzeuge bleiben beim Zoomen erreichbar. Seit 2.15.1 sind sie halb so gross, damit sie vor allem nachts weniger stören. Ihre Trefferflächen bleiben fingergross.

| Handlung | Bedienung in 2.17.0 |
| --- | --- |
| Säen | Tüte antippen. Im zweireihigen Menü eine Sorte anfassen, ins Beet ziehen, bei gültiger Vorschau loslassen. Alternativ Sorte und Ziel nacheinander antippen. Die Auswahl gilt für eine erfolgreiche Platzierung. |
| Füttern | Einen gestreiften Sonnenblumenkern aus dem Schälchen neben der Samentüte ins Beet ziehen oder Schälchen und Ziel nacheinander antippen. Mit freier Hand lässt sich der lose Kern verschieben. Ausserhalb des Beets oder bei Abbruch bleibt er am alten Platz. |
| Platz finden | Kein Raster. Die Vorschau zeigt einen Keimling oder bei gesperrter Stelle ein Kreuz. Pflanzen beanspruchen je nach Art verschieden viel Platz. Bestehende Pflanzen lassen sich ausgraben, Verschieben ist offen. |
| Giessen | Kanne antippen. Ein kurzer Tipp ins Beet gibt einen Guss. Gedrückt halten für fortlaufendes Giessen und zum Verteilen über das Beet ziehen. Loslassen oder ein zweiter Finger stoppt den Wasserfluss. Bereits verteiltes Wasser bleibt erhalten. Erneutes Antippen der Kanne oder Werkzeugwechsel beendet den Modus. |
| Keimen | Samen können vorab bedeckt werden. Ein ausreichender erster Guss übernimmt das Bedecken und startet die Keimung. Basilikum und Walderdbeere beginnen als Jungpflanzen. |
| Schneiden | Schere direkt ziehen. Die Werkzeugspitze liegt bei Touch 48 SVG-Einheiten oberhalb des Fingers. Nur das aktuelle Ziel leuchtet. Loslassen schneidet. Die Schaufel entfernt eine ganze Pflanze an ihrer Basis. |
| Rückgängig | Eine lokale Rücknahme für den letzten Schnitt oder das Ausgraben, solange der Pfeil sichtbar ist. Kein dauerhafter Verlauf. Aussaat und Ernte können die Rücknahme verwerfen. |
| Beobachten | Mit freier Hand reife Erdbeeren pflücken oder eine Mimose berühren. Zwei Finger zoomen und schwenken, am Desktop geht auch das Mausrad. Durch Ziehen im Himmel mehr vom Firmament zeigen. |
| Ton | Lautsprecher antippen. Nach der Rückkehr in die App kann die erste Berührung stumm bleiben. |
| Wartung | Uhr → ⋯ → **Wartung**. Der Dialog zeigt den Speicherstatus in Alltagssprache und bietet bei Bedarf eine Aktualisierung an. **Debug-Informationen** öffnet die technischen Einstellungen für Ort, Versionsvergleich, Tonzustand, Sicherung und Wiederherstellung. |

## Pflanzen

Die Tabelle gilt für alle Pflanzen ab Schema 16. Die Keimzeit beginnt beim Angiessen. Die Wachstumszeit des Haupttriebs bis zur vollen Grösse oder zur ersten offenen Blüte beginnt mit der Keimung.

| Art und interne Kennung | Start | Erkennungsmerkmale und Pflege |
| --- | --- | --- |
| Basilikum · `basilikum` | Jungpflanze | Erste weisse Blüten nach 72–84 h Pflanzenzeit. Gegenständige Blattpaare und verzweigte Triebe. Blätter, Spitzen, Zweige, Stiele und Blütenstände schneiden. |
| Kapuzinerkresse · `kapuzinerkresse` | 2 min 40 s | Schildblätter, Ranken, orange Blüten, Verblühen und dreiteilige Früchte. Blatt- und Blütenplätze erneuern sich. Abschneiden reifer Samenstände begünstigt neue Knospen. |
| Walderdbeere · `walderdbeere` | Jungpflanze | Dreiteilige Blätter, Ausläufer, weisse Blüten, reifende Beeren. Einzelne Blätter und Ausläufer wachsen nach. |
| Prunkwinde · `winde` | 3 min 20 s | Rankstab, zufällige Blütenfarbe, täglich neue Trompetenblüten. Abends verblühen sie. Verblühtes oder den Leittrieb schneiden. Wächst ohne Verzweigung weiter. |
| Sonnenblume · `sonnenblume` | 4 min 40 s | Blütenkorb nach 30 h. Nach dem Köpfen bleiben untere Blätter und es wächst ein seitlicher Ersatztrieb. |
| Klatschmohn · `klatschmohn` | 3 min | Erste Blüte nach 17 h. Versetzte Stiele, nickende Knospen, rote Blüten mit dunkler Mitte, Samenkapseln. |
| Mimose · `mimose` | 4 min | Erste Blüte nach 19 h. Bei Berührung klappen die Fiedern für etwa zwölf reale Sekunden zusammen. |
| Farn · `farn` | 6 min 40 s | Sporen, erster voller Wedel nach 9 h. Einzelne Wedel lassen sich entfernen. |
| Schafgarbe · `schafgarbe` | 3 min 20 s | Erster Blütenstand nach 21 h. Gefiedertes Laub, flache helle Blütenstände, erneute Blüte. |
| Feld-Thymian · `feldthymian` | 4 min | Erste Blüte nach 15 h. Niedriger ausladender Wuchs, kleine violettrosa Blütenstände, erneute Blüte. |
| Hornklee · `hornklee` | 3 min 20 s | Ab 2.16.0. Erste Blüte nach 14 h. Niedriger Wuchs, fünfzählige Blätter, rötliche Knospen, gelbe Schmetterlingsblüten in Dolden. Gespreizte Hülsen wie ein Vogelfuss, danach erneute Blüte. |
| Kornblume · `kornblume` | 3 min | Ab 2.16.0. Erste Blüte nach 18 h. Schmale graugrüne Blätter, geschuppter Hüllkelch, blaue gezähnte Randblüten, violette Mitte. Nach 48 h strohfarbener Samenstand bis zum Schnitt. |
| Lein · `lein` | 2 min 40 s | Ab 2.17.0. Erste Blüte nach 16 h. Schlanke Stiele mit schmalen Blättern, lockerer Blütenstand mit hellblauen, fein geaderten Blüten, nickenden Knospen und jungen Kapseln. Nach 42 h strohfarbene Kapseln bis zum Schnitt. Dass jede Blüte nur einen Vormittag hält, ist nicht umgesetzt. |

Die neun Arten ab der Sonnenblume werden triebweise geschnitten. Es gibt kein Sameninventar und keine automatische Selbstaussaat. Die Illustrationen sollen in der Übersicht erkennbar bleiben und in der Nahansicht zum Beobachten einladen.

Bei rund zehn Minuten Pflege und anschliessend 24 Stunden geschlossener App holt das Spiel pro Rückkehr höchstens zwölf Stunden nach. Gezählt ab der Aussaat an Tag 0, ist der erste Farnwedel an Tag 1 voll entwickelt. Thymian, Mohn, Mimose, Schafgarbe, Hornklee, Kornblume und Lein blühen an Tag 2, Sonnenblume an Tag 3 und Basilikum an Tag 6–7. Ein kurzer Besuch etwa in der Mitte der Pause lässt bis zum nächsten regulären Besuch fast 24 Stunden Pflanzenzeit verstreichen.

## Topfgarten für das Handy

Seit 2.18.0 als eigene App unter [Topfgarten](https://marqqin.github.io/Garten/topf/). Zwei Töpfe stehen auf einer Ablage vor dem Fenster, ab 2.19.0 davor eine flache Schale. Pro Gefäss wächst eine Pflanze. Im Querformat steht die Schale rechts neben den Töpfen. Wachstum, Wasser und Schnitt sind gleich wie im Beet.

- **Säen:** Tüte antippen, dann einen leuchtenden freien Topf antippen, oder die Tüte in den Topf ziehen. Ab 2.18.1 zoomen und schwenken zwei Finger, vergrössert verschiebt auch ein Finger mit freier Hand das Bild.
- **Bonuspflanze:** Lavendel gibt es nur hier. Keimt in 3 min 20 s, erste Blüte nach 16 h, blüht nach dem Schnitt erneut.
- **Dekore:** Ab 2.20.0 gibt es für jedes Gefäss 55 Dekore und das ursprüngliche Aussehen. Das Topfsymbol bei den Werkzeugen oder Antippen der Topfwand mit freier Hand öffnet die Auswahl. Vorbilder sind Fayencen aus Moustiers, Vasen aus Anduze, marmorierte Ware aus Apt, Jaspé aus Vallauris und die Zikaden aus Aubagne, dazu geometrische, grafische und wilde Muster. Die drei Drachen winden sich nur um die Schale, die Töpfe tragen passende Schuppen. Die Wahl gilt auf diesem Gerät und steht weder im Spielstand noch im JSON-Export.
- **Tiere:** Nur der Hauhechel-Bläuling. Er kommt von Zeit zu Zeit, am liebsten zu Hornklee und Lavendel. Ohne Nektarblüten landet er auf der Erde. Er schläft hier nie.
- **Licht:** Immer Tag, ohne Himmelsregler. Die Prunkwinde schliesst ihre Blüten trotzdem abends nach der Gerätezeit.
- **Ton:** Beim Pflücken einer reifen Erdbeere knuspert es mit der Knabberaufnahme der Rötelmaus.
- **Speicherung:** Nur auf dem Gerät. Wer die App oder ihre Daten löscht, verliert die Pflanzen. Das ist so entschieden.

## Wasser, Zeit und Licht

Beim Dauergiessen läuft der Abschnitt 4,8–9,0 s aus [Watering Plants von Ultra-Edward](https://freesound.org/people/Ultra-Edward/sounds/839096/) (CC0, HQ-MP3) als lokale Schleife in `giessen.wav`. Die Aufnahme endet beim Loslassen ohne Blende.

Die Schere spielt bei einem gültigen Schnitt die ersten 600 ms von [Pruning shears von Sadiquecat](https://freesound.org/people/Sadiquecat/sounds/789033/) ab. Die Schaufel behält ihr bisheriges Geräusch.

- Ein gezielter Guss pro Pflanze und Spieltag ist das Pflegeziel. Ein Guss kann benachbarte Wurzeln erreichen. Der sichtbare Fleck, die Bodenfeuchte und die Wasserreserve der Pflanze sind getrennt. Die Erde kann schon hell sein, während die Pflanze noch aufrecht steht.
- Bei voller Reserve bleiben nach dem Austrocknen etwa 24 Spielstunden bis zum Welken. Dann sinkt die Blattspannung über sechs Stunden. Nach dem Giessen richten sich die Blätter in ungefähr einer Spielminute auf. Trockenheit bremst das Wachstum, die Pflanze stirbt nicht. Wetter und automatischer Regen sind offen.
- Pflanzenzeit läuft vorwärts. Pro Zeitberechnung werden höchstens zwölf Stunden Wachstum nachgeholt. Eine zurückgestellte Geräteuhr erzeugt keine doppelte Alterung. Die erste ungesehene Blüte wird nach artspezifischen Regeln geschützt.
- Der Pflanzenkalender für die Winde folgt bei 1× auch längeren Zeitabständen. Im Debug-Modus gibt es 1×, 10×, 100×, 1000× und 10000×. Beim Verlassen des Vordergrunds wird auf 1× zurückgeschaltet.
- Der Himmel blickt nach Süden, Osten links und Westen rechts. Voreinstellung ist Cham ZG, Schweiz (47.2026° N, 8.44803° E). Ort und Sternbildlinien lassen sich ändern. Sonne, Mond, Planeten, Sterne, Dämmerung und sichtbare Nachtbeleuchtung folgen der Himmelszeit. Ab 2.10.1 zeigt der Uhrknopf im Garten nur das Symbol. Der Regler hält die gewählte Himmelszeit bis zu ±24 Stunden von der Gerätezeit entfernt fest. Das Pausensymbol zeigt den Zustand. **Jetzt** oder drei Stunden seit dem letzten Verstellen führen zurück zur Gerätezeit, auch bei der Rückkehr nach einer Pause. Licht und Himmelsregler beeinflussen weder Pflanzen noch Bewässerung.

## Rötelmaus

Es liegt höchstens ein Futterkern im Beet. Er bleibt bei einem erfolglosen Besuch liegen und verschwindet beim Neuladen. Er keimt nicht und verbraucht kein Saatgut. Wenn die Maus gerade unterwegs ist, kann sie den Kern beim nächsten Besuch entdecken. Bei sichtbarem Eingang oder Kern beginnt nach 6–12 Sekunden ein neuer Besuch. Mit 75 % Wahrscheinlichkeit versucht die Maus, einen freien Weg zum Kern zu finden. Sie trägt ihn zurück und knabbert bevorzugt unter einem Blatt am Weg. Wird der Kern vorher verschoben, sucht sie beim nächsten Besuch erneut. Zum Beobachten genügen Mausrad und Zwei-Finger-Zoom.

Am Durchlass raschelt [trockenes Gras von TheSupremeMuffinPooter](https://freesound.org/people/TheSupremeMuffinPooter/sounds/525268/) (5,07–5,86 s). Beim Laufen wechseln drei weitere Ausschnitte aus dieser Aufnahme mit drei Ausschnitten aus [Rustling grass von Wigglesworth](https://freesound.org/people/Wigglesworth/sounds/767220/) und [LeavesRustling01 von falcospizaetus](https://freesound.org/people/falcospizaetus/sounds/489925/). Die letzten drei Varianten sind jeweils von der Auswahl ausgeschlossen. In Deckung raschelt häufiger Gras, bei der Flucht klingt die Bewegung schneller und lauter. Die vier Knabberfolgen stammen aus [Mouse eating cracker von Jon285](https://freesound.org/people/Jon285/sounds/75166/) (4,55–8,30 s). Alle Aufnahmen einschliesslich der Schere stammen von Freesound (CC0, HQ-MP3) und liegen als WAV im Offline-Paket. Die Maus bleibt beim Spulen und in Standbildern stumm.

Die Rötelmaus erscheint selbständig am linken Beetrand. Sie schaut kurz hervor, sucht einen Samen oder erkundet das Beet. Die Wegwahl berücksichtigt Pflanzenbasen und die Lage unterer Blätter. Auch leere Beete sind besuchbar. Nahe Güsse lassen die Maus innehalten oder flüchten. Die Besuche und der dekorative Samen sind flüchtig.

Die [lokale Vorschau](http://localhost:5173/?maus=1) bietet freie Besuche und Erkundungsgänge. **Nächster** wählt einen neuen Weg. Die beiden festen Szenen lassen sich für Vergleiche wiederholen. Der **Rundlauf** zeigt alle acht Laufrichtungen in 45°-Schritten. Unter **Standbilder und Zeichnung** wählen die Pfeile einzelne Ansichten. [Tiere.md](Tiere.md) enthält den ursprünglichen Entwurf.

## Goldlaufkäfer

Seit 2.12.0, in der Geschenkversion ab 2.14.3. *Carabus auratus* ist tagaktiv und flugunfähig. Er wohnt unter drei flachen Steinen am Saum, läuft kurze Strecken, hält an und tastet mit den Fühlern. Die Wege führen am Rand entlang und bevorzugen Blattdeckung. Beute zeigt das Spiel nicht.

- **Zeit:** Er kommt nur, wenn am Himmel die Sonne über dem Horizont steht. Massgeblich ist die an der Uhr eingestellte Himmelszeit, nicht die Uhrzeit des Geräts. Wer abends spielt, kann auf Tag stellen und ihn sehen. Ein laufender Besuch endet auch nach Sonnenuntergang normal.
- **Besuche:** Der erste beginnt nach 6–14 Sekunden mit einem sichtbaren Stein, weitere nach 50–140 Sekunden. In Einstellungen und Hintergrund ruht die Zeit.
- **Reaktionen:** Naher Guss, Graben und die Maus treiben ihn unter einen Stein. Bei grösserem Abstand und beim Schneiden hält er kurz inne. Er verändert weder Garten noch Spielstand.

Die [lokale Vorschau](http://localhost:5173/?tier=kaefer) zeigt freie Besuche, feste Läufe, Zeitlupe und Standbilder.

## Hauhechel-Bläuling

Seit 2.13.0, in der Geschenkversion ab 2.14.3. *Polyommatus icarus* erscheint als blaues Männchen oder braunes Weibchen. Er trinkt an offenen Blüten, reibt die Hinterflügel und sonnt sich mit offenen Flügeln.

- **Blüten:** Bevorzugt Hornklee (ab 2.16.0), Feld-Thymian und Schafgarbe, seltener Kornblume und Sonnenblume. Hornklee ist eine wichtige Futterpflanze seiner Raupen. Eine Eiablage ist nicht umgesetzt. Gänseblümchen am Saum besucht er auch bei leerem Beet.
- **Zeit:** Massgeblich ist die eingestellte Himmelszeit. Am Tag beginnt der erste Besuch nach 9–18 Sekunden, weitere folgen nach 45–125 Sekunden. Bei tiefer Sonne fliegt er heim. Nachts schläft er kopfunter an einem Grashalm am rechten Saum, am Morgen sonnt er sich und fliegt los.
- **Reaktionen:** Giessen, Schneiden und Graben in der Nähe lassen ihn auffliegen. Er sucht eine entferntere Blüte oder verlässt nach mehreren Störungen den Garten. Verschwindet sein Ziel, fliegt er woandershin. Er verändert weder Garten noch Spielstand.

Die [lokale Vorschau](http://localhost:5173/?tier=blaeuling) zeigt freie Besuche, feste Szenen, Zeitlupe und Standbilder. Ihr Thymian gehört nicht zum Garten.

## Feldhase

Seit 2.14.0, in der Geschenkversion ab 2.14.3. *Lepus europaeus* grast in den Wiesenecken links und rechts hinter dem Beet. Mit Körperlänge 64 ist er bewusst viel kleiner als in Wirklichkeit und wirkt dadurch weiter entfernt.

- **Zeit:** Massgeblich ist die eingestellte Himmelszeit. Er kommt in Dämmerung und Nacht, zuerst nach 8–16 Sekunden, später nach 40–110 Sekunden. Wird es hell, beendet er den Besuch ruhig.
- **Besuch:** Er hoppelt vom Bildrand herein, frisst, lauscht, richtet sich auf, dreht um und hoppelt wieder hinaus, manchmal hinter dem Beet hindurch. Er frisst nur Wiesengras.
- **Reaktionen:** Bei Giessen, Schneiden oder Graben in mittlerer Entfernung drückt er sich mit angelegten Ohren flach. Bei einer weiteren Störung kurz darauf oder in unmittelbarer Nähe flieht er, teils mit einem Haken. Danach bleibt er mindestens 70 Sekunden weg. Er verändert weder Garten noch Spielstand.

Die [lokale Vorschau](http://localhost:5173/?tier=hase) zeigt freie Besuche, feste Szenen, Zeitlupe und Standbilder.

## Kleiner Leuchtkäfer

Seit 2.15.0, in der Geschenkversion ab 2.16.0. *Lamprohiza splendidula* leuchtet gelbgrün und ruhig, ohne Blinken. Die flügellosen Weibchen sitzen im Randgras, die Männchen fliegen langsam über das Beet.

- **Zeit:** Massgeblich ist die eingestellte Himmelszeit. Ab Sonnenhöhe −6° gehen die Weibchen nacheinander an. Eines leuchtet bis kurz vor der Morgendämmerung, die anderen erlöschen vor Mitternacht. Männchen beginnen ihre Flüge nur vor Mitternacht.
- **Jahreszeit:** Das ganze Jahr ein Weibchen und 1–2 Männchen, mit 60–150 Sekunden Pause zwischen den Flügen. Im Juni und Juli 2–3 Weibchen und 4–6 Männchen mit 15–45 Sekunden Pause. In der zweiten Maihälfte nimmt die Zahl zu, in der ersten Augusthälfte ab. In der Natur leuchten sie nur wenige Wochen. Die ganzjährige Fassung ist eine bewusste Entscheidung, weil der Himmelsregler nur ±24 Stunden reicht.
- **Verdeckung:** Hinter Blättern und Blüten verschwindet der Lichtpunkt, ein schwacher Schein bleibt. Dünne Stiele und das Randgras verdecken nichts.
- **Reaktionen:** Bei nahem Giessen, Schneiden oder Graben löscht ein Weibchen das Licht für 20–40 Sekunden. Männchen drehen ab.
- **Begegnung:** Bei etwa jedem achten Besuch landet ein Männchen neben einem leuchtenden Weibchen. Nach 9–15 Sekunden erlischt erst sein Licht, dann ihres. Sie bleibt in dieser Nacht dunkel, bis die App neu startet. Leuchtkäfer verändern weder Garten noch Spielstand.

Die [lokale Vorschau](http://localhost:5173/?tier=leuchtkaefer) zeigt freie Besuche, Begegnung, drei Lichtstimmungen und Standbilder. Die Körperzeichnung ist noch nicht mit Fotos verglichen.

[AGENTS.md](AGENTS.md) beschreibt die Arbeitsweise im nächsten Chat. [DEPLOYMENT.md](DEPLOYMENT.md) enthält die technische Übersicht, Startbefehle, Testwege, Datensicherung und Freigabe.

## Beurteilung am iPad

Martin hat 2.11.0 auf seinem Test-iPad erfolgreich geprüft und 2.11.1 mit der Tonkorrektur kurz getestet. 2.14.3 mit den drei neuen Tieren hat er nach einem Test auf dem iPad freigegeben. 2.16.0 mit Leuchtkäfern, kleineren Werkzeugen, Hornklee und Kornblume hat er freigegeben, einzelne Ergebnisse am iPad sind nicht dokumentiert. 2.17.0 mit Lein hat er ebenfalls freigegeben, auch hier ohne dokumentierte Einzelergebnisse. Für weitere Abnahmen zuerst den [Versionswechsel](DEPLOYMENT.md#deployment-stabilisieren) prüfen. Dann im Querformat die folgenden Aufgaben möglichst ohne Hinweise versuchen. Für verändernde Versuche einen Testgarten verwenden. Den vorhandenen Garten erhalten.

| Aufgabe | Worauf achten? |
| --- | --- |
| Eine Sonnenblume säen und der Maus einen Kern hinlegen | Sind Tüte und Schälchen unterscheidbar? Bleibt das Ziel über dem Finger sichtbar? Lässt sich der Kern versetzen, ohne eine Pflanze zu setzen? |
| Sonnenblume, Kapuzinerkresse und Farn nach 15–30 Minuten und am nächsten Tag wieder ansehen | Sind die Keimlinge unterscheidbar? Fallen neue Blätter und der Farnwedel in der Beetübersicht auf? |
| Hornklee, Kornblume und Lein säen, später Hornklee schneiden | Sind alle 13 Tüten lesbar und gut zu treffen? Lässt sich ein einzelner niedriger Trieb schneiden? Ist Hornklee neben Thymian erkennbar? Unterscheiden sich Lein und Kornblume in der Übersicht? |
| Jedes Werkzeug mit dem Finger aufnehmen | Trifft man die kleineren Werkzeuge beim ersten Versuch? |
| Kurz giessen, dann halten und über das Beet ziehen | Ist die Wirkung verständlich? Stoppen Wasser und Ton beim Loslassen und beim zweiten Finger? |
| Während eines Besuchs zoomen und schwenken | Bleibt die Maus gut zu verfolgen? Reagiert sie nur auf die Gartenhandlung? Ist die Lautstärke auch nach mehreren Besuchen angenehm? |
| Abends oder mit der Uhr auf Nacht den Leuchtkäfern zuschauen, daneben giessen | Fallen die Lichter auch bei geringer Bildschirmhelligkeit auf? Läuft der Flug mit Hase und Maus flüssig? Ist das Verlöschen als Reaktion verständlich? |
| Einen Trieb schneiden und den Schnitt rückgängig machen | Ist der markierte Trieb der erwartete? Ist Rückgängig leicht zu finden? |
| Die App nach einer Änderung schliessen und offline öffnen | Sind Garten und Schnittzustand wiedererkennbar? Ist klar, was lokal gespeichert und was bereits gesichert ist? |

Je Versuch Gerät, iPadOS, Safari oder Home-Bildschirm, **Läuft hier**, Aufgabe, beobachtete Hürde und nötige Hilfestellung festhalten. Datenverlust oder blockierte Bedienung zuerst behandeln. Als Langzeitfrage bleibt, wie einladend der Garten nach drei Wochen Abwesenheit wirkt.
