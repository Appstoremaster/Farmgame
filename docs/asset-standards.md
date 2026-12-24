# Asset-Standards

**Status:** verbindlich · Version 1.0

## 1. Projektstruktur

```
assets/terrain/      Tilesets (terrain_atlas.png)
assets/objects/      Weltobjekte (tree, bush, fence, farmhouse, rock, stump, sign, chicken)
assets/characters/   Spielfiguren (player.png)
assets/fx/           Effekte (shadow.png)
assets/ui/           HUD- und Touch-Grafiken (joystick_base, joystick_knob, button_interact)
data/palette.json    Master-Palette (Quelle der Wahrheit)
data/asset_manifest.json  Größen & Typen aller Assets (vom Generator geschrieben)
data/objects.json    Objektdefinitionen (Textur, Kollision, Interaktion, Animation)
data/maps/farm.json  Karte der Farm (vom Karten-Generator geschrieben)
docs/                Verbindliche Dokumente und Referenzgrafiken
resources/tilesets/  Godot-TileSet (aus dem Atlas gebaut)
scenes/              Hauptszene
scripts/             Godot-Skripte (autoload, core, world, player, ui)
tools/art/           Asset-Generator (Bun/TypeScript)
tools/map/           Karten-Generator
tools/qa/            Automatische Qualitätskontrolle
tools/godot/         Headless-Werkzeuge (Tileset-Bau, Kern-Tests)
build/web/           Exportierter Browser-Build (nicht im Repository)
```

## 2. Benennung

- Dateien und Ordner: **klein, snake_case**, nur `a–z`, `0–9`, `_` (`terrain_atlas.png`, `button_interact.png`).
- Ein Asset pro Datei; Spritesheets für Animationen und Kachelsätze.
- Godot-Knoten und Szenen: `snake_case`-Dateien, Klassennamen in `PascalCase` (`FarmWorld`, `Player`, `Prop`, `Autotiler`, `Hud`).
- Daten-IDs: stabile `snake_case`-Strings (`farmhouse`, `fence_gate`, `tree`).

## 3. Größen und Raster

| Kategorie | Breite × Höhe | Raster | Alpha |
| --- | --- | --- | --- |
| Tileset | Vielfache von 16 | Kacheln 16 × 16 | deckend außer Overlay-Reihe 5 und Reserve-Reihe 7 |
| Sprites (Objekte) | Vielfache von 8, max. 32 × 48 (Gebäude bis 80 × 80) | 1 px, 8-px-Raster | transparent, nur 0/255 |
| Spritesheets | Spalten × Zeilen, Frame = `size` | feste Frame-Größe | transparent, nur 0/255 |
| UI | Vielfache von 8, mind. 16 × 16 | 1 px | transparent, nur 0/255 |
| Effekte | Vielfache von 8 | 1 px | transparent, nur 0/255 |

Aktuelle Referenz-Assets: siehe `data/asset_manifest.json`. Jede Abweichung von Breite/Höhe gegenüber dem Manifest ist ein QA-Fehler.

## 4. Spritesheets

| Sheet | Größe | Spalten | Zeilen | Reihenfolge |
| --- | --- | --- | --- | --- |
| `player.png` | 48 × 96 | 3 Frames | 4 Reihen | Reihen: unten, oben, links, rechts · Spalten: Idle, Schritt A, Schritt B |
| `chicken.png` | 48 × 16 | 3 Frames | 1 | stehen, picken, nicken |
| `fence.png` | 64 × 16 | 4 Einzelbilder | 1 | 0 horizontal · 1 vertikal · 2 Pfosten · 3 Gatter |
| `terrain_atlas.png` | 256 × 128 | 16 | 8 | siehe [tileset-system.md](tileset-system.md) |

## 5. Ursprung und Kollision

- **Alle Weltobjekte und die Figur:** Ursprung = **Fußmitte** (bottom center). Das ist die Y-Sortier- und Kollisionslinie.
- Grafik wird von der Fußmitte aus nach oben gezeichnet (`Sprite2D.centered = false`, Position `(-w/2, -h)`).
- **Kollisionsrechteck** in `data/objects.json` relativ zum Ursprung: `{ "x": links, "y": oben, "w": breite, "h": höhe }`. Es deckt nur den festen Fußbereich ab (Stamm, Wandbasis, Pfosten), nicht die gesamte Grafik.
- Kollisionslayer: `1` = Hindernisse (Objekte, Wasser), `2` = Spieler (Maske 1). Objekte sind `StaticBody2D` mit Layer 1, Maske 0.
- **Interaktion:** `interact` (Text) und `interact_radius` (Pixel vom Ursprung). Die Figur interagiert mit dem nächsten Objekt in Reichweite (Standard: E / Leertaste / Enter / Aktionstaste).

## 6. Objektdefinition (`data/objects.json`)

```jsonc
"sign": {
  "texture": "res://assets/objects/sign.png",
  "size": [16, 24],            // Frame-Größe in Pixeln
  "frame": 0,                  // optional: Einzelbild aus einem Sheet (Zaunteile)
  "frames": 1,                 // optional: Animations-Frames
  "fps": 0,                    // optional: Animationsgeschwindigkeit
  "solid": true,               // Kollision ja/nein
  "collision": { "x": -3, "y": -6, "w": 6, "h": 6 },
  "interact": "Willkommen auf deiner Farm!",
  "interact_radius": 18
}
```

Pflichtfelder: `texture`, `size`, `solid`, `interact`, `interact_radius`. Neue Objekte brauchen **keinen Code** – nur einen Eintrag hier (und ggf. in der Karte/Generator).

## 7. Qualitätskontrolle (automatisiert)

`bun run tools/qa/check_all.ts` prüft:

1. **Größen** gegen `asset_manifest.json` und Raster (8/16 px).
2. **Alpha:** PNG ist 8-Bit-RGBA; Alpha nur 0 oder 255; Tileset deckend außer Overlay-Reihen; Sprites mit transparentem Hintergrund.
3. **Pixelraster:** Spritesheets teilbar durch Spalten/Zeilen; Tileset teilbar durch 16.
4. **Palette:** jedes undurchsichtige Pixel liegt in `data/palette.json`.
5. **Namenskonvention:** erlaubte Ordner, snake_case, nur PNG, Manifest vollständig.
6. **Kachelanschlüsse:** für alle Terrains und Masken haben offene Seiten einen Rand, geschlossene Seiten keinen; Blockmitte ist Terrain; Innen-Ecken sind Overlays.
7. **Karte:** Größe 80 × 60, nur bekannte Zeichen, Mindestflächen, bekannte Objekttypen, Texturen vorhanden, Startpunkt begehbar, Waldrand geschlossen, Deko nur auf Gras.
8. **Fehlende Ressourcen:** alle `res://`-Pfade in Skripten, Szenen und Projekt existieren.
9. **Browser:** GL Compatibility, viewport + integer, Nearest, Web-Preset ohne Threads, Canvas-Policy, `pixelated`, JSON im Export, Build-Dateien vorhanden und Karte/Atlas im PCK.
10. **Android:** Querformat, Paketname, arm64, Touch-Steuerung vorhanden.
11. **Dokumentation:** alle verbindlichen Dokumente und Referenzgrafiken vorhanden.

Ergebnis muss lauten: `Fehler: 0`. Zusätzlich: `godot --headless --path . --script tools/godot/test_core.gd` (Autotiler + Speichern) und ein Smoke-Lauf (`godot --headless --path . --quit-after 100`).

## 8. Referenzgrafiken

- `docs/reference/asset-overview.png` – alle Assets nebeneinander, 3× pixelgenau, mit Palettenfeldern.
- `docs/reference/farm-scene.png` – Screenshot aus dem laufenden Browser-Build (Startposition).
- Interaktive Referenz: Browser-Build (`bun run tools/serve_web.ts`, dann `http://127.0.0.1:8787/`).
