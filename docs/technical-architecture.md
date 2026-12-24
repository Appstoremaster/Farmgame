# Technische Architektur

**Status:** verbindlich · Version 1.0
**Engine:** Godot 4.8 (stabil), GDScript, Renderer **GL Compatibility** (läuft auf Desktop, Android und im Browser).

## 1. Ziele

- **Eine Codebasis** für Android und Browser. Keine zweite Webversion, keine getrennten Spiellogiken.
- **Saubere Schichten:** Daten (JSON) → Regeln (reine GDScript-Klassen) → Darstellung (Szenen, Knoten) → Steuerung (eine gemeinsame Eingabelogik).
- **Datengetrieben:** Karte, Objekte, Palette und Tileset sind Daten. Neue Inhalte brauchen möglichst keinen Kerncode.
- **Erweiterbar, aber überschaubar:** wenige Szenen, klare Aufgaben pro Skript.

## 2. Projektstruktur

```
project.godot            Godot-Projekt (480×270, viewport, integer, Nearest, GL Compatibility)
export_presets.cfg       Presets "Web" (nothreads) und "Android"
scenes/main.tscn         Hauptszene: Main, Camera, HUD
scripts/
  main.gd                Einstieg: baut Welt, Kamera, HUD, Speichern, Interaktion
  autoload/controls.gd   Autoload "Controls": Tastatur, Touch, Joystick, Interaktions- und Speicher-Buttons
  autoload/save_manager.gd Autoload "SaveManager": versioniertes, atomares Speichern unter user://
  core/autotiler.gd      Reine Autotile-Logik (Masken, Kachelkoordinaten, Grasvarianten, Innen-Ecken)
  world/farm_world.gd    Baut die Karte aus data/maps/farm.json: TileMapLayer, Objekte, Spawn, Interaktion
  world/prop.gd          Datengetriebenes Objekt: Sprite, Kollision, Animation, Interaktionstext
  player/player.gd       CharacterBody2D: Bewegung, Blickrichtungen, Animation, Klick-Ziel, Zustand
  ui/hud.gd              Ortsname, Hinweis, Toast, Speichern/Touch-Knöpfe, virtueller Joystick
data/                    Palette, Manifest, Objektdefinitionen, Karte
resources/tilesets/      farm_tileset.tres (Atlas 16×8, Wasser mit Kollision)
assets/                  Alle Grafiken
tools/                   Generatoren (art, map), QA, Godot-Werkzeuge, Webserver
docs/                    Verbindliche Standards und Recherche
build/web/               Exportierter Browser-Build (nicht im Repository)
```

## 3. Datenfluss

```
data/palette.json ──► tools/art/generate_assets.ts ──► assets/**.png + data/asset_manifest.json + docs/reference/asset-overview.png
tools/map/generate_farm_map.ts ──► data/maps/farm.json
assets/terrain/terrain_atlas.png ──► tools/godot/build_tileset.gd ──► resources/tilesets/farm_tileset.tres

zur Laufzeit:
main.gd ──► FarmWorld (liest farm.json + objects.json)
              ├─ Ground/Overlay: TileMapLayer + Autotiler (Masken, Innen-Ecken, Deko)
              ├─ Objects (y_sort): Prop-Instanzen aus objects.json
              └─ Player (CharacterBody2D, AnimatedSprite2D aus player.png)
main.gd ──► Camera2D folgt Player; HUD zeigt Ort/Toast; Controls liefert Eingaben
main.gd ──► SaveManager speichert/lädt { map, player{x,y,facing} }
```

## 4. Kernsysteme

### Autotiler (`scripts/core/autotiler.gd`, `class_name Autotiler`)
Reine statische Funktionen ohne Szenenabhängigkeit: `terrain_for_char`, `neighbors_mask`, `tile_coords`, `grass_variant`, `inner_corner_overlays`. Headless testbar (`tools/godot/test_core.gd`, 497 Prüfungen).

### FarmWorld (`scripts/world/farm_world.gd`, `class_name FarmWorld`)
Lädt Karte und Objektdefinitionen, baut Layer (`Ground`, `Overlay`, `Objects` mit Y-Sort), füllt Kacheln, spawnt Props und Spieler. `find_interactable(pos)` liefert den Text des nächsten Objekts in Reichweite. `get_camera_limits()` liefert die Kartengrenzen. **Neue Gebiete** = neues `FarmWorld`-artiges Skript oder Parametrisierung mit anderer Kartendatei, gleiches Tileset-System.

### Prop (`scripts/world/prop.gd`, `class_name Prop`)
Wird vollständig aus `objects.json` konfiguriert: Textur, Frame-Größe, Einzelbild (`frame`) oder Animation (`frames`, `fps`), Kollision (`StaticBody2D` Layer 1), Interaktionstext und -radius. `set_flipped(true)` spiegelt das Sprite (Bäume).

### Player (`scripts/player/player.gd`, `class_name Player`)
`CharacterBody2D` (Layer 2, Maske 1), Kollisionsrechteck 10 × 8 an den Füßen, Sprite 16 × 24, Kontaktschatten (`z_index = -1`), `AnimatedSprite2D` mit `SpriteFrames` aus `player.png` (4 Animationen × 4 Frames `[Idle, A, Idle, B]`, 8 fps). Bewegung 64 px/s (4 Kacheln/s):

- **Tastatur/Joystick:** `Controls.get_move_vector()` (WASD, Pfeiltasten, virtueller Joystick), 4-Richtungs-Blick aus der dominanten Achse.
- **Klick/Tipp:** setzt `move_target` in Weltkoordinaten; die Figur läuft gerade darauf zu und stoppt an Hindernissen (`get_slide_collision_count() > 0`).
- **Zustand:** `get_state()` / `apply_state()` für das Speichersystem.

### Controls (Autoload)
Einzige Eingabeschnittstelle: `get_move_vector()` (Tastatur + `joy_vector`), Signale `interact_requested` (E, Leertaste, Enter, Aktionstaste), `save_requested` (F2, Speichern-Knopf), `touch_detected` (erste Berührung blendet Touch-Steuerung ein).

### HUD (`scripts/ui/hud.gd`, `class_name Hud`)
Baut die Oberfläche im Code: Ortsname oben links, Hinweis unten links (blendet nach 10 s aus), Toast (2,6 s mit Ausblendung), Knöpfe „Touch“ (schaltet die Touch-Steuerung auch am Desktop ein/aus) und „Speichern“ oben rechts. Touch-Steuerung: virtueller Joystick (64 × 64 px Bereich unten links, Radius 20 px, funktioniert mit Touch **und** Maus) und Aktionstaste (40 × 40 px unten rechts). Sie erscheint automatisch auf Mobilgeräten / bei der ersten Berührung.

### SaveManager (Autoload)
Versioniertes JSON-Schema unter `user://farm_save.json`:

```json
{ "map": "farm", "player": { "x": 264.0, "y": 286.0, "facing": "down" }, "save_version": 1, "saved_at": 1798150000.0 }
```

- **Atomar:** erst `farm_save.tmp` schreiben, dann umbenennen.
- **Migration:** `_migrate()` hebt ältere `save_version` an (Version 1 = Startschema).
- **Keine Knoten serialisiert**, nur einfache Werte.
- Gespeichert wird: F2/Knopf, automatisch alle 8 s nach ≥ 24 px Bewegung und beim Schließen/Pausieren (`NOTIFICATION_WM_CLOSE_REQUEST`, `NOTIFICATION_APPLICATION_PAUSED`). Beim Start wird die Position wiederhergestellt (Toast „Willkommen zurück!“).
- Web: `user://` liegt in IndexedDB (`/userfs`), Android: App-Datenordner.

## 5. Darstellung und Skalierung

| Einstellung | Wert | Zweck |
| --- | --- | --- |
| `window/size/viewport_width/height` | 480 × 270 | logische Auflösung |
| `window/size/window_width/height_override` | 960 × 540 | Desktop-Fenster (2×) und Web-Canvas (2×) |
| `window/stretch/mode` | `viewport` | Welt wird in 480×270 gerendert, dann skaliert |
| `window/stretch/aspect` | `keep_height` | Höhe immer 270; Breite folgt dem Seitenverhältnis |
| `window/stretch/scale_mode` | `integer` | ganzzahlige Skalierung (Desktop, Android) |
| `textures/canvas_textures/default_texture_filter` | `0` (Nearest) | keine Unschärfe |
| `window/handheld/orientation` | `4` (Sensor-Querformat) | Android immer Landschaft |

**Browser:** Web-Preset „Web“ mit `variant/thread_support=false` (keine COOP/COEP-Header nötig), `canvas_resize_policy=1` (Projektgröße, also 960×540-Canvas = 2× logisch), `image-rendering: pixelated` und ein kleines Skript im `Head Include`, das den Canvas auf das größte **ganzzahlige** Vielfache von 960×540 setzt und zentriert (bei zu kleinen Fenstern proportional verkleinert). Ergebnis: pixelgenau auf jedem Bildschirm, identische Spiellogik wie Android.

## 6. Build- und Prüfbefehle

```bash
# Assets und Karte erzeugen (Bun)
bun run tools/art/generate_assets.ts
bun run tools/map/generate_farm_map.ts
bun run tools/qa/check_all.ts

# Godot (Beispielpfad der Konsole)
GODOT=/c/Users/peter/godot-tools/editor/Godot_v4.8-stable_win64_console.exe
"$GODOT" --headless --path . --import
"$GODOT" --headless --path . --script tools/godot/build_tileset.gd
"$GODOT" --headless --path . --script tools/godot/test_core.gd
"$GODOT" --headless --path . --quit-after 100          # Smoke-Test der Hauptszene
"$GODOT" --headless --path . --export-release "Web" build/web/index.html

# Browser-Vorschau (lokal)
bun run tools/serve_web.ts      # http://127.0.0.1:8787/

# Öffentliche Vorschau aktualisieren (GitHub Pages, Branch gh-pages = Inhalt von build/web)
# build/web in einen gh-pages-Branch kopieren, .nojekyll anlegen, pushen.
# Live-URL: https://appstoremaster.github.io/Farmgame/
```

Export-Templates (Godot 4.8): `web_nothreads_release.zip`, `web_nothreads_debug.zip`, `android_release.apk`, `android_debug.apk`, `version.txt` unter `%APPDATA%/Godot/export_templates/4.8.stable/`.

## 7. Android-Export

Das Preset „Android“ ist vorbereitet: Paket `com.appstoremaster.farmgame`, App-Name „Farmgame“, arm64-v8a + armeabi-v7a, Querformat, GL Compatibility, gleiche Datenfilter wie Web. Für eine APK/AAB sind zusätzlich nötig (auf dem Entwicklerrechner, nicht im Repository):

1. Android SDK + JDK 17 (Godot Editor → Einstellungen → Export → Android: SDK-Pfad, Debug-Keystore).
2. Optional: eigener Release-Keystore in der Godot-Exportverwaltung.
3. Export: `godot --headless --path . --export-debug "Android" build/android/Farmgame.apk` (oder Release/AAB über den Editor).

Die Spielbasis ist identisch: dieselbe Hauptszene, dieselbe Karte, dieselbe Steuerung (`Controls`), dasselbe Speichersystem. Die Touch-Steuerung ist bereits implementiert und wird auf Mobilgeräten automatisch eingeblendet.

## 8. Web-Einschränkungen (geprüft)

- **Kein Threads-Export:** vermeidet SharedArrayBuffer und damit spezielle Server-Header; funktioniert auf jeder statischen Hosting-Umgebung.
- **Renderer:** GL Compatibility / WebGL 2 (in Chromium und mobilen Browsern verbreitet). Kein Forward+/Vulkan im Browser.
- **Dateigröße:** `index.wasm` ca. 32 MB, `index.pck` ca. 115 KB. Ladezeit lokal unter 1 s; bei öffentlichem Hosting hilft gzip/brotli (Server-Konfiguration).
- **Speichern:** `user://` → IndexedDB. Im Test geprüft: Speichern (F2/Knopf) schreibt `farm_save.json`, Neuladen stellt die Position wieder her.
- **Audio:** im Prototyp nicht verwendet (kein Audio-Bus nötig).
- **Vollbild/Tastatur:** Maus-Klick und Tastatur funktionieren; Touch-Steuerung lässt sich mit dem „Touch“-Knopf auch am Desktop testen.

## 9. Erweiterbarkeit

- **Neues Gebiet:** neue Kartendatei im selben JSON-Format, neue `data/maps/<id>.json`, Szene/Skript nach dem Muster `FarmWorld`; Tileset bleibt.
- **Neues Objekt:** Eintrag in `objects.json` + PNG; keine Codeänderung.
- **Neues Terrain:** Checkliste in [tileset-system.md](tileset-system.md).
- **Neue Spielsysteme (später):** eigene reine Regelklassen unter `scripts/core/` (ohne Knoten), Szenen nur als Darstellung, Daten in `data/`. EventBus nur für seltene globale Ereignisse.
- **Höhenstufen** (Littlewood-Stil) sind bewusst nicht enthalten; sie sind Etappe 5 der Roadmap.
