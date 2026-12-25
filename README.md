# Farmgame – visuelles und technisches Fundament

Ein gemütliches Pixel-Art-Farmspiel (Godot 4.8, GDScript) für **Android und Browser** aus derselben Codebasis.
Dieses Repository enthält **Etappe 1 + 1b**: Recherche, verbindliche Bildsprache, Master-Palette, Tileset-System, Referenz-Assets, eine große Farm (80 × 60 Kacheln) und eine interaktive Browser-Demo mit **freier Kamera** (Hay-Day-Prinzip, **keine steuerbare Spielfigur**).

![Farm-Szene](docs/reference/farm-scene.png)

## Browser-Demo online

**Direkt spielbar:** https://appstoremaster.github.io/Farmgame/

Der Branch `gh-pages` enthält denselben Web-Export (`build/web`), der aus `main` erzeugt wird. Es gibt keine eigene Webversion.

## Schnellstart

```bash
# 1. Browser-Build starten (Bun)
bun run tools/serve_web.ts          # → http://127.0.0.1:8787/

# 2. Alles neu erzeugen und prüfen
bun run tools/art/generate_assets.ts
bun run tools/map/generate_farm_map.ts
bun run tools/qa/check_all.ts
```

Steuerung in der Demo:

| Eingabe | Wirkung |
| --- | --- |
| Ziehen (1 Finger) / linke Maustaste ziehen | Karte bewegen (mit sanfter Trägheit) |
| 2 Finger Pinch / Mausrad / Knöpfe „−“ „+“ | Zoomen zwischen drei pixelgenauen Stufen (0.5× · 1.0× · 2.0×) |
| Tippen / Klicken | Objekt auswählen (Auswahl-Ecken + Info) |
| WASD / Pfeiltasten | Karte bewegen |
| + / − | Zoomen |
| R / Pos1 | Ansicht zurücksetzen |
| F2 oder Knopf „Speichern“ | Spielstand speichern (Kamerastand) |

Es gibt **keine Spielfigur** und kein virtuelles Steuerkreuz. Die vollständige Regel steht in [Kamera, Spielprinzip und Steuerung](docs/camera-and-controls.md).

## Godot-Befehle (Beispiel: Godot 4.8)

```bash
GODOT=/c/Users/peter/godot-tools/editor/Godot_v4.8-stable_win64_console.exe
"$GODOT" --headless --path . --import
"$GODOT" --headless --path . --script tools/godot/build_tileset.gd
"$GODOT" --headless --path . --script tools/godot/test_core.gd
"$GODOT" --headless --path . --export-release "Web" build/web/index.html
```

## Dokumentation (verbindlich)

- [Kamera, Spielprinzip und Steuerung](docs/camera-and-controls.md) **(neu, verbindliche Ergänzung)**
- [Visual Style Bible](docs/visual-style-bible.md)
- [Perspektive und Kamera](docs/perspective-and-camera.md)
- [Pixel-Art-Regeln](docs/pixel-art-rules.md)
- [Master-Palette](docs/master-palette.md)
- [Tileset-System](docs/tileset-system.md)
- [Asset-Standards](docs/asset-standards.md)
- [Technische Architektur](docs/technical-architecture.md)
- [Entwicklungs-Roadmap](docs/development-roadmap.md)
- [Recherche Littlewood](docs/research/littlewood-analysis.md)
- [Recherche GBA-Pokémon](docs/research/pokemon-perspective-analysis.md)

## Referenzgrafiken

- [Asset-Übersicht](docs/reference/asset-overview.png)
- [Farm-Startansicht (Browser-Build)](docs/reference/farm-scene.png)
- [Farm-Überblick bei 0.5×](docs/reference/farm-overview.png)
- [Farm-Detail bei 2.0×](docs/reference/farm-detail.png)

## Status

Etappe 1 und Etappe 1b sind umgesetzt und geprüft. **Vor Etappe 2 (Farmmechanik) wird die Freigabe des Nutzers abgewartet.**
Aktuell läuft die visuelle Überarbeitung der Farm-Karte (Etappe 1c, nur Optik): **Punkt 1 (Terrain)** ist mit den vorhandenen Grafiken umgesetzt (organische Bodenformen, vier dezente Grasvarianten); die Punkte 2–7 warten auf fehlende Assets und die Freigabe durch den Nutzer (siehe [Entwicklungs-Roadmap](docs/development-roadmap.md)).
Die Farm enthält nur Umgebung, Kollision, freie Kamera mit Zoom, Tiefensortierung, Objektauswahl mit Info und ein vorbereitetes Speichersystem – noch keine Landwirtschafts-, Tier-, Inventar- oder Wirtschaftssysteme.
