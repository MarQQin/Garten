# Tiere im Garten

Ursprünglicher Entwurf vom 21.12.2026 auf Basis von 2.5.1 · aktualisiert am 22.12.2026

**Stand 2.16.0** · Die Rötelmaus ist in [Garten Test](https://marqqin.github.io/Garten/test/) und in der [Geschenkversion](https://marqqin.github.io/Garten/) enthalten. Die Abschnitte unten enthalten auch frühere Vorschläge. Das umgesetzte Verhalten steht in [KONZEPT.md](KONZEPT.md#rötelmaus). Martin hat 2.11.0 auf seinem Test-iPad abgenommen. Einzelergebnisse zur Maus sind nicht dokumentiert.

## 1. Die erste Begegnung

Beim Giessen der Walderdbeere bewegt sich am linken Beetrand ein einzelner Grashalm. Eine stumpfe Nase taucht unter einer Wurzel auf. Die Maus schnuppert, zieht sich kurz zurück und erscheint etwas weiter vorn wieder. Jetzt ist der rotbraune Rücken zu sehen. Zwei schnelle Schritte, eine Pause. Sie nimmt einen Samen auf, setzt sich in den Schutz eines Blatts und dreht ihn mit den Vorderpfoten. Als die nächste Portion Wasser neben ihr auf die Erde prasselt, hält sie inne. Dann huscht sie unter die Wurzel. Ein Halm schwingt nach.

Die ganze kleine Szene funktioniert auch, wenn der Spieler nichts tut. Der schönste Moment ist der, in dem man das Giessen kurz unterbricht, um zuzuschauen.

**Gestaltungsregel:** Der Garten bleibt jederzeit bedienbar. Kein Hinweis auf einen Besuch, kein automatischer Kameraschwenk, kein Fütterungsauftrag. Die Maus frisst weder Saatgut aus dem Inventar noch die Ernte des Spielers. Es gibt keine Schäden, keine Verletzungen, keine Belohnung für häufiges Anlocken.

## 2. Welche Tiere später dazukommen

| Besucher | Was der Garten anbieten muss | Woran man ihn erkennt | Mögliche Begegnung |
|---|---|---|---|
| Rötelmaus | Dichter Saum, geschützter Durchlass, Samen | Bodennahes Huschen, abruptes Innehalten, rotbrauner Rücken | Ein Halm bewegt sich, dann schaut sie heraus. |
| Hausrotschwanz | Freie Sicht von einem Stab oder Stein auf offenen Boden | Aufrechte Haltung, Knicksen und zitternder rostroter Schwanz | Von einer Warte zum Boden fliegen, ein Insekt aufnehmen und zurückkehren. |
| Igel | Bodendurchlass am Rand, Laub unter einem Strauch, flache Wasserstelle | Bewegliche Nase, hörbares Rascheln, bedächtiger Gang | In der Dämmerung aus dem Laub kommen und trinken. Im Winter die Ruhezeit berücksichtigen. |
| Zebraspringspinne | Besonnte Steinfläche und Fugen | Kurze Wege, präzises Zuwenden, Sprung | Am Stein einer Bewegung folgen. Gut für die Nahansicht. |
| Hummel, Schwebfliege | Blühende Pflanzen mit erreichbaren Blüten | Landen und Abstützen bzw. Schweben und abrupter Ortswechsel | Dieselbe Blüte auf arttypisch verschiedene Weise besuchen. |
| Hermelin | Durchgehender Rand und ein zweiter Ausgang | Langer, schlanker Körper und schwarze Schwanzspitze | Selten kurz aufrichten und weiterziehen. Keine Jagdszene. |

Zunächst nur die Maus umsetzen. Für den zweiten Besucher würde ich den Hausrotschwanz wählen. Er nutzt den Raum über den Pflanzen und ist für den beschenkten Ornithologen besonders interessant. Gemeinsame Infrastruktur erst dann herauslösen, wenn zwei Arten sie tatsächlich brauchen.

## 3. Die Rötelmaus als Figur

Die Rötelmaus (*Clethrionomys glareolus*, auch *Myodes glareolus*) lebt unter anderem an vegetationsreichen Waldrändern und in Hecken. Sie ist ganzjährig aktiv, mit Aktivitäts- und Ruhephasen am Tag und in der Nacht. Die Wege können dicht an der Oberfläche in der Krautschicht verlaufen. Samen, Früchte und Pflanzenteile gehören zum Nahrungsspektrum.

Das prägt die Szene. Der bevorzugte Weg führt am bewachsenen Rand entlang. Eine freie Stelle wird kurz überquert. Ein nacktes Beet bleibt durch den dauerhaft vorhandenen Saum besuchbar. Es braucht weder eine reife Sonnenblume noch eine bestimmte Tageszeit.

### Zeichenvorlage

- Kompakter Rumpf, gewölbter Rücken, kurzer Hals und relativ stumpfe Schnauze. Kleine gerundete Ohren ragen aus dem Fell. Das dunkle Auge sitzt seitlich.
- Rücken warm rostbraun, Flanken graubraun, Bauch hell grauweiss. Die Farbflächen mit wenigen kurzen Strichen an den Übergängen verzahnen.
- Der behaarte Schwanz ist deutlich kürzer als Kopf und Rumpf zusammen. Als Zeichenmass zunächst gut die halbe Kopf-Rumpf-Länge ansetzen. Er bleibt in der Bewegung überwiegend bodennah.
- Kurze Beine, kleine helle Pfoten. In Ruhe verschwinden die hinteren Füsse teilweise im Fell. Beim Knabbern müssen beide Vorderpfoten lesbar sein.
- Keine übergrossen Ohren, lange spitze Hausmausnase, menschliche Mimik oder aufrechte Begrüssung. Aufmerksamkeit durch Haltung, Kopf und Pausen ausdrücken.

Vor der Reinzeichnung Seitenansicht und Dreiviertelansicht mit den Fotos im Schweizer Artporträt am Ende vergleichen. Zuerst die einfarbige Silhouette in tatsächlicher Spielgrösse beurteilen.

## 4. Was sich am Garten ändert

### Ein kleiner Lebensraum am Rand

Die vorhandene SVG-Welt misst 1200 × 850 Einheiten. Das Beet hat einen unregelmässigen Rand. Die genaue Kontur lässt sich mit der vorhandenen Funktion ground(x,y) bestimmen. Den ersten Durchlass am linken Rand ungefähr auf Höhe y = 410 suchen. Für jede Höhe von aussen nach innen die sichtbare Kante ermitteln und die folgenden Punkte relativ dazu setzen. Das vermeidet fest einbetonierte Bildschirmpositionen.

| Ort | Lage als erster Versuch | Zeichnung und Funktion |
|---|---|---|
| A · Unterschlupf | Am linken Rand, y ≈ 410 | Eine flache Wurzel über dunkler Laubstreu, davor drei Halme. Der Gang biegt dahinter ab. Kein schwarzes rundes Loch und kein Erdhaufen. |
| B · Beobachtungsplatz | Etwa 35 Einheiten weiter ins Beet, etwas tiefer im Bild | Lücke zwischen Halmen. Erst Nase und Auge, dann Kopf und Schulter sichtbar. |
| C · Fundstelle | 90–130 Einheiten von der Kante nach innen, y ≈ 465 | Kleine offene Bodenstelle mit einem gut erkennbaren Samen. Bei dichter Bepflanzung am Rand verschieben. |
| D · Fressplatz | Nahe der Kante, y ≈ 515 | Kleines Blattdach mit freier Sicht auf Kopf und Pfoten. Hier hält sich die Maus am längsten auf. |
| E · Zweiter Ausgang | Im Saum bei y ≈ 555 | Hinter trockenen Blättern führt ein verdeckter Weg zurück nach A. Kein sichtbares Versetzen. |

Die Wurzel liegt überwiegend ausserhalb der bepflanzbaren Erde. Keine neuen Sperrflächen, kein zusätzlicher Pflanzplatz, keine Verschiebung bestehender Pflanzen. Vor dem Festlegen der Seite am echten iPad prüfen, ob Werkzeuge, Kameraausschnitt oder grosse Pflanzen die Szene verdecken. Falls nötig die Anordnung spiegeln.

**Drei Wege reichen:** A–B–A für einen kurzen Blick, A–B–C–D–E für die längere Begegnung und B–D als gedeckter Weg ohne Fund. Alle Teilstrecken sind in beiden Richtungen begehbar. Die Rückkehr von E nach A darf vollständig im Schutz des Saums stattfinden.

### Bestehende Pflanzen einbeziehen

| Pflanze | Nutzen für die Szene |
|---|---|
| Farn, Walderdbeere | Überhängende Blätter bilden Deckung. Ein einzelner Wedel oder Blattstiel kann beim Durchschlüpfen nachgeben. |
| Feld-Thymian | Niedrige Deckung. Der Rücken bleibt darüber sichtbar. |
| Basilikum, Kapuzinerkresse | Im Schatten der unteren Blätter kann die Maus kurz sitzen. |
| Sonnenblume | Später kann am Fuss eines reifen Samenstands gelegentlich ein heruntergefallener Kern liegen. Die Art ist keine Voraussetzung für den Besuch. |
| Schafgarbe, Mohn, Winde | Stiele geben nur wenig Deckung. Eine hohe Blüte allein ist kein Versteck. |

Für den ersten Durchlauf genügt ein dekorativer Grassamen im Saum. Später anhand von Wuchsform, tatsächlich vorhandenen unteren Blättern und Abstand passende Zusatzplätze wählen. Beim Schneiden den betroffenen Platz neu bewerten. Eine sitzende Maus darf kurz sichtbar bleiben und dann weiterlaufen.

### Wegwahl bei dichtem Beet

Die Maus erhält eine Bodenposition zwischen den Pfoten. Für jeden Wegabschnitt zwei oder drei leicht gebogene Varianten testen. Feste Hindernisse wie ein Stein sperren den Weg. Blattflächen dürfen den Körper verdecken. Um dicke Stängel und Pflanzenbasen einen kleinen Bogen machen. Ein schmaler, stets vorhandener Korridor im äusseren Saum dient als Rückweg.

Bei gleich guten Zielen den kürzeren gedeckten Weg bevorzugen. Bei der Flucht die nächste erreichbare Deckung auf der vom Reiz abgewandten Seite wählen. Fehlt ein freier Weg zur Fundstelle, reicht ein kurzer Blick aus dem Eingang. Keine geradlinige Flucht quer durch das ganze Beet.

## 5. Verhalten und Zeit

Ein Individuum mit einem wiedererkennbaren Unterschlupf genügt. Seine Handlungen folgen einer kleinen Zustandsmaschine. Einen neuen Ablauf nur am Ende einer Handlung oder bei einem relevanten Reiz wählen. Das verhindert hektische Richtungswechsel.

| Zustand | Sichtbare Aktion | Testdauer | Nächste Entscheidung |
|---|---|---:|---|
| Verborgen | Im Saum ruhen, gelegentlich einen Halm bewegen | variabel | Ist der Rand ruhig und im Bild? |
| Hervorschauen | Nase, Auge, dann Vorderkörper vorschieben | 1–3 s | Zurückziehen oder herauskommen |
| Sichern | Bewegung stoppen, Kopf leicht anheben und wenden | 0,4–1,6 s | Nahen Reiz bewerten oder Ziel ansteuern |
| Huschen | In einem kurzen Lauf den nächsten Platz erreichen | 0,3–0,9 s | Anhalten und neu orientieren |
| Suchen | Schnauze senken, kleine Seitenschritte, schnuppern | 1–4 s | Weiterziehen oder Samen aufnehmen |
| Knabbern | Auf den Hinterfüssen sitzen, Kern mit den Pfoten drehen | 4–10 s | Putzen, weiterlaufen oder verschwinden |
| Putzen | Pfoten zum Gesicht, einmal über die Schnauze streichen | 1–3 s | Sichern oder zurückkehren |
| Rückzug | Zum nächsten Schutz laufen, Schwanz zuletzt einziehen | wegabhängig | In Deckung ruhen |

**Rhythmus für den ersten Test:** Beim ersten ruhigen Blick auf den Garten nach 8–15 Sekunden eine Begegnung ermöglichen. Danach 1–3 Minuten sichtbare Spielzeit zwischen Besuchen erproben. Manche Begegnungen dauern kaum drei Sekunden, andere etwa zwanzig. Beim ersten längeren Besuch den Fressplatz gut einsehbar wählen. Danach kurze und lange Folgen variieren. Die Maus soll gelegentlich schon beim Öffnen beschäftigt sein können.

Die Dauer einer Bewegung folgt realen Sekunden. Pflanzenzeitraffer verändert sie nicht. Die Himmelszeit beeinflusst Licht und später die Auswahl aktiver Arten. Das Drehrad spult die Maus weder zurück noch erzeugt es bei jedem Dreh einen neuen Besuch. Bei inaktiver App alle Abläufe pausieren. Beim Fortsetzen keine verpassten Begegnungen nachholen.

## 6. Was der Spieler tun kann

| Handlung | Antwort der Maus | Schutz der Gartenbedienung |
|---|---|---|
| Ruhig beobachten | Nach kurzem Sichern weiterfressen. | Keine Aktion erforderlich. |
| In der Ferne giessen | Ein Ohr oder der Kopf wendet sich kurz, oft keine Reaktion. | Wasser und Pflanzen funktionieren unverändert. |
| Direkt neben ihr giessen | Erstarren, bei weiteren nahen Güssen unter ein Blatt laufen. | Auftreffpunkt des Wassers auswerten. Die Maus blockiert den Strahl nie. |
| Schere in der Nähe benutzen | Beim Schnitt kurz aufmerken. Fällt die Deckung weg, sucht sie eine neue. | Gültiger Schnitt und Rückgängig bleiben vorrangig. |
| Mit zwei Fingern zoomen | Aus der Nähe Schnurrhaare und Pfoten beobachten. | Kamerabewegung allein löst keine Flucht aus. |
| Später einen losen Kern verschieben | Den Kern ablegen und abwarten. Die Maus kann ihn entdecken, vorbeilaufen oder in Deckung tragen. | Nur lose Fundstücke verwenden. Kein Verbrauch von Saatgut oder Ernte. |

### Reizmodell statt Flucht bei jeder Berührung

Als Abstandsmass dient eine Kopf-Rumpf-Länge L. Ausgangswerte für ein Wasserereignis sind unter 1 L Rückzug, 1–2,5 L Sichern, darüber meist keine Reaktion. Bei kurzen Einzelgeräuschen schwächer reagieren. Jeden Tipp ins Beet einmal bewerten und bei einer schnellen Folge nur bei deutlich kleinerem Abstand eskalieren. Erst nach einigen ruhigen Sekunden wieder normal suchen. Bei anhaltender Unruhe bleibt die Maus in Deckung.

Die Wirkung hängt vom Ort der Handlung in der Gartenwelt ab. Ein Finger über dem Bildschirm, das Öffnen der Einstellungen oder das Verschieben der Kamera sind keine Ereignisse in dieser Welt. Es gibt keinen gespeicherten Angst- oder Vertrauenswert.

### Nahansicht und Fundstücke

**Entscheidung zu Etappe 5:** 5b entfällt. Mausrad und Zwei-Finger-Zoom reichen zum Beobachten. 5c ist mit einem eigenen Schälchen für lose Sonnenblumenkerne umgesetzt. Die folgenden Überlegungen zur Zentrierung sind Teil des ursprünglichen Entwurfs.

Im ersten Versuch reicht der bestehende Zwei-Finger-Zoom. Wenn die Maus dabei häufig aus dem Ausschnitt läuft, anschliessend einen kurzen Tipp auf den sichtbaren Körper als sanftes Zentrieren erproben. Nur bei freier Hand, nach dem Loslassen und unterhalb der vorhandenen Bewegungsschwelle. Zweiter Finger, belegte Ernteziele oder verdeckte Körperteile schliessen den Treffer aus. Die Kamera bleibt nach dem Zentrieren stehen. Ein weiterer Tipp auf freie Fläche kann zur vorherigen Ansicht zurückführen.

Einen verschiebbaren Kern erst hinzufügen, wenn das Beobachten allein trägt. Zum Aufnehmen einen etwas grösseren unsichtbaren Touchbereich vorsehen. Ablage ausserhalb des Bodens bringt den Kern zurück. Bei Aufnahme wechselt derselbe Kern von der Bodengruppe an die Schnauze und dann zwischen die Pfoten. Er darf nie doppelt sichtbar sein. Bei Flucht kann die Maus ihn mitnehmen.

## 7. Grafik und Animation

### Aufbau im bestehenden SVG

Die Maus erhält eine eigene SVG-Gruppe in der Gartenwelt. Körperlänge als ersten Versuch 46–54 Welteinheiten plus Schwanz. Bei 1200 Einheiten Bildbreite sind das rund vier Prozent. Zum Vergleich eine kleinere Variante mit 38 Einheiten auf dem Zielgerät testen. Die Pfoten bleiben am selben Bodenpunkt, wenn der Kopf hochgeht.

| Von hinten nach vorn | Aufgabe |
|---|---|
| Boden, feuchte Erde, Laubschatten | Bestehende Bodenzeichnung behalten. Einen weichen, flachen Kontaktschatten unmittelbar unter die Pfoten legen. |
| Rückwand der Wurzel und hintere Halme | Dunkler Grund des Durchlasses. |
| Pflanzen und Maus nach Bodenhöhe | Eine weiter hinten sitzende Maus verschwindet hinter näheren Pflanzen. Die Sortierung folgt dem Fuss- bzw. Wurzelpunkt. |
| Vordere Wurzelkante und einzelne Halme | Verdecken die Maus am Eingang schrittweise, bis auch die Schwanzspitze verschwunden ist. |
| Licht, Tropfen und Werkzeuge | Die Maus erhält dieselbe Dämmerung wie das Beet. Bedienelemente bleiben frei. |

Bei der Wurzel eine lokale Schnittmaske für die verdeckte Gangseite verwenden. Vorn liegen zwei oder drei separat bewegliche Halme. Beim Rückzug verschwindet die Maus räumlich hinter der Kante. Für die übrigen Pflanzen genügt vorerst deren vorhandene Sortierung. Blattgruppen erst aufteilen, wenn die Maus beim Durchlaufen einer breiten Pflanze sichtbar von hinten nach vorn springt. Die Reihenfolge nur bei echtem Überschreiten ändern und nahe der Schwelle gegen Flackern stabilisieren.

### Zeichenarbeit

Zuerst drei Standbilder im tatsächlichen Garten beurteilen. Sie zeigen die Maus halb unter der Wurzel, seitlich im Lauf und beim Knabbern in Dreiviertelansicht. Erst wenn sie auch in der Übersicht erkennbar ist, die Animation zeichnen.

Die Figur besteht aus Schwanzkurve, abgewandten Beinen, Rumpf mit Bauchfläche, zugewandten Beinen, Kopf, Ohren, Auge, Nase und wenigen Schnurrhaaren. Warme dunkelbraune Kontur wie bei den Pflanzen. Als Probefarben Rücken #A35735, Flanke #8B7461, Bauch #D9CEB7 und Kontur #50382D im Tageslicht testen. Im Schatten muss sich das Gesicht noch vom Eingang lösen. Fellstriche und feine Zehen erst in der Nahansicht einblenden.

### Bewegung zeichnen

| Sequenz | Zeichnungen und Bewegung | Worauf achten |
|---|---|---|
| Warten | Flanke sehr leicht heben, kurze unregelmässige Schnupperfolgen, gelegentlich ein Ohr drehen. | Keine gleichmässig pulsierende Gesamtfigur. |
| Blick aus der Deckung | Hals vorstrecken, Gewicht nach vorne, ein Vorderfuss tritt vor. Bei Unsicherheit dieselbe Bewegung teilweise zurücknehmen. | Die Nase führt. Der Rumpf bleibt zunächst verdeckt. |
| Langsames Suchen | Vier bis sechs Kontaktposen mit versetzten Pfoten. Kopf seitlich versetzen, dann den Körper nachziehen. | Aufgesetzte Pfoten bleiben bis zum Abheben relativ zum Boden fest. |
| Schneller Lauf | Sechs bis acht gezeichnete Phasen für Strecken, Vorderpfotenkontakt, Nachziehen der Hinterbeine und Abstoss. | Phase aus zurückgelegter Strecke ableiten. Rückenform und Beinlage ändern sich gemeinsam. |
| Wenden | Zwei bis drei Zwischenposen über schräg vorn oder hinten. Kopf dreht zuerst, Hinterhand folgt. | Seitengrafik erst in der Zwischenpose spiegeln. Schwanz folgt verzögert der alten Bahn. |
| Fressen | Eigene Sitzpose. Erst Schnauze zum Kern, dann Vorderpfoten zusammenführen, Kopf anheben, kleine Kaubewegungen mit Pausen. | Der Kern bleibt zwischen den Pfoten fixiert. Nach einigen Bissen umgreifen. |
| Verschwinden | Körper tief nehmen und unter die Wurzel schlüpfen. Schwanzkurve nachziehen, Halm einmal zurückschwingen lassen. | Keine Ausblendung auf freiem Boden. |

Für Lauf und Wende gezeichnete Schlüsselposen verwenden. Für Ohr, Kopf und Vorderpfoten reichen kleine lokale Drehungen um anatomische Gelenke. Die Schwanzwurzel bleibt am Becken. Zwei bis drei zurückliegende Punkte der Laufbahn lenken die Schwanzkurve. Bei Stillstand die Länge erhalten. Die Position gleichmässig pro Bild aktualisieren, gezeichnete Phasen dürfen bewusst seltener wechseln.

**Ton:** Ein leises trockenes Rascheln am Durchlass, ein einzelnes Knacken der Samenschale, dann Stille. Kein regelmässiges Piepsen. Vorhandenen Tonschalter und die Audiofreigabe der App verwenden. Der bewegte Halm vermittelt denselben Hinweis auch ohne Ton.

## 8. Einbau in den vorhandenen Garten

### Umsetzung in Version 2.9.0

`mauswege.js` plant Besuche und freie Wege. `roetelmaus.js` steuert die acht Laufrichtungen, Reaktionen, Lautfolgen und den Wechsel des Kerns zwischen Boden, Maul und Pfoten. `garten.js` verarbeitet die Gesten und spielt Audio ab. Die [lokale Vorschau](http://localhost:5173/?maus=1) bleibt dem Entwicklungsserver vorbehalten.

Die folgenden technischen Notizen beschreiben den [Ausgangspunkt 2.5.1](https://github.com/MarQQin/Garten/commit/d278acb22538042529c876877096620b617b82e9) und die damalige Planung. Die nächsten Arbeiten gelten der [Auslieferung](DEPLOYMENT.md#deployment-stabilisieren) und der Bedienung auf dem iPad. Die weitere Arbeit an der Mauszeichnung ist zurückgestellt.

### Besonderheiten des ursprünglichen Codes

1. **Boden und Deckung.** `landscape()` erstellt die Beetkontur einmal über `ground(x,y)` in `beet.js`. Die sichtbare Kante liegt bei 1. Pflanzbar ist `ground < 0.88` bei `209 ≤ y ≤ 622`. Von links bei y ≈ 410 die erste Kante suchen und die Plätze A bis E aus Abschnitt 4 daran ausrichten. Eine eigene Zufallsfolge für die Maus verwenden. Der globale `rand()` beeinflusst die vorhandene Landschaft.
2. **Dichte.** Seit 2.5.1 multipliziert `spacing()` den artspezifischen Radius mit 0.35. `roomFor()` vergleicht die Summe beider Radien mit `hypot(dx, 1.29 * dy)`. Diese Prüfung gilt für Wurzeln. Die Blattkrone kann breiter sein. Die 15 anfänglichen Bodenplätze sind keine Rasterkoordinaten. Auch dichtere Beete sind möglich. Für Deckung die tatsächlichen Positionen und den aktuellen Wuchs betrachten. `entry.id` bleibt stabil, ein freier `slot` kann wiederverwendet werden.
3. **Ebenen.** `#scene > #world` enthält unter anderem `#terrain`. Darin liegen Gras, Beet, `#wet`, `#soil`, `#fringe` und `#plots`. Danach folgen in `#world` die Lichtschicht `#shade` und `#drops`. Der Unterschlupf braucht eine hintere Gruppe vor `#plots` und eine Vorderkante danach. Das Tier bleibt unter der Lichtschicht. Die separate SVG-Fläche `#tools` empfängt Eingaben. Für die erste Fassung bekommen alle Tiergruppen `pointer-events="none"`.
4. **Neuzeichnen.** `drawGarden()` leert `views` und `#plots` auch beim Giessen. `views` enthält pro Slot `group`, `root` und `hit`. Die Mausgruppe separat halten, nach dem Aufbau zwischen den nach y sortierten Pflanzengruppen einsetzen und aus `views` heraushalten. Keine alten Pflanzen-DOM-Knoten als dauerhaften Anker speichern. Bei Wechsel des Gartenobjekts am Vergleich `displayed !== garden` auch bei gleicher Garten-ID alte Animationen und Timer beenden.
5. **Reize.** `position(e)` rechnet Bildschirmkoordinaten in die Werkzeugansicht um, `toGarden(point)` entfernt Kameraversatz und Zoom. `waterAt(p)` erhält bereits Gartenkoordinaten. Ein erfolgreicher Guss erzeugt genau **einen** Reiz am Punkt `p`. Die neun animierten Tropfen sind rein optisch. Weitere Tipps in kurzer Folge können denselben Reiz verstärken. Für die Schere in `finishGesture()` den gültigen Schnitt mit `drag.tip` und `cut.e.id` berücksichtigen. Beim Ausgraben und Rückgängig Deckung neu bewerten. Keine Reaktion auf Werkzeugvorschau, Abbruch, Kamerabewegung, Menütipps oder blosses Aktivieren der Kanne.
6. **Zeit.** Sinnvoll sind `requestAnimationFrame` und monotone Zeit nur für den sichtbaren Ablauf. Im Hintergrund pausieren und den Zeitbezug bei Rückkehr neu setzen. `visibilitychange`, `pagehide` und `pageshow` werden in `garten.js` bereits behandelt. Bei Kameraschwenk zum Himmel kann der Saum ausserhalb des Bildes liegen. Die Besuchsuhr ist unabhängig von `advanceClock()`, `growthSpeed`, `calendar` und dem Himmelsregler.
7. **Einbindung.** Eine neue Datei wie `roetelmaus.js` sowohl in `app-files.json` als auch in `index.html` aufnehmen. Wenn `landscape()` bereits darauf zugreift, das Skript vor `garten.js` laden und erst beim Funktionsaufruf auf dessen Initialisierung zugreifen. `dev.mjs` liefert nur gelistete App-Dateien. Lokale Testhilfen an den Dev-Build binden. Die Debug-Option allein ist auch auf dem iPad verfügbar.
8. **Vergleichstest.** Für Zustände und Wegwahl mit kontrollierter Zeit und Zufall testen. In `tests/resilience.test.mjs` die vorhandenen isolierten Touchfälle nutzen. Dieselben Eingaben mit und ohne Besucher vergleichen. Die App speichert auch selbständig Wachstum und prüft Updates. Entscheidend sind zusätzliche, durch die Maus verursachte Revisionen oder Requests. Weder `save()` noch `stamp()` für Tierbewegungen aufrufen.

### Übersicht der geplanten Änderungen

| Stelle im geprüften Stand | Geplante Änderung |
|---|---|
| index.html, Gruppen world, fringe, plots, shade und drops | Dauerhafte Teile des Saums an der Beetkante und vor der Lichtschicht ergänzen. Die Figur bleibt im Koordinatensystem der Welt. |
| garten.js, landscape() | Durchlass, Laub und bewegliche Halme einmal anlegen. Eigene Zufallsfolge verwenden, damit sich die bestehende Landschaft nicht verschiebt. |
| garten.js, drawGarden() | Die Funktion leert plots und baut die Pflanzen nach y sortiert auf. Die bestehende Mausgruppe danach am passenden Platz wieder einhängen. Der Bewegungszustand lebt ausserhalb des SVG. Beim Laufen nur die Figur aktualisieren. |
| garten.js, Eingabe und Wasser | Bestehende Umrechnung über toGarden verwenden. Reize dort melden, wo das Wasser wirklich auftrifft oder cutPart einen Schnitt ausgeführt hat. Keine zusätzliche konkurrierende Gestenerkennung. |
| beet.js und wiese.js | ground und vorhandene Pflanzendaten lesend nutzen. Keine freien Slots reservieren. Tierbesuche ändern weder Feuchtigkeit noch Wachstum. |
| Neue Datei roetelmaus.js | Besuchsablauf, Wegwahl, Reizverarbeitung und Darstellung als getrennte Funktionen bündeln. Bei wachsender Zeichnungsmenge SVG-Posen in eine eigene Datei auslagern. |
| PWA und Auslieferung | Neue Dateien in die bestehende Offline-Strategie aufnehmen. Versionswechsel und Offline-Start mit bereits vorhandenem Garten prüfen. |

### Laufzeit und Spielstand

- Die erste Fassung benötigt **keine Änderung an Schema 15**. Der Wohnplatz ist Teil der Landschaft. Eine reproduzierbare Fellvariation oder bevorzugte Route lässt sich aus Garten-ID und einer festen lokalen Kennung ableiten.
- Position, Atemphase, Besuchsuhr und dekorative Samen bleiben flüchtig. Nach einem vollständigen Neustart kann eine neue Begegnung beginnen. Beim blossen Neuzeichnen der Pflanzen läuft die aktuelle Begegnung weiter.
- Keine GitHub-Commits, neuen Revisionen oder Rückgängig-Schritte durch Tierbewegungen. Bei Wechsel des geladenen Gartens die bisherige Maus samt laufenden Ereignissen entfernen.
- Erst wenn der Spieler Gegenstände dauerhaft platziert, diese versioniert mit stabiler ID speichern. Bei einer künftigen Formatänderung die Testphase von der späteren Produktivphase unterscheiden. Für die erste Maus ist keine Migration nötig.
- Nur während eines sichtbaren Besuchs laufend neu zeichnen. Im Versteck genügt ein Weckzeitpunkt. Nach einer Pause die Animationszeit neu ansetzen. Keine vollständige Neuberechnung aller Pflanzen pro Bild.

## 9. Reihenfolge für die Entwicklung

| Schritt | Ergebnis | Abnahmekriterium |
|---|---|---|
| 1. Standbild | Wurzel, Saum und drei auswählbare Mausposen in einer lokalen Testansicht | In der Übersicht als kompakte Wühlmaus lesbar. In der Nähe stimmen Schwanz, Pfoten und Fellzeichnung. |
| 2. Erste zehn Sekunden | Halm bewegt sich, Maus schaut heraus, läuft zwei Körperlängen, hält inne und kehrt zurück. | Kein Gleiten, Spiegeln im Stand oder plötzliches Verschwinden. Der Ablauf wirkt auch lautlos. |
| 3. Fund und Rückzug | Route über den Samen, Knabberpose und zweiter Ausgang | Kern wechselt sauber von Boden zu Maul und Pfoten. Wasser in der Nähe unterbricht die Handlung plausibel. |
| 4. Freie Besuche | Variierende Pausen und Wege, Einbindung vorhandener Pflanzen und Lichtstimmungen | Leeres und voll besetztes Beet funktionieren. Kein Besuch ist zum Spielen nötig. |
| 5. Feinschliff | 5a Geräusche und 5c verschiebbarer Sonnenblumenkern umgesetzt. 5b automatisches Zentrieren entfällt. | Bedienung mit einem und zwei Fingern auf dem iPad noch prüfen. |

Für die Entwicklung einen nur lokal erreichbaren Testmodus mit wiederholbarem Besuch, Einzelposen, Zeitlupe und sichtbaren Wegpunkten vorsehen. Die veröffentlichte Ansicht bleibt frei von Hilfslinien und Tiermenüs.

### Prüffälle vor Freigabe

- Garten mit 0 und 15 Pflanzen sowie stark überhängendem Farn laden. A und mindestens ein bedeckter Rückweg bleiben nutzbar.
- Genau während des Laufs giessen, schneiden und rückgängig machen. Die Figur wird weder verdoppelt noch auf den Eingang zurückgesetzt.
- Während des Fressens zoomen und die Himmelszeit verstellen. Der Kern bleibt an den Pfoten. Licht und Schatten wechseln mit dem übrigen Beet.
- Den gleichen Guss aus der Nähe und mit Zoom testen. Bei gleichem Auftreffpunkt reagiert die Maus gleich.
- App während der Flucht in den Hintergrund legen und wieder öffnen. Kein Sprung über das Beet, kein nachgeholter Ton.
- Mehrere Besuche ohne Eingriff mit einer Vergleichssitzung ohne Maus prüfen. Die Maus allein erzeugt weder Speicheränderungen noch Netzwerkanfragen.
- Neuen Stand einmal online laden und anschliessend offline starten. Das Beet bleibt auch bei einem Fehler der Tierdarstellung bedienbar.

## 10. Naturkundliche Referenzen

- [StadtWildTiere Zürich – Rötelmaus](https://zuerich.stadtwildtiere.ch/artportraet/roetelmaus) · Fotos, Körpermerkmale, Nahrung, Lebensraum und Aktivitätsphasen.
- [NABU Hamburg – Hausrotschwanz](https://hamburg.nabu.de/was-wir-tun/arten-schuetzen/artenschutz-am-gebaeude/artenportraits/hausrotschwanz-phoenicurus-ochruros) · Bewegung und Verhalten als Grundlage für die spätere Vogelanimation.
- [LBV – Igel](https://www.lbv.de/ratgeber/naturwissen/artenportraits/detail/igel/) · Tagesrhythmus und Winterschlaf.

Die konkrete Abfolge der Besuche, der feste Wohnplatz, Reizschwellen und Zeitwerte sind gestalterische Entscheidungen. Sie sollen am iPad beurteilt werden.
