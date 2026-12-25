# Visual Style Bible – Farmgame

**Status:** verbindlich, Version 1.1 (Fundament + freie Kamera, keine Spielfigur)
**Geltung:** Jede Grafik, jede Kachel, jedes Objekt, jede Figur und jedes neue Gebiet muss diesen Regeln folgen.

> Leitprinzip: **Lieber wenige Assets, die perfekt zusammenpassen, als hunderte Assets, die einzeln gut aussehen, aber zusammen kein einheitliches Spiel ergeben.**
> Wenn ein neues Asset nicht zur Bildsprache passt, wird **das Asset angepasst** – nicht die Bildsprache.

Dieses Dokument ist der Einstieg. Die Detailregeln stehen in den verlinkten Dokumenten; sie sind alle verbindlich.

| Thema | Dokument |
| --- | --- |
| Perspektive, Kamera, Verdeckung, Größenverhältnisse | [perspective-and-camera.md](perspective-and-camera.md) |
| Spielprinzip, Kamerasteuerung, Gesten, Auswahl, Safe Areas, NPC-Regeln | [camera-and-controls.md](camera-and-controls.md) |
| Pixelraster, Auflösung, Konturen, Licht, Schatten, Animation | [pixel-art-rules.md](pixel-art-rules.md) |
| Master-Farbpalette mit HEX-Werten | [master-palette.md](master-palette.md) |
| Textur- und Tileset-System, Autotiling | [tileset-system.md](tileset-system.md) |
| Asset-Größen, Benennung, Manifest, Objektdefinitionen | [asset-standards.md](asset-standards.md) |
| Technik, Architektur, Browser- und Android-Export | [technical-architecture.md](technical-architecture.md) |
| Nächste Etappen und Freigaben | [development-roadmap.md](development-roadmap.md) |
| Recherche Littlewood | [research/littlewood-analysis.md](research/littlewood-analysis.md) |
| Recherche GBA-Pokémon | [research/pokemon-perspective-analysis.md](research/pokemon-perspective-analysis.md) |

---

## 1. Die Bildsprache in einem Absatz

Eine warme, farbenfrohe, gemütliche Pixel-Art-Welt in **2D-Top-down-Perspektive mit leichter Schrägsicht (3/4-Ansicht)**. Wie bei Littlewood und den klassischen Game-Boy-Advance-Pokémon-Spielen blickt die Kamera fest nach Norden, leicht von oben auf die Welt. Dächer, Fassaden, Baumkronen und Figuren werden in derselben Schrägsicht gezeichnet. Es gibt **keine isometrische Perspektive**. Alles wirkt wie eine Miniatur-Diorama-Welt: klare Silhouetten, ruhige Texturen, ein weiches, aber deutliches Licht von **oben links** und dunkle, farbige Konturen statt reinem Schwarz.

**Spielprinzip (verbindlich, siehe [camera-and-controls.md](camera-and-controls.md)):** Der Spieler besitzt **keine steuerbare Spielfigur**. Er betrachtet und verwaltet die Farm direkt über die Kamera und den Touchscreen (Hay-Day-Prinzip): mit einem Finger ziehen, mit zwei Fingern oder dem Mausrad zoomen, Objekte antippen. NPCs können später eigenständig in der Welt leben, sind aber nie die Spielfigur.

Die eigene Bildsprache ist **nicht** Littlewood und **nicht** Pokémon. Übernommen werden nur die Perspektive, die Lesbarkeit und die Größenlogik – nicht Formen, Farben oder konkrete Motive.

---

## 2. Verbindliche Kernwerte (Kurzübersicht)

| Punkt | Verbindlicher Wert |
| --- | --- |
| Perspektive | 2D-Top-down, 3/4-Schrägsicht, orthografisch, Norden = oben, keine Isometrie |
| Interne Auflösung | **480 × 270** logische Pixel (16:9), ganzzahlig skaliert |
| Kachelgröße | **16 × 16 px** |
| Sichtbarer Ausschnitt | Zoom 1.0×: ca. **30 × 17 Kacheln** (480 × 270 px); Überblick 0.5×: 60 × 34 Kacheln; Detail 2.0×: 15 × 8 Kacheln |
| Steuerung | Freie Kamera (Hay-Day-Prinzip): Ziehen, Pinch/Mausrad-Zoom, Tippen wählt Objekte – **keine steuerbare Spielfigur** |
| NPC-Stilvorlage | **16 × 24 px** pro Frame, Chibi, Kopf ca. halbe Körperhöhe (nicht steuerbar) |
| Figuren-Animation | 3 Frames pro Richtung (Idle, Schritt A, Schritt B), 4 Richtungen, 8 fps |
| Bauernhaus (Referenz) | 5 × 5 Kacheln = **80 × 80 px** |
| Baum (Referenz) | **32 × 48 px**, Stamm-Fußabdruck 1 Kachel |
| Busch / Fels / Stumpf / Huhn | **16 × 16 px** |
| Mast / Zaun | **16 × 16 px** pro Stück |
| Kontur | **1 px**, farbige Sel-Out-Kontur (dunkle Stufe der lokalen Rampe), Außenkontur `ink_soft` bei Gebäuden |
| Farbschritte pro Material | **3–5** Stufen aus einer Rampe der Master-Palette |
| Lichtquelle | **oben links**, fest, keine Richtungswechsel |
| Schattenfarbe | `shadow` (#1d2f3f), hart, ohne Halbtransparenz |
| Alpha | nur **0 oder 255** (keine weichen Kanten, kein Anti-Aliasing) |
| Texturfilter | Nearest, keine Glättung, ganzzahlige Skalierung |
| Farben | ausschließlich aus `data/palette.json` (80 Farben, 18 Rampen) |

---

## 3. Die zehn Referenz-Assets (visuelle Abnahme)

Diese Referenzen sind erstellt, aufeinander abgestimmt und durch die automatische Qualitätskontrolle geprüft:

1. **Gras-Tileset** mit Varianten, Blüten, Klee, Kieseln – `assets/terrain/terrain_atlas.png`, Reihe 0
2. **Erde und Ackerboden** – Autotile-Blöcke `dirt` und `tilled` im selben Atlas
3. **Weg** – Autotile-Block `path`
4. **Baum** – `assets/objects/tree.png`
5. **Busch** – `assets/objects/bush.png`
6. **Zaun** – `assets/objects/fence.png` (horizontal, vertikal, Pfosten, Gatter)
7. **Kleines Gebäude (Bauernhaus)** – `assets/objects/farmhouse.png`
8. **Figuren-Stilvorlage mit vier Blickrichtungen (für spätere NPCs, keine Spielfigur)** – `assets/characters/player.png`
9. **Kleines Tier (Huhn)** – `assets/objects/chicken.png`
10. **Ausschnitt der fertigen Farm** – `docs/reference/farm-scene.png` (Screenshot aus dem laufenden Browser-Build)

**Übersichtsgrafik aller Assets nebeneinander:** `docs/reference/asset-overview.png`
**Interaktive Vorschau:** Browser-Build in `build/web/` (siehe [technical-architecture.md](technical-architecture.md)).

![Asset-Übersicht](reference/asset-overview.png)

---

## 4. Textursystem (Kurzregeln)

- Jede Fläche hat **eine Grundtextur** mit kontrollierten Varianten: Gras (4 dezente Varianten im Zufall, 4 weitere Kacheln für gesetzte Deko), Erde, Weg, Ackerboden, Wasser.
- Texturen sind **deterministisch und handgeführt** (feste Muster in `tools/art/terrain.ts`), niemals zufälliges Rauschen.
- **Gleiche Pixelgröße, gleiche Detaildichte, gleiche Zeichenweise** in jedem Gebiet. Gebiete dürfen später Farbvarianten der Rampen nutzen (z. B. Herbstwiese), aber keine andere Auflösung oder Strichstärke.
- Übergänge zwischen Materialien laufen über **Autotiling** mit 16 Masken pro Fläche, **Innen-Ecken** als Overlay und **Außen-Ecken** in der Maske. Details: [tileset-system.md](tileset-system.md).

---

## 5. Gebäude und Objekte (Kurzregeln)

- Gebäude stehen auf einem **rechteckigen Kachel-Fußabdruck**, Ursprung = Fußmitte.
- Man sieht **Dachfläche von oben-schräg und die Vorderwand** – **keine Seitenwände**.
- Das Dach nimmt mindestens **die Hälfte bis zwei Drittel** der Gebäudehöhe ein (Referenz: 80 px hoch = 38 px Dach + 24 px Wand + Schwellen/Schatten).
- Dachschindeln laufen in **horizontalen Reihen** mit versetzten Fugen; links hell, rechts dunkel.
- Fassade: helle Putzfläche, Schattenband unter der Traufe, Steinsockel, Eckbalken, Fenster mit Läden, Blumenkasten, Holztür mit Fenster.
- Zäune, Möbel und Deko folgen derselben 3/4-Sicht: **Vorderkante unten, sichtbare Oberseite leicht von oben**.
- Objekte werden **über ihre Fußposition tiefensortiert** (Y-Sort). Niedrige Objekte und spätere NPCs verschwinden hinter Bäumen, Häusern und Zäunen, ohne dass diese ausgeblendet werden müssen.
- Größenverhältnisse: NPC 24 px hoch, Busch 16 px, Fels 16 px, Zaun 16 px, Baum 48 px hoch (Krone 32 px breit), Haus 80 px breit / 80 px hoch.
- Auswahl-Ecken (`assets/fx/select_corner.png`, 4 × 8 × 8 px: `white_warm`/`yellow_base` mit `ink_soft`-Kontur) markieren das angetippte Objekt mit 3 px Abstand.

---

## 6. Figuren und Tiere (Kurzregeln)

- **Figuren sind NPCs oder Stilvorlage, keine Spielfigur:** Es gibt keinen vom Spieler gesteuerten Charakter. `player.png` dient als Stilvorlage für spätere eigenständige NPCs ([camera-and-controls.md](camera-and-controls.md), Abschnitt 6).
- **Chibi-Proportion:** Kopf (mit Hut) ca. 11–12 px, Körper + Beine ca. 12 px bei 24 px Gesamthöhe.
- **Vier Blickrichtungen:** unten, oben, links, rechts. Links ist das Spiegelbild von rechts (einzige erlaubte Symmetrie).
- **Animation:** Laufzyklus `Idle → Schritt A → Idle → Schritt B` mit 8 fps; Idle ist immer Frame 0. Die Schritte bewegen nur Beine/Füße, der Oberkörper bleibt ruhig.
- **Tiere:** klein und rund, gleiche Kontur- und Farbregeln, 16 × 16 px, 3 Frames (stehen, picken, nicken), 2–3 fps.
- Kontur immer 1 px `ink_soft` (Figuren/Tiere), Innenzeichnung mit 2–3 Stufen der jeweiligen Rampe.
- Farbe der Figur: Strohhut (`yellow`), rotes Hutband (`red`), braune Haare (`hair`), blaue Kleidung (`blue`), weiße Schürze (`white_warm`), braune Stiefel (`wood`).
- Noch keine weiteren Figuren oder Tiere, bis die Standards freigegeben sind.

---

## 7. Verbindlicher Ablauf für jedes neue Asset

1. Asset-Definition in [asset-standards.md](asset-standards.md) prüfen (Größe, Ursprung, Kollision, Name).
2. Farben **nur** aus `data/palette.json` wählen; benötigt das Motiv eine neue Farbe, wird zuerst die Palette erweitert und dokumentiert – nicht heimlich im Asset.
3. Zeichnen nach [pixel-art-rules.md](pixel-art-rules.md): 1-px-Kontur, Licht oben links, 3–5 Stufen, binäres Alpha.
4. In `data/asset_manifest.json` bzw. `data/objects.json` eintragen.
5. `bun run tools/qa/check_all.ts` ausführen – **alle Prüfungen müssen grün sein**.
6. Im Browser-Build ansehen: passt das Asset neben Baum, Haus, NPC und Boden – bei 0.5×, 1.0× und 2.0×? Wenn nicht: Asset korrigieren.
7. Erst dann wird das Asset in Karte, Deko oder Spielsystem verwendet.

## 8. Was ausdrücklich verboten ist

- Isometrische Darstellung, schräge 45°-Böden, sichtbare Gebäudeseitenwände.
- Anti-Aliasing, weiche Schatten, Farbverläufe, Halbtransparenz, Unschärfe, nicht-ganzzahlige Skalierung.
- Farben außerhalb der Master-Palette, reines Schwarz (`#000000`) als Kontur.
- Zufällig generierte Texturen oder Assets, die wie aus einem anderen Spiel aussehen.
- Gemischte Pixelgrößen (z. B. 32-px-Details in 16-px-Kacheln).
- Kopien oder direkte Nachzeichnungen von Littlewood-, Pokémon- oder anderen Spielgrafiken.

## 9. Änderungen an der Bildsprache

Änderungen an Palette, Raster, Perspektive oder Konturregeln sind **Projektentscheidungen** und werden hier dokumentiert (Version erhöhen, Changelog unten). Einzelne Assets werden immer an die Bildsprache angepasst, nie umgekehrt.

### Changelog

- **1.0** – Erstfestlegung: 480×270, 16-px-Kacheln, 80-Farben-Palette, Autotile-System, zehn Referenz-Assets, Browser-Demo.
- **1.1** – Verbindliche Ergänzung Kamera/Steuerung: keine steuerbare Spielfigur (Hay-Day-Prinzip), freie Kamera mit drei pixelgenauen Zoomstufen (0.5×/1.0×/2.0×), Auswahl-Ecken für angetippte Objekte, NPCs nur als eigenständige Weltfiguren. `player.png` bleibt als NPC-Stilvorlage; Joystick- und Aktionstasten-Grafiken entfallen.
