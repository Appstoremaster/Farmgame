# Perspektive und Kamera

**Status:** verbindlich · Version 1.0

## 1. Perspektive

- **2D-Top-down mit leichter Schrägsicht (3/4-Ansicht)**, orthografisch, Norden ist oben. Die Kamera schaut fest von oben-schräg auf die Welt, etwa 45–60° gedacht, aber in 2D gezeichnet.
- **Keine isometrische Perspektive.** Es gibt keine gedrehten 45°-Raster, keine schrägen Grundflächen und keine sichtbaren Seitenwände an Gebäuden.
- **Boden** wird von direkt oben gesehen (Kacheln liegen achsenparallel, 16 × 16 px).
- **Objekte und Figuren** stehen aufrecht: ihre Vorderfläche zeigt zum Betrachter (Süden), ihre Oberseite ist sichtbar.
- **Gebäude** bestehen aus zwei Flächen: der von oben gesehenen, nach Süden geneigten **Dachfläche** und der senkrechten **Vorderwand**. Seitenwände werden nicht gezeichnet.
- **Tiefe** entsteht ausschließlich durch (a) die Fußposition (Y-Sortierung), (b) Überlappung nach oben (höhere Objekte verdecken, was hinter ihnen liegt) und (c) Bodenschatten an der Fußlinie. Es gibt keine Fluchtpunkt-Perspektive, keine Verkleinerung nach hinten.

### Einheitliche Tiefenwirkung

| Ebene | Inhalt | Zeichenregel |
| --- | --- | --- |
| Boden | Gras, Erde, Weg, Acker, Wasser, Deko | flach, 16-px-Kacheln, Licht oben links |
| Objekte mit Fußpunkt | Baum, Busch, Zaun, Haus, Fels, Stumpf, Schild, Tier, Figur | Ursprung = Fußmitte, Y-Sort, Bodenschatten am Fuß |
| HUD | Ortsname, Hinweise, Toast, Knöpfe, Touch-Steuerung | eigener CanvasLayer über der Welt, skaliert mit |

## 2. Kamera

- **Fester Ausschnitt:** 480 × 270 logische Pixel = 30 × 16,875 Kacheln. Die Kamera zeigt auf jedem Gerät denselben Ausschnitt (Höhe 270 logische Pixel), nur die sichtbare Breite passt sich dem Seitenverhältnis an (bei 20:9 z. B. 600 × 270 logische Pixel).
- **Kamera folgt der Figur** weich (`Camera2D.position_smoothing`, Geschwindigkeit 8) mit leichtem Blick nach oben (Versatz −6 px), damit mehr von dem sichtbar ist, was vor der Figur liegt.
- **Kameragrenzen** sind die Kartengröße (80 × 60 Kacheln = 1280 × 960 px). Die Kamera verlässt die Karte nie; an den Rändern bleibt die Figur nicht mittig.
- **Kein Zoom, keine Drehung, kein Wackeln.** Die Kamera ist immer Norden-oben.
- Die Figur bleibt im Normalfall in der Bildmitte. Interaktionen und UI überlagern die Welt nicht (HUD liegt am Rand).

## 3. Verdeckung (Occlusion)

- **Y-Sortierung:** Alle Objekte und die Figur liegen im Knoten `Objects` (`y_sort_enabled = true`). Sortiert wird nach der Fußposition (unten = weiter vorn).
- Läuft die Figur **hinter** einen Baum, ein Haus oder einen Zaun, wird sie von der Krone bzw. dem Objekt **verdeckt** – das Objekt bleibt vollständig deckend. Es gibt kein Ausblenden, keine Transparenz und keinen Umriss der Figur durch Objekte hindurch.
- Läuft die Figur **vor** einem Objekt, überdeckt sie es korrekt.
- Der Bodenschatten der Figur liegt mit `z_index = -1` unter der Figur, aber nicht über Objekten, die weiter hinten stehen.
- Die Kollisionsfläche jedes Objekts ist **kleiner als seine Grafik** (nur der Fußbereich): Die Figur kann also optisch hinter der Baumkrone verschwinden, während der Stamm sie blockiert. Genau das erzeugt das Littlewood-/GBA-Raumgefühl.

## 4. Größenverhältnisse (verbindlich)

Alle Werte in Pixeln bei 16-px-Kacheln:

| Element | Grafikgröße | Fußabdruck / Kollision | Anmerkung |
| --- | --- | --- | --- |
| Spielfigur | 16 × 24 | 10 × 8 (Füße) | Kopf mit Hut ca. 11 px |
| Busch | 16 × 16 | 12 × 8 | |
| Fels | 16 × 16 | 12 × 10 | |
| Baumstumpf | 16 × 16 | 10 × 8 | |
| Hinweisschild | 16 × 24 | 6 × 6 | Pfosten am Boden |
| Huhn | 16 × 16 | keine | 3 Animations-Frames |
| Zaun | 16 × 16 | 16 × 11 | horizontal, vertikal, Pfosten, Gatter |
| Baum | 32 × 48 | 12 × 12 (Stamm) | Krone 30 px breit, überdeckt ~2 Kacheln |
| Bauernhaus | 80 × 80 (5 × 5 Kacheln) | 66 × 34 (Wandbasis) | Dach 38 px, Wand 24 px, Schatten unten |

Regel für neue Objekte: **Ein Objekt ist nie höher als 3 Kacheln (48 px), außer Gebäuden.** Gebäude sind Vielfache von 5 Kacheln in der Breite, damit sie auf dem Raster andocken. Die Figur ist das kleinste „große“ Element; Tiere sind höchstens 16 × 16 px.

## 5. Visueller Test

- **Browser-Demo:** `build/web/` (Start über `bun run tools/serve_web.ts`), Startpunkt auf dem Hofweg neben dem Haus. Die Figur kann hinter dem Haus, hinter Bäumen und hinter dem Zaun laufen.
- **Screenshot aus dem laufenden Build:** `docs/reference/farm-scene.png`
- **Prüfpunkt für Abnahme:** Haus und Bäume wirken wie aufrecht stehende Miniaturen auf einer flachen Wiese; die Figur verschwindet hinter der Baumkrone; es gibt keine schiefen oder isometrischen Kanten.

## 6. Entscheidungen im Vergleich zur Recherche

| Beobachtung | Eigene technische Entscheidung |
| --- | --- |
| GBA-Pokémon nutzt zwei Kartenebenen (Boden + Baumkronen) für Verdeckung | Wir nutzen **Y-Sortierung mit Fußursprung** – gleiche Wirkung ohne zweite Kartenebene, nötig für frei platzierbare Objekte |
| Littlewood nutzt schwebende, höhengestufte Inseln | Ebene 0 ist flach; Höhenstufen sind für eine spätere Etappe vorgemerkt (Roadmap) |
| GBA-Auflösung 240 × 160 (15 × 10 Kacheln) | 480 × 270 (30 × 17 Kacheln): doppelte Pixelzahl pro Achse, gleiche Lesbarkeit auf Handys, mehr Übersicht für eine große Farm |
| GBA-Figuren 16 × 32 | 16 × 24: kompaktere Chibi-Figur mit Hut, passend zu Littlewoods „chunky“ Figuren und zur 16-px-Kachel |

Die vollständige Recherche steht in [research/littlewood-analysis.md](research/littlewood-analysis.md) und [research/pokemon-perspective-analysis.md](research/pokemon-perspective-analysis.md).
