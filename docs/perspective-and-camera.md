# Perspektive und Kamera

**Status:** verbindlich · Version 1.1 (Kamera auf freie Verwaltungskamera umgestellt; Ergänzung: [camera-and-controls.md](camera-and-controls.md))
**Hinweis:** Version 1.1 ersetzt die frühere „Kamera folgt der Spielfigur“-Regel. Es gibt keine steuerbare Spielfigur mehr (siehe [camera-and-controls.md](camera-and-controls.md)).

## 1. Perspektive

- **2D-Top-down mit leichter Schrägsicht (3/4-Ansicht)**, orthografisch, Norden ist oben. Die Kamera schaut fest von oben-schräg auf die Welt, etwa 45–60° gedacht, aber in 2D gezeichnet.
- **Keine isometrische Perspektive.** Es gibt keine gedrehten 45°-Raster, keine schrägen Grundflächen und keine sichtbaren Seitenwände an Gebäuden.
- **Boden** wird von direkt oben gesehen (Kacheln liegen achsenparallel, 16 × 16 px).
- **Objekte und Figuren** stehen aufrecht: ihre Vorderfläche zeigt zum Betrachter (Süden), ihre Oberseite ist sichtbar.
- **Gebäude** bestehen aus zwei Flächen: der von oben gesehenen, nach Süden geneigten **Dachfläche** und der senkrechten **Vorderwand**. Seitenwände werden nicht gezeichnet.
- **Tiefe** entsteht ausschließlich durch (a) die Fußposition (Y-Sortierung), (b) Überlappung nach oben (höhere Objekte verdecken, was hinter ihnen liegt) und (c) Bodenschatten an der Fußlinie. Es gibt keine Fluchtpunkt-Perspektive, keine Verkleinerung nach hinten.
- **Perspektive und Steuerung sind getrennt:** Die Welt wird in dieser Schrägsicht dargestellt; der Spieler bewegt sich aber nicht als Figur durch sie hindurch, sondern bewegt die Kamera.

### Einheitliche Tiefenwirkung

| Ebene | Inhalt | Zeichenregel |
| --- | --- | --- |
| Boden | Gras, Erde, Weg, Acker, Wasser, Deko | flach, 16-px-Kacheln, Licht oben links |
| Objekte mit Fußpunkt | Baum, Busch, Zaun, Haus, Fels, Stumpf, Schild, Tier, später NPCs | Ursprung = Fußmitte, Y-Sort, Bodenschatten am Fuß |
| Auswahl | Auswahl-Ecken um das gewählte Objekt | eigener Layer über den Objekten (`z_index = 60`), 8 × 8 px Ecken |
| HUD | Ortsname, Hinweis, Toast, Speichern, Zoomknöpfe | eigener CanvasLayer über der Welt, skaliert mit, innerhalb der Safe Area |

## 2. Kamera

Die Kamera ist eine **eigenständige, frei bewegliche Verwaltungskamera** (Hay-Day-Prinzip) ohne Spielfigur. Sie ist immer Norden-oben, dreht nicht und wackelt nicht. Die vollständige Regel steht in [camera-and-controls.md](camera-and-controls.md); hier die Kernwerte:

- **Ausschnitt bei Zoom 1.0:** 480 × 270 logische Pixel = 480 × 270 Weltpixel = 30 × 16,875 Kacheln. Die Höhe ist fest (270 logische Pixel), die Breite folgt dem Seitenverhältnis (bei 20:9 z. B. 600 × 270 logische Pixel).
- **Zoomstufen (pixelgenau):** 0.5× (Überblick, 960 × 540 Weltpixel), 1.0× (Standard), 2.0× (Detail, 240 × 135 Weltpixel). Nur Stufen mit ganzzahligem Pixelverhältnis (2:1, 1:1, 1:2) – kein Flimmern, keine Unschärfe. Weicher Übergang von ca. 0,2 s, Ende exakt auf der Stufe.
- **Rastung:** Der Kameramittelpunkt liegt so, dass Weltpixel immer auf ganzen logischen Pixeln landen.
- **Bewegung per Touch/Maus:** Ziehen verschiebt die Karte 1:1 unter dem Finger, mit sanfter Trägheit; Pinch bzw. Mausrad wechselt die Zoomstufe; der Punkt unter den Fingern bzw. dem Mauszeiger bleibt beim Zoomen stehen.
- **Kameragrenzen:** dynamisch je Zoomstufe und Ansichtsgröße; die Kamera verlässt die Karte (80 × 60 Kacheln = 1280 × 960 px) nie. Keine schwarzen oder leeren Ränder.
- **Startansicht:** Hof zwischen Bauernhaus, Wegen und Ackerfläche bei `(320, 250)`, Zoom 1.0.
- **Tastatur (Browser):** WASD/Pfeile verschieben, +/− zoomt, R setzt zurück, F2 speichert.

## 3. Verdeckung (Occlusion)

- **Y-Sortierung:** Alle Weltobjekte (und später NPCs) liegen im Knoten `Objects` (`y_sort_enabled = true`). Sortiert wird nach der Fußposition (unten = weiter vorn).
- **Verdeckung ohne Ausblenden:** Steht ein niedriges Objekt hinter einem höheren (z. B. ein Huhn hinter dem Zaun, ein Busch hinter dem Haus), verdeckt das höhere Objekt es vollständig deckend. Es gibt kein Ausblenden, keine Transparenz und keinen Umriss durch Objekte hindurch.
- **Texteffekt wie im Littlewood-/GBA-Raumgefühl:** Die Kollisionsfläche jedes Objekts ist kleiner als seine Grafik (nur der Fußbereich). Die Krone eines Baumes überdeckt damit die Fläche hinter dem Stamm, während der Stamm den Fußbereich belegt.
- **Auswahl-Ecken** liegen mit `z_index = 60` über allen Objekten, damit die Auswahl auch bei Überlappung sichtbar bleibt.
- **NPCs (später)** werden genauso nach ihrer Fußposition einsortiert und verschwinden hinter Bäumen, Häusern und Zäunen.

## 4. Größenverhältnisse (verbindlich)

Alle Werte in Pixeln bei 16-px-Kacheln:

| Element | Grafikgröße | Fußabdruck / Kollision | Anmerkung |
| --- | --- | --- | --- |
| NPC-Stilvorlage (`player.png`) | 16 × 24 | 10 × 8 (Füße) | **keine Spielfigur**; Vorlage für spätere NPCs, 4 Richtungen × 3 Frames |
| Busch | 16 × 16 | 12 × 8 | auswählbar |
| Fels | 16 × 16 | 12 × 10 | auswählbar |
| Baumstumpf | 16 × 16 | 10 × 8 | auswählbar |
| Hinweisschild | 16 × 24 | 6 × 6 | auswählbar |
| Huhn | 16 × 16 | keine | 3 Animations-Frames, auswählbar |
| Zaun | 16 × 16 | 16 × 11 | horizontal, vertikal, Pfosten (nicht auswählbar), Gatter (auswählbar) |
| Baum | 32 × 48 | 12 × 12 (Stamm) | Krone 30 px breit, überdeckt ~2 Kacheln, auswählbar |
| Bauernhaus | 80 × 80 (5 × 5 Kacheln) | 66 × 34 (Wandbasis) | Dach 38 px, Wand 24 px, Schatten unten, auswählbar |
| Auswahl-Ecken | 4 × 8 × 8 | – | 3 px Abstand zum Sprite |

Regel für neue Objekte: **Ein Objekt ist nie höher als 3 Kacheln (48 px), außer Gebäuden.** Gebäude sind Vielfache von 5 Kacheln in der Breite, damit sie auf dem Raster andocken. Tiere sind höchstens 16 × 16 px, NPCs 16 × 24 px.

## 5. Visueller Test

- **Browser-Demo:** `build/web/` (Start über `bun run tools/serve_web.ts` oder online), Startansicht Hof mit Bauernhaus. Ziehen bewegt die Karte, Mausrad/Pinch zoomt zwischen 0.5×/1.0×/2.0×, Klick/Tipp wählt Objekte mit Auswahl-Ecken und Info-Toast.
- **Screenshots aus dem laufenden Build:** `docs/reference/farm-scene.png` (Standard), `docs/reference/farm-overview.png` (0.5×), `docs/reference/farm-detail.png` (2.0×).
- **Prüfpunkt für Abnahme:** Haus und Bäume wirken wie aufrecht stehende Miniaturen auf einer flachen Wiese; bei 0.5× ist die Farmübersicht klar lesbar und die Karte endet am Waldrand ohne schwarze Ränder; bei 2.0× sind alle Pixel scharf und gleich groß; es gibt keine schiefen oder isometrischen Kanten.

## 6. Entscheidungen im Vergleich zur Recherche

| Beobachtung | Eigene technische Entscheidung |
| --- | --- |
| GBA-Pokémon nutzt zwei Kartenebenen (Boden + Baumkronen) für Verdeckung | Wir nutzen **Y-Sortierung mit Fußursprung** – gleiche Wirkung ohne zweite Kartenebene, nötig für frei platzierbare Objekte |
| GBA-Pokémon: Kamera folgt der Figur, kein Zoom | Wir trennen Perspektive und Steuerung: **freie Kamera mit Pan und drei pixelgenauen Zoomstufen** (Hay-Day-Bediengefühl, siehe Ergänzungsauftrag). Die Perspektive bleibt unverändert 3/4-Top-down |
| Littlewood nutzt schwebende, höhengestufte Inseln | Ebene 0 ist flach; Höhenstufen sind für eine spätere Etappe vorgemerkt (Roadmap) |
| GBA-Auflösung 240 × 160 (15 × 10 Kacheln) | 480 × 270 logische Pixel (30 × 17 Kacheln bei 1.0×): doppelte Pixelzahl pro Achse, gleiche Lesbarkeit auf Handys, mehr Übersicht für eine große Farm; bei 0.5× 60 × 34 Kacheln Überblick |
| GBA-Figuren 16 × 32 | 16 × 24: kompakte Chibi-Figur mit Hut als **NPC-Stilvorlage** (nicht steuerbar), passend zur 16-px-Kachel |

Die vollständige Recherche steht in [research/littlewood-analysis.md](research/littlewood-analysis.md) und [research/pokemon-perspective-analysis.md](research/pokemon-perspective-analysis.md).
