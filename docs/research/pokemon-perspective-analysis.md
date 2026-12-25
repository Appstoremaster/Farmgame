# Recherche: Perspektive und Pixel-Art der klassischen GBA-Pokémon-Spiele

**Stand:** Dezember 2026 · Quellen: Pokémon-Emerald-Dekompilierung (pret/pokeemerald, pokeemerald-expansion), GBA-Dokumentation (gbadev.net, GBATEK, Porytiles-Dokumentation), Porymap-Handbuch, Community-Analysen (u. a. Crosley, Slynyrd, Lospec, Smogon). Untersucht werden **Ruby/Sapphire/Emerald** und **FireRed/LeafGreen** (3. Generation, Game Boy Advance).
**Hinweis:** Das sind fremde Spiele. Wir übernehmen nur Perspektive, Lesbarkeit und Größenlogik – keine Grafiken, keine Figuren, keine Karten.

## 1. Belegbare technische Fakten

### Auflösung und Kacheln
- GBA-Bildschirm: **240 × 160 px**, 59,73 Hz; Hardware-Kacheln 8 × 8 px, 4 bpp, indiziert (15 nutzbare Farben + Transparenz pro Palette).
- Die Overworld besteht aus **16 × 16-px-Metatiles** (2 × 2 Hardware-Kacheln). Sichtbar sind **15 × 10 Metatiles** (240/16 × 160/16).
- Karten nutzen zwei bis drei BG-Ebenen; in Emerald: BG1 = oben (vor Sprites), BG2 = Mitte (hinter Sprites), BG3 = unten. Jedes Metatile wählt zwei dieser Ebenen (`NORMAL`, `COVERED`, `SPLIT`).
- **Der Spieler und NPCs liegen zwischen mittlerer und oberer Ebene.** Baumkronen liegen auf der oberen Ebene – so läuft die Figur „hinter“ der Krone.

### Kamera
- Feste, nordwärts ausgerichtete 2D-Kamera, kein Drehen, kein Zoomen. Die Karte scrollt pixelweise mit der Figur (in Emerald 1 px pro Frame; die Kamera scrollt im selben Frame um dieselben Pixel).
- Die Figur bleibt – außer an Kartenrändern – im Blickzentrum.

### Figuren und Animation
- Spieler-Overworld-Sprite: **16 × 32 px** (`gObjectEventGraphicsInfo_BrendanNormal`, Breite 16, Höhe 32). Kleine NPCs 16 × 16, Fahrrad 32 × 32. Erlaubte Sprite-Größen insgesamt: 16 × 16, 16 × 32, 32 × 32.
- Pro Blickrichtung gibt es **3 Einzelbilder**: Stehen + zwei Schrittposen; Ost ist West gespiegelt.
- Laufzyklus Süd: `Stand → Schritt → Stand → anderer Schritt`, je 8 Ticks (≈ 134 ms pro Bild) – also 4 Animationsschritte mit 2 unterschiedlichen Schrittbildern.
- Ein Schritt = 16 px in 16 Frames (1 px/Frame, ca. 3,7 Kacheln/s). Rennen 2 px/Frame.

### Schatten
- In der Ur-Version (Vanilla) tragen Figuren **keinen dauerhaften Kontaktschatten**; der Schatten (`FLDEFF_SHADOW`) erscheint nur beim Springen über Absätze und wird danach wieder entfernt. Größen: S 8×8, M 16×8, L 32×8, XL 64×32; der Spieler nutzt M.

### Gebäude
- Häuser sind aus **3 Spalten × 4 Zeilen Metatiles** modular aufgebaut (linke Kappe / wiederholbare Mitte / rechte Kappe über vier Reihen: Dachoben, Dachunten, obere Wand, Türwand) plus Fenstervarianten. Ein Baukasten ergibt 4 oder 5 Kacheln breite Häuser.
- **Höhe:** mindestens die Hälfte Dach – 2–3 Reihen Dach über 2 Reihen Wand (32 px Wand pro Stockwerk).
- Fußabdrücke: Pokémon-Center und Poké-Mart 4×4, kleine Häuser 4×4/5×4, Spielerhaus 5×5, Labor 7×5, Arena 6×5.
- Die oberste Dachreihe ist begehbar und kollisionsfrei; die Figur kann hinter den First treten und wird von der oberen Ebene verdeckt.
- Die 3/4-Konvention: **Dachfläche von oben, Vorderwand senkrecht, keine Seitenwand**; First an der Oberkante, Traufe überhängend (Crosley; Slynyrd zur 3/4-Projektion).

### Gelände, Absätze, Kanten
- Flach ist der Normalfall: 99,7 % (Emerald) bzw. 99,8 % (FireRed) der benachbarten begehbaren Felder liegen auf derselben Höhe. Es gibt nur wenige Höhenstufen; Absätze (Ledges) sind meist einseitig von Süden nach Norden springbar.
- Absatz-Kacheln sind „Covered“ (unter der Figur gezeichnet), oben hell, an der Kante dunkel – eine helle Oberfläche über einer dunklen Lippe.

### Bäume
- Baumkronen sind das klassische Beispiel für die obere Ebene: Die Figur läuft hinter der Krone. Bäume sind auf das 16-px-Raster zugeschnitten, oft gespiegelt (halber Baum + X-Flip) und wiederholt über Reihen gesetzt.

### Farbe und Kontur
- Hardware: 16 Farben pro Palette (15 nutzbar), 13 BG-Paletten pro Karte in Gen 3, 15 nutzbare Farben pro Overworld-Sprite, 15-Bit-Farbe.
- Community-Stilregeln für Gen-3-Optik: **1-px-Konturen**, **kein Anti-Aliasing**, ca. **4 Schattierungsstufen pro Farbfamilie**, Konturen als dunklere Variante der Nachbarfarbe („Sel-Out“) statt reinem Schwarz (Smogon-Styleguide, Lospec).

## 2. Interpretation

- Der „Diorama“-Eindruck entsteht aus dem Zusammenspiel von: festem orthografischem Norden-oben-Blick, durchgehender 3/4-Schrägsicht (Dächer, Wände, Absätze), Dachflächen über mindestens der halben Gebäudehöhe, Sprites zwischen mittlerer und oberer Ebene sowie flachem Boden, bei dem Höhe nur als blockierte Kante oder Absatz gezeichnet wird.
- „3/4-Top-down“ ist eine Genre-Konvention (Slynyrd, LPC), keine von Game Freak veröffentlichte Regel.
- Das Fehlen dauerhafter Kontaktschatten in Gen 3 ist ein bewusst wahrnehmbares Stilmerkmal gegenüber moderneren Top-down-Spielen (nur Sprungschatten).

## 3. Was wir übernehmen (eigene technische Entscheidungen)

| GBA-Pokémon | Unsere Entscheidung |
| --- | --- |
| 240 × 160, 15 × 10 Kacheln | **480 × 270** (30 × 17 Kacheln): doppelte Auflösung pro Achse für mehr Übersicht und schärfere Figuren; gleiche 16-px-Kacheln |
| 16 × 16-Metatiles | 16 × 16-Kacheln mit demselben Autotile-Gedanken; zusätzlich Innen-Ecken als Overlay |
| Figur 16 × 32 | **16 × 24** als NPC-Stilvorlage (Chibi mit Hut, 1,5 Kacheln hoch); **keine steuerbare Spielfigur** – die Farm wird über die Kamera verwaltet (Ergänzung 1b) |
| 3 Frames pro Richtung (Stehen + 2 Schritte) | **3 Frames pro Richtung**, Zyklus Idle → A → Idle → B, 8 fps (Vorlage für spätere NPCs) |
| Feste Kamera ohne Zoom, folgt der Figur | **Freie Kamera** mit Ziehen und drei pixelgenauen Zoomstufen 0.5×/1.0×/2.0×, abhängig vom Zoom begrenzt (Ergänzung 1b); Perspektive bleibt 3/4-Top-down |
| Zwei BG-Ebenen für Baumkronen | **Y-Sortierung nach Fußposition** (allgemeiner für frei platzierte Objekte; gleiche Verdeckungswirkung) |
| Kein Kontaktschatten | **Harter Kontaktschatten** (`shadow`, 16 × 8) – passt zu Littlewood und macht die Fußposition auf der großen Wiese lesbar |
| Gebäude: 3 × 4-Baukasten, Dach ≥ 50 % | Eigene Häuser nach demselben Verhältnis: 5 × 5 Kacheln, Dach 38 px über 24 px Wand, Vorderwand ohne Seitenwand |
| 1-px-Kontur, Sel-Out, ca. 4 Stufen | Übernommen: 1-px-Kontur, farbige Sel-Out-Kanten, 3–5 Stufen pro Rampe |
| Absätze nur nach Süden | Ebene 0 ist flach; Absätze/Höhen erst in späterer Etappe |
| 15 Farben pro Sprite | Master-Palette mit 80 Farben und festen Rampen; jedes Asset nutzt 3–5 Stufen einer Rampe |

## 4. Nicht behauptet

- Keine Aussagen über originale Grafiken, Level oder Namen. Die genannten Zahlen stammen aus der öffentlichen Dekompilierung und Community-Dokumentation zur Analyse – nicht als Vorlage zum Kopieren.
- Die genaue Footprint-Größe von Bäumen (2×2 Metatiles) ließ sich nicht primärquelllich bestätigen.
- Aussagen zu Lichtrichtung und Konturfarbe sind Community-Konventionen, keine Entwicklerstatements.

## 5. Quellen

- pret/pokeemerald (GitHub): `include/gba/defines.h`, `include/fieldmap.h`, `include/global.fieldmap.h`, `src/field_camera.c`, `src/data/object_events/*`, `src/field_effect_helpers.c`
- rh-hideout/pokeemerald-expansion (GitHub): `object_event_graphics_info.h`, `object_event_anims.h`, `include/config/overworld.h`
- gbadev.net/gbadoc – GBA-Grafik; GBATEK; Porytiles-Dokumentation (Metatiles, Ebenen, Paletten); Porymap-Handbuch (Tileset-Editor, Elevation)
- Crosley (blakecrosley.com): „Pixel Art Structures“, „Pixel Art Elevation, Ledges & Bridges“, „Pixel Art Motion“ (Messungen an der Dekompilierung)
- Slynyrd – Pixelblog „Graphical Projections“ (3/4-Top-down); Lospec – „Using Color“ (Outlines/Sel-Out); Smogon-Styleguide (Konturen, Stufen)
- Multiverse/Archipelago-Dokumentation zu Poké-Emerald-/FRLG-Spritegrößen
