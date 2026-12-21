# Garten · Spielkonzept und aktueller Stand

21.12.2026 · Version **2.5.1** · App-Commit [d278acb](https://github.com/MarQQin/Garten/commit/d278acb22538042529c876877096620b617b82e9) · Schema **15**

Ein persönliches Geschenk für einen Biologen und Ornithologen. Auf einem einzigen iPad entsteht mit der Zeit ein eigener kleiner Garten. Der schönste Test für das Spiel ist, ob man eine frisch gegossene Pflanze gleich noch einmal giessen möchte.

## Was feststeht

- Kein Zeitdruck, keine Punkte, Aufgaben, Stufen, Belohnungsserien oder Warnungen wegen versäumter Pflege. Auch nach Wochen bleibt der Garten ein schöner Ort.
- Die Freude liegt im Berühren, Giessen, Schneiden, Pflanzen und Beobachten. Man darf auch einfach zuschauen.
- Pflanzen sollen glaubwürdig aussehen. Wenige gut beobachtete Merkmale reichen. Kein Bestimmungsbuch, keine detaillierte physiologische Simulation.
- Eigene zweidimensionale Linienillustrationen. Der Zen-Garten aus Plants vs. Zombies dient als Referenz für die ruhige Pflege. Gestaltung, Pflanzen und Bedienung entstehen eigenständig.
- Die persönliche Entwicklung des Gartens muss Updates, Neustarts und einen Wechsel des Code-Repos überstehen. Dafür braucht es eine lokale Kopie, eine externe Versionsgeschichte und einen erprobten Rückweg.

## Was heute spielbar ist

Der Garten beginnt mit einem leeren, organisch geformten Beet. Im Vordergrund liegen eine Samentüte, eine kleine Schaufel, eine Schere und die Giesskanne. Warme Linien, leichte Unregelmässigkeiten und eine feine Papierstruktur prägen die Ansicht. Ausgangspunkt ist das iPad im Querformat. Die Werkzeuge bleiben beim Zoomen erreichbar. Die frühen Versuche mit Töpfen, Umtopfen und Giessen durch Ziehen sind abgeschlossen und ersetzt.

| Handlung | Bedienung in 2.5.1 |
| --- | --- |
| Säen | Tüte antippen. Im zweireihigen Menü eine Sorte anfassen, ins Beet ziehen, bei gültiger Vorschau loslassen. Alternativ Sorte und Ziel nacheinander antippen. Die Auswahl gilt für eine erfolgreiche Platzierung. |
| Platz finden | Kein Raster. Die Vorschau zeigt einen Keimling oder bei gesperrter Stelle ein Kreuz. Pflanzen beanspruchen je nach Art verschieden viel Platz. Bestehende Pflanzen lassen sich ausgraben, Verschieben ist offen. |
| Giessen | Kanne antippen. Goldener Halo und blauer Tropfen zeigen den aktiven Modus. Jeder Tipp ins Beet bewässert eine Stelle. Ziehen und Pinch hinterlassen keine Spur. Erneutes Antippen oder Werkzeugwechsel beendet den Modus. |
| Keimen | Samen können vorab bedeckt werden. Ein ausreichender erster Guss übernimmt das Bedecken und startet die Keimung. Basilikum und Walderdbeere beginnen als Jungpflanzen. |
| Schneiden | Schere direkt ziehen. Die Werkzeugspitze liegt bei Touch 48 SVG-Einheiten oberhalb des Fingers. Nur das aktuelle Ziel leuchtet. Loslassen schneidet. Die Schaufel entfernt eine ganze Pflanze an ihrer Basis. |
| Rückgängig | Eine lokale Rücknahme für den letzten Schnitt oder das Ausgraben, solange der Pfeil sichtbar ist. Kein dauerhafter Verlauf. Aussaat und Ernte können die Rücknahme verwerfen. |
| Beobachten | Mit freier Hand reife Erdbeeren pflücken oder eine Mimose berühren. Zwei Finger zoomen und schwenken, am Desktop geht auch das Mausrad. Durch Ziehen im Himmel mehr vom Firmament zeigen. |
| Einstellungen | Zahnrad für Ton, Debug, Ort, Versionsvergleich, Offline-Status, Import, Export und GitHub-Sicherung. Der Ton lässt sich abschalten. Keine Musik. |

## Pflanzen

Die Keimzeiten gelten ab dem Angiessen in Pflanzenzeit. Sie dienen dem Spieltempo. Der Entwurf vereinfacht Lebenszyklen und erlaubt erneuten Austrieb nach einem Schnitt.

| Art und interne Kennung | Start | Erkennungsmerkmale und Pflege |
| --- | --- | --- |
| Basilikum · `basilikum` | Jungpflanze | Gegenständige Blattpaare, verzweigte Triebe, weisse Blüten. Blätter, Spitzen, Zweige, Stiele und Blütenstände schneiden. |
| Kapuzinerkresse · `kapuzinerkresse` | 8 min | Schildblätter, Ranken, orange Blüten, Verblühen und dreiteilige Früchte. Blatt- und Blütenplätze erneuern sich. Abschneiden reifer Samenstände begünstigt neue Knospen. |
| Walderdbeere · `walderdbeere` | Jungpflanze | Dreiteilige Blätter, Ausläufer, weisse Blüten, reifende Beeren. Einzelne Blätter und Ausläufer wachsen nach. |
| Prunkwinde · `winde` | 10 min | Rankstab, zufällige Blütenfarbe, täglich neue Trompetenblüten. Abends verblühen sie. Verblühtes oder den Leittrieb schneiden. Wächst ohne Verzweigung weiter. |
| Sonnenblume · `sonnenblume` | 14 min | Hoher Stängel, gelber Blütenkorb und dunkler Samenstand. Nach dem Köpfen bleiben untere Blätter und es wächst ein seitlicher Ersatztrieb. |
| Klatschmohn · `klatschmohn` | 9 min | Versetzte Stiele, nickende Knospen, rote Blüten mit dunkler Mitte, Samenkapseln. |
| Mimose · `mimose` | 12 min | Rosa Blütenköpfchen. Bei Berührung klappen die Fiedern für etwa zwölf reale Sekunden zusammen. |
| Farn · `farn` | 20 min | Sporen statt Samen, eingerollte junge Wedel, keine Blüten. Einzelne Wedel lassen sich entfernen. |
| Schafgarbe · `schafgarbe` | 10 min | Gefiedertes Laub, flache helle Blütenstände, erneute Blüte. |
| Feld-Thymian · `feldthymian` | 12 min | Niedriger ausladender Wuchs, kleine violettrosa Blütenstände, erneute Blüte. |

Die sechs zuletzt hinzugefügten Arten werden triebweise geschnitten. Es gibt kein Sameninventar und keine automatische Selbstaussaat. Die Illustrationen sollen in der Übersicht erkennbar bleiben und in der Nahansicht zum Beobachten einladen.

## Wasser, Zeit und Licht

- Ein gezielter Guss pro Pflanze und Spieltag ist das Pflegeziel. Ein Guss kann benachbarte Wurzeln erreichen. Der sichtbare Fleck, die Bodenfeuchte und die Wasserreserve der Pflanze sind getrennt. Die Erde kann schon hell sein, während die Pflanze noch aufrecht steht.
- Bei voller Reserve bleiben nach dem Austrocknen etwa 24 Spielstunden bis zum Welken. Dann sinkt die Blattspannung über sechs Stunden. Nach dem Giessen richten sich die Blätter in ungefähr einer Spielminute auf. Trockenheit bremst das Wachstum, die Pflanze stirbt nicht. Wetter und automatischer Regen sind offen.
- Pflanzenzeit läuft vorwärts. Pro Zeitberechnung werden höchstens zwölf Stunden Wachstum nachgeholt. Eine zurückgestellte Geräteuhr erzeugt keine doppelte Alterung. Die erste ungesehene Blüte wird nach artspezifischen Regeln geschützt.
- Der Pflanzenkalender für die Winde folgt bei 1× auch längeren Zeitabständen. Im Debug-Modus gibt es 1×, 10×, 100×, 1000× und 10000×. Beim Verlassen des Vordergrunds wird auf 1× zurückgeschaltet.
- Der Himmel blickt nach Süden, Osten links und Westen rechts. Voreinstellung ist Cham ZG, Schweiz (47.2026° N, 8.44803° E). Ort und Sternbildlinien lassen sich ändern. Sonne, Mond, Planeten, Sterne, Dämmerung und sichtbare Nachtbeleuchtung folgen der Himmelszeit. Die Uhr verschiebt nur die Ansicht um bis zu ±24 Stunden. **Jetzt** setzt sie zurück. Licht und Himmelsregler beeinflussen weder Pflanzen noch Bewässerung.

## Nächster Schritt

[Tiere.md](Tiere.md) beschreibt die geplante Rötelmaus als ersten Besucher. Die Einstiegsszene funktioniert auch ohne angepflanzte Walderdbeere oder Giessen. Der Spieler kann in Ruhe beobachten oder ungestört weitergärtnern. Die Gesten bleiben vorrangig. Tiere, Unterschlupf, Fundstücke und Tiergeräusche sind noch nicht implementiert.

[AGENTS.md](AGENTS.md) beschreibt die Arbeitsweise im nächsten Chat. [DEPLOYMENT.md](DEPLOYMENT.md) enthält die technische Übersicht, Startbefehle, Testwege, Datensicherung und Freigabe.

## Beurteilung am iPad

Kann man ohne Anleitung giessen? Sieht man unter dem Finger, was getroffen wird? Fühlt sich ein zweiter Guss noch schön an? Erkennt man nach einem Neustart den eigenen Schnitt wieder? Ist der Garten nach drei Wochen Abwesenheit genauso einladend? Diese Beobachtungen entscheiden über die nächste Iteration.
