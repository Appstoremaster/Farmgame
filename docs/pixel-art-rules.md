# Pixel-Art-Regeln

**Status:** verbindlich · Version 1.1 (pixelgenaue Zoomstufen)

## 1. Auflösung und Pixelraster

### Empfehlung mit Begründung

| Wert | Festlegung | Begründung |
| --- | --- | --- |
| Interne Auflösung | **480 × 270** (16:9) | Ganzzahlige Vielfache: 960×540 (2×), 1440×810 (3×), 1920×1080 (4×). Auf 1080p-Handys (2400×1080) ergibt das 4× mit 240 px Rand, die als erweiterte Sichtbreite genutzt werden. Lesbare HUD-Schrift ab 9–10 px. |
| Sicht | 1.0×: 30 × 16,9 Kacheln · 0.5×: 60 × 34 · 2.0×: 15 × 8 | Genug Übersicht für eine große Farm (Littlewood zeigt ca. 25–30 Kacheln Breite, GBA-Pokémon 15 × 10). Der Überblick bei 0.5× zeigt 60 × 34 Kacheln, das Detail bei 2.0× 15 × 8. |
| Kachel | **16 × 16 px** | Standard der 2D-Pixel-Art; identisch mit GBA-Metatiles; 4 px Detailpuffer für Kontur und Textur. |
| Pixelraster | 1 × 1 px, alle Grafiken auf 8-px-Raster ausgerichtet (Kacheln auf 16) | Jede Kante sitzt auf demselben Raster; keine 2-px-„Fettpixel“. |
| Skalierung | **ganzzahlig** (`scale_mode = integer`), Texturfilter **Nearest** | Keine Unschärfe, keine ungleich großen Pixel. Browser: 2×-Canvas (960×540) wird per CSS auf ganzzahlige Vielfache gebracht und mit `image-rendering: pixelated` zentriert. |
| Kamerazoom | **nur 0.5×, 1.0×, 2.0×** (Kamera-Zoom in der Welt) | Weltpixel sind immer exakt 2:1, 1:1 oder 1:2 zu logischen Pixeln → keine ungleich großen Pixel, kein Flimmern. Keine krummen Zwischenstufen (0.75×, 1.25×, 1.5×) als Endzustand. |
| Kamerarastung | Mittelpunkt so, dass `(Weltpixel − Mittelpunkt) · Zoom + Ansicht/2` ganzzahlig ist | Beim Ziehen zittert kein Pixel; bei 0.5× 2-Pixel-Schritte, bei 2.0× halbe Weltpixel. |
| Bewegung | Kamera wird per Touch/Maus gezogen (1:1 unter dem Finger), Zoom weich über ~0,2 s, Ende exakt auf der Stufe | Pixelgenaue Welt, flüssiges Schieben; keine steuerbare Spielfigur. |

### Größenverhältnisse

- **NPC-Stilvorlage 16 × 24** = 1 Kachel breit, 1,5 Kacheln hoch. Kopf (mit Hut) 11 px, Körper 13 px → Chibi-Verhältnis ca. 1 : 1. (Keine Spielfigur im Spiel.)
- **Baum 32 × 48** = 2 × 3 Kacheln Grafik, Stamm 1 Kachel Fußabdruck.
- **Haus 80 × 80** = 5 × 5 Kacheln.
- **Zaun/Busch/Fels/Stumpf/Tier 16 × 16** = 1 Kachel.
- **Schild 16 × 24** = 1 × 1,5 Kacheln.

## 2. Konturen

- **Stärke: immer 1 px.** Keine 2-px-Konturen, keine offenen Silhouetten.
- **Kein reines Schwarz.** Außenkontur von Figuren, Tieren, Zäunen und Möbeln: `ink_soft` (#2a2438). Außenkontur von Gebäuden: `ink_soft`. Vegetation: `leaf_deep` (#163a2d). Fels: `stone_deep` (#2f333f). Holz: `wood_deep` (#3b2a1e).
- **Sel-Out (farbige Innenkontur):** Kanten zwischen Materialien und Schattierungen werden mit einer **dunkleren Stufe derselben Rampe** gezeichnet, nicht mit Schwarz (z. B. Gras-Rand über Erde = `grass_dark`, Wasser-Ufer = `earth_dark`/`water_deep`).
- **Keine Kontur zwischen Himmel und Erde** (gibt es nicht) und **keine Kontur im HUD** außer Text-Außenkontur (`ink`) für Lesbarkeit.

## 3. Licht und Schatten

- **Lichtquelle: fest von oben links.** Jede Fläche ist links/oben heller und rechts/unten dunkler. Die Lichtrichtung wird nie pro Objekt geändert.
- **Farbstufen pro Material: 3–5.** Gras 4–5, Laub 5–6, Erde 4–5, Holz 4–5, Stein 4–5, Wasser 4–5, Dach 4–5, Putz 4. Jede Stufe ist eine eigene Farbe aus der Palette – **keine Farbverläufe, kein Dithering mit Fremdfarben**.
- **Harte Schatten ohne Transparenz:** Bodenschatten sind flache Ellipsen in `shadow` (#1d2f3f), 1–6 px hoch, an der Fußlinie. Sie liegen unter dem Objekt und werden nicht weichgezeichnet.
- **Eigenschatten:** Die rechte und untere Seite jedes Objekts nutzt die dunkelste Rampenstufe; die linke/obere Seite die hellste. Dachflächen: links `roof_light`/`roof_mid`, rechts `roof_dark`/`roof_deep`.
- **Kontaktschatten** unter Figuren/Tieren (Huhn, spätere NPCs): 16 × 8 px Ellipse in `shadow`, `z_index = -1`.

## 4. Alpha und Transparenz

- **Nur Alpha 0 oder 255.** Keine halbtransparenten Pixel, keine weichen Kanten, kein Anti-Aliasing.
- Der Hintergrund von Sprites ist vollständig transparent (0). Undurchsichtige Bereiche sind voll deckend (255).
- Ausnahme im HUD: Das Toast-Panel nutzt eine Godot-StyleBox mit 92 % Deckkraft (UI-Ebene, kein Pixel-Asset).
- Wasser und Schatten sind **deckende** Flächen in Palettenfarben.

## 5. Animation

| Figur | Frames | Ablauf | Tempo |
| --- | --- | --- | --- |
| NPC-Stilvorlage gehen (später) | 3 pro Richtung: Idle, Schritt A, Schritt B | Idle → A → Idle → B (Schleife) | 8 fps |
| NPC-Stilvorlage stehen | 1 (Idle = Frame 0) | – | – |
| Huhn | 3: stehen, picken, nicken | Schleife | 2,5 fps |
| Kamera-Zoomwechsel | – (Kamera, kein Sprite) | weich über ~0,2 s, Ende exakt auf 0.5×/1.0×/2.0× | – |

- Die NPC-Stilvorlage (`player.png`) hat vier Richtungen; die Gehrichtung wird aus der Bewegung bestimmt (später, NPC-KI). Im Spiel gibt es **keine** steuerbare Figur.
- Neue Animationen (z. B. Huhn füttern, Feldzustände) folgen: 3–4 Frames, 8 fps (Tiere 2–3 fps), ein Frame = Idle-Pose.
- Es gibt keine Squash-/Stretch-Animationen und keine Unterpixel-Bewegung.

## 6. Zeichenstil (für Menschen und Generator)

1. **Große, ruhige Flächen** mit wenigen, kontrollierten Texturpunkten (Gras: 5–8 kleine Halme pro Kachel, nicht mehr).
2. **Klare Silhouetten:** Jedes Objekt muss bei 1× noch als Schattenriss erkennbar sein.
3. **Texturpunkte an festen Plätzen** (Listen im Generator), damit Kacheln nahtlos wiederholbar sind und nicht wie Zufallsrauschen wirken.
4. **Schattierung in Bändern** entlang der Lichtrichtung (oben links hell → unten rechts dunkel), mit kleinen Kerben (Blattbüschel, Schindelfugen, Steinrisse) für Detail.
5. **Keine Details kleiner als 1 px**, keine „Orphan-Pixel“ außerhalb der Kontur.

## 7. Technische Durchsetzung

- Generator: `tools/art/*.ts` (Palette aus `data/palette.json`, Zeichenregeln in Code).
- QA: `bun run tools/qa/check_all.ts` prüft für jedes Asset: 8-px-Raster, Alpha 0/255, nur Master-Palette, Manifest-Größen, Kachelanschlüsse.
- Godot: `default_texture_filter=0` (Nearest), `stretch/mode=viewport`, `scale_mode=integer`, GL Compatibility.
- Web: Canvas 960×540 (2×) mit `position:absolute`, CSS ganzzahlig skaliert und zentriert, `image-rendering: pixelated`.
- Zoom nur über `CameraMath.ZOOM_STEPS` (0.5, 1.0, 2.0); Headless-Tests prüfen Rasterung und Grenzen für jede Stufe.
