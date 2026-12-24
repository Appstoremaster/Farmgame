# Farmgame – visuelles und technisches Fundament

Ein gemütliches Pixel-Art-Farmspiel (Godot 4.8, GDScript) für **Android und Browser** aus derselben Codebasis.
Dieses Repository enthält **Etappe 1**: Recherche, verbindliche Bildsprache, Master-Palette, Tileset-System, Referenz-Assets, eine große Farm (80 × 60 Kacheln) und eine interaktive Browser-Demo.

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

Steuerung in der Demo: **WASD / Pfeiltasten** laufen · **E / Leertaste / Enter** interagieren · **Klick/Tipp** läuft zum Zielpunkt · **F2** oder Knopf „Speichern“ speichert · Knopf **„Touch“** blendet den virtuellen Joystick ein (auch am Desktop testbar).

## Godot-Befehle (Beispiel: Godot 4.8)

```bash
GODOT=/c/Users/peter/godot-tools/editor/Godot_v4.8-stable_win64_console.exe
"$GODOT" --headless --path . --import
"$GODOT" --headless --path . --script tools/godot/build_tileset.gd
"$GODOT" --headless --path . --script tools/godot/test_core.gd
"$GODOT" --headless --path . --export-release "Web" build/web/index.html
```

## Dokumentation (verbindlich)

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
- [Farm-Szene (Browser-Build)](docs/reference/farm-scene.png)

## Status

Etappe 1 ist umgesetzt und geprüft. **Vor Etappe 2 (Farmmechanik) wird die Freigabe des Nutzers abgewartet.**
Die Farm enthält nur Umgebung, Kollision, Kamera, Tiefensortierung, Interaktion mit Text und ein vorbereitetes Speichersystem – noch keine Landwirtschafts-, Tier-, Inventar- oder Wirtschaftssysteme.
