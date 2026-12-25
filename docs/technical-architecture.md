# Technische Architektur

**Status:** verbindlich · Version 1.1 (freie Kamera, Gesten-Steuerung, Auswahl; keine Spielfigur)
**Engine:** Godot 4.8 (stabil), GDScript, Renderer **GL Compatibility** (läuft auf Desktop, Android und im Browser).

## 1. Ziele

- **Eine Codebasis** für Android und Browser. Keine zweite Webversion, keine getrennten Spiellogiken.
- **Saubere Schichten:** Daten (JSON) → Regeln (reine GDScript-Klassen) → Darstellung (Szenen, Knoten) → Steuerung (eine gemeinsame Eingabelogik).
- **Datengetrieben:** Karte, Objekte, Palette und Tileset sind Daten. Neue Inhalte brauchen möglichst keinen Kerncode.
- **Kamera und Steuerung sind eigenständige Systeme** ohne Abhängigkeit von einer Spielfigur (siehe [camera-and-controls.md](camera-and-controls.md)).
- **Erweiterbar, aber überschaubar:** wenige Szenen, klare Aufgaben pro Skript.

## 2. Projektstruktur

```
project.godot              Godot-Projekt (480×270, viewport, integer, Nearest, GL Compatibility)
export_presets.cfg         Presets "Web" (nothreads) und "Android"
scenes/main.tscn           Hauptszene: Main, Camera (CameraRig), HUD
scripts/
  main.gd                  Einstieg: baut Welt, Kamera, HUD; verbindet Eingaben, Auswahl, Speichern
  autoload/controls.gd     Autoload "Controls": Gestenerkennung (Touch, Maus, Tastatur) → Absichten
  autoload/save_manager.gd Autoload "SaveManager": versioniertes, atomares Speichern unter user://
  core/autotiler.gd        Reine Autotile-Logik (Masken, Kachelkoordinaten, Grasvarianten, Innen-Ecken)
  core/camera_math.gd      Reine Kamera-Mathematik (Zoomstufen, Grenzen, Raster, Bildschirm ↔ Welt)
  core/camera_rig.gd       Camera2D: Ziehen, Trägheit, Pinch, Zoomstufen, Ankerpunkt, Grenzen, Zustand
  world/farm_world.gd      Baut die Karte aus data/maps/farm.json: TileMapLayer, Objekte, Auswahl, Pixeltreffer
  world/prop.gd            Datengetriebenes Objekt: Sprite, Kollision, Animation, Label, Pixeltreffer
  world/selection_marker.gd Auswahl-Ecken um das gewählte Objekt
  ui/hud.gd                Ortsname, Hinweis, Toast, Speichern, Zoomknöpfe, Safe Areas
data/                      Palette, Manifest, Objektdefinitionen, Karte
resources/tilesets/        farm_tileset.tres (Atlas 16×8, Wasser mit Kollision)
assets/                    Alle Grafiken
tools/                     Generatoren (art, map), QA, Godot-Werkzeuge, Webserver
docs/                      Verbindliche Standards und Recherche
build/web/                 Exportierter Browser-Build (nicht im Repository)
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
              └─ Selection: SelectionMarker (Auswahl-Ecken, z_index 60)
main.gd ──► CameraRig (Camera2D, frei, ohne Figur)
main.gd ──► HUD (Ort, Hinweis, Toast, Speichern, Zoom ±, Safe Area)
main.gd ──► SaveManager speichert/lädt { map, camera{x,y,zoom_index} }

Eingaben:
Touch / Maus / Tastatur ──► Controls (Gesten) ──► pan/pinch/zoom/key_pan ──► CameraRig
                                              └─► tap_gesture ──► main._on_tap ──► CameraRig.world_at_screen ──► FarmWorld.pick_prop ──► Auswahl + Toast
```

## 4. Kernsysteme

### Autotiler (`scripts/core/autotiler.gd`, `class_name Autotiler`)
Reine statische Funktionen ohne Szenenabhängigkeit: `terrain_for_char`, `neighbors_mask`, `tile_coords`, `grass_variant`, `inner_corner_overlays`. Headless getestet (`tools/godot/test_core.gd`).

### CameraMath (`scripts/core/camera_math.gd`, `class_name CameraMath`)
Reine statische Funktionen: `ZOOM_STEPS = [0.5, 1.0, 2.0]`, `visible_world_size`, `clamp_center` (dynamische Grenzen je Zoom und Ansichtsgröße), `snap_center` (Rastung auf ganze logische Pixel), `clamp_and_snap`, `screen_to_world`, `world_to_screen`, `pan_to_world_delta`, `step_zoom_index`, `nearest_zoom_index`, `is_pixel_perfect_zoom`. Headless getestet.

### CameraRig (`scripts/core/camera_rig.gd`, `class_name CameraRig extends Camera2D`)
- **Zustand:** `world_size`, `home_center`, `zoom_index`, `target_zoom`, `zoom` (Vector2), `_velocity` (Trägheit), Anker (`_anchor_world`, `_anchor_screen`), Pinch-Sitzung (`_pinching`, `_pinch_base_index`, `_pinch_accum`).
- **Eingänge:** `apply_pan(screen_delta, delta)`, `end_pan()`, `begin_pinch()`, `pinch_update(mid, factor, mid_delta)`, `end_pinch()`, `zoom_step(direction, anchor_screen)`, `key_pan(direction, delta)`, `reset_view()`.
- **Ablauf je Bild:** Trägheit auslaufen lassen (nach 60 ms Ruhe, Dämpfung 6/s, max. 900 px/s, bis 0,9 s), Zoom weich zur Zielstufe führen (18/s, Ende exakt) und dabei den Ankerpunkt festhalten, Position begrenzen und rasten.
- **Pinch-Schwellen:** Streckung ≥ 1,3× = eine Stufe hinein (≥ 1,69× = zwei), ≤ 1/1,3 = eine Stufe heraus.
- **Abfragen:** `world_at_screen`, `screen_of_world`, `screen_center`, `get_state`, `apply_state`. `Camera2D.position_smoothing_enabled = false` (die eigene Rastung übernimmt die Glättung; Godots eingebaute Glättung würde die Pixel rasten).
- **Testhilfe:** `override_view_logical` erlaubt feste Ansichtsgrößen in Headless-Tests.

### Controls (`scripts/autoload/controls.gd`, Autoload)
Einzige Eingabeschnittstelle; arbeitet mit `_unhandled_input`, damit HUD-Knöpfe Vorrang haben.
- **Zustände:** `NONE`, `UNDECIDED` (Finger/Maustaste unten, noch keine Bewegung), `PAN` (Bewegung > `TAP_SLOP = 8` logische Pixel), `PINCH` (2 Finger).
- **Signale:** `pan_gesture(delta_screen)`, `pan_ended`, `pinch_started`, `pinch_gesture(mid_screen, factor, mid_delta)`, `pinch_ended`, `tap_gesture(screen_pos)`, `zoom_requested(direction, anchor_screen)`, `zoom_button(direction)`, `key_pan(direction, delta)`, `reset_view_requested`, `save_requested`.
- **Tippen:** nur beim Loslassen, Bewegung ≤ 8 px, Dauer ≤ 0,5 s; wer zieht, löst kein Tippen aus.
- **Tastatur:** WASD/Pfeile (Abfrage in `_process`), +/−, R/Pos1, F2.
- **Maus-Sicherheitsnetz:** Ist die linke Taste außerhalb des Fensters losgelassen worden, beendet `_process` die Geste; Fokusverlust/Pause beendet alle Gesten (`_cancel_all`).

### FarmWorld (`scripts/world/farm_world.gd`, `class_name FarmWorld`)
Lädt Karte und Objektdefinitionen, baut Layer (`Ground`, `Overlay`, `Objects` mit Y-Sort, `Selection`), füllt Kacheln, spawnt Props. **Kein Spieler.** `pick_prop(welt_pos)` liefert das vorderste auswählbare Objekt, dessen sichtbare Pixel getroffen wurden; `select_prop` / `clear_selection` steuern die Auswahl-Ecken; `world_size_px()` liefert die Kartengröße. **Neue Gebiete** = neues `FarmWorld`-artiges Skript oder Parametrisierung mit anderer Kartendatei, gleiches Tileset-System.

### Prop (`scripts/world/prop.gd`, `class_name Prop`)
Wird vollständig aus `objects.json` konfiguriert: Textur, Frame-Größe, Einzelbild (`frame`) oder Animation (`frames`, `fps`), Kollision (`StaticBody2D` Layer 1), **`label`** (Anzeigename), **`selectable`** (auswählbar), `interact` (Text), `interact_radius` (Altfeld). `contains_point(welt_pos)` prüft sichtbare Pixel (Alpha > 0 im Frame, mit Spiegelung; Bilder werden pro Textur zwischengespeichert). `get_bounds_rect()` liefert das Sprite-Rechteck für die Auswahl-Ecken. `set_flipped(true)` spiegelt das Sprite (Bäume).

### SelectionMarker (`scripts/world/selection_marker.gd`, `class_name SelectionMarker`)
Zeichnet vier Auswahl-Ecken (`assets/fx/select_corner.png`, 32 × 8 = 4 Frames à 8 × 8) um `Prop.get_bounds_rect().grow(3)`; `z_index = 60`; Pixelpositionen auf dem 1-px-Raster.

### HUD (`scripts/ui/hud.gd`, `class_name Hud`)
Baut die Oberfläche im Code: Ortsname oben links, „Speichern“ oben rechts, Hinweis unten links (blendet nach 16 s aus; Touch- oder Maus-Text), Zoomknöpfe „−“/„+“ unten rechts, Toast oben mitte (3,2 s mit Ausblendung, auch für Objektinfo). **Safe Area:** `_apply_safe_area()` setzt die Ränder des Root-Controls aus `DisplayServer.get_display_safe_area()` (nur Mobilgeräte; auf Web/Desktop 0) und rechnet bei `size_changed` neu. Kein Joystick, keine Aktionstaste.

### SaveManager (Autoload)
Versioniertes JSON-Schema unter `user://farm_save.json`, **Version 2**:

```json
{ "map": "farm", "camera": { "x": 320.0, "y": 250.0, "zoom_index": 1 }, "save_version": 2, "saved_at": 1798156507.0 }
```

- **Atomar:** erst `farm_save.tmp` schreiben, dann umbenennen.
- **Migration:** `_migrate()` – v0 → v1 (Startschema), v1 → v2 entfernt `player` (Spielfigur entfällt); Karte bleibt, Kamera startet ohne `camera`-Feld in der Startansicht. Unbekannte oder alte `zoom_index`-Werte werden in `CameraRig.apply_state` auf gültige Stufen begrenzt.
- **Keine Knoten serialisiert**, nur einfache Werte.
- Gespeichert wird: F2/„Speichern“, automatisch alle 8 s bei geändertem Zoom oder ≥ 12 px Kamerabewegung und beim Schließen/Pausieren (`NOTIFICATION_WM_CLOSE_REQUEST`, `NOTIFICATION_APPLICATION_PAUSED`). Beim Start wird der Kamerastand wiederhergestellt (Toast „Willkommen zurück!“).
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

**Zoom im Bild:** Die Kamera zoomt **innerhalb** der 480×270-Welt (Kamera-Zoom), nicht per CSS. Bei 0.5× zeigt ein logisches Pixel 2 × 2 Weltpixel, bei 2.0× werden Weltpixel auf 2 × 2 logische Pixel abgebildet. Zusammen mit der ganzzahligen Bildschirmskalierung bleibt die Pixel-Art in jeder Stufe scharf (siehe [camera-and-controls.md](camera-and-controls.md) Abschnitt 2).

**Browser:** Web-Preset „Web“ mit `variant/thread_support=false` (keine COOP/COEP-Header nötig), `canvas_resize_policy=1` (Projektgröße, also 960×540-Canvas = 2× logisch), `image-rendering: pixelated` und ein kleines Skript im `Head Include`, das den Canvas (`position:absolute`) auf das größte **ganzzahlige** Vielfache von 960×540 setzt und zentriert (bei zu kleinen Fenstern proportional verkleinert). Ergebnis: pixelgenau auf jedem Bildschirm, identische Spiellogik wie Android.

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
"$GODOT" --headless --path . --quit-after 120          # Smoke-Test der Hauptszene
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

Die Spielbasis ist identisch: dieselbe Hauptszene, dieselbe Karte, dieselbe Gestensteuerung (`Controls`), dasselbe Speichersystem. Touch-Gesten (Ziehen, Pinch, Tippen) sind bereits implementiert; die HUD-Elemente rücken auf Mobilgeräten in die Safe Area.

## 8. Web-Einschränkungen (geprüft)

- **Kein Threads-Export:** vermeidet SharedArrayBuffer und damit spezielle Server-Header; funktioniert auf jeder statischen Hosting-Umgebung.
- **Renderer:** GL Compatibility / WebGL 2 (in Chromium und mobilen Browsern verbreitet). Kein Forward+/Vulkan im Browser.
- **Dateigröße:** `index.wasm` ca. 32 MB, `index.pck` ca. 123 KB. Ladezeit lokal unter 1 s; bei öffentlichem Hosting hilft gzip/brotli (Server-Konfiguration).
- **Speichern:** `user://` → IndexedDB. Im Test geprüft: Speichern schreibt `farm_save.json` (Version 2, Kamerastand), Autosave nach 8 s, Neuladen stellt den Kamerastand wieder her.
- **Audio:** im Prototyp nicht verwendet (kein Audio-Bus nötig).
- **Eingaben:** Maus (Ziehen, Rad, Klick), Tastatur und Touch-Gesten funktionieren über dieselbe `Controls`-Logik.

## 9. Erweiterbarkeit

- **Neues Gebiet:** neue Kartendatei im selben JSON-Format, neue `data/maps/<id>.json`, Szene/Skript nach dem Muster `FarmWorld`; Tileset und Kamera bleiben; Gebiete werden nach [camera-and-controls.md](camera-and-controls.md) Abschnitt 10 gestaltet.
- **Neues Objekt:** Eintrag in `objects.json` (`label`, `selectable`, `interact`, Kollision, Größe) + PNG; keine Codeänderung.
- **Neues Terrain:** Checkliste in [tileset-system.md](tileset-system.md).
- **Neue Spielsysteme (später):** eigene reine Regelklassen unter `scripts/core/` (ohne Knoten), Szenen nur als Darstellung, Daten in `data/`. EventBus nur für seltene globale Ereignisse.
- **NPCs (später):** eigene Szene/Skript unter `scripts/world/` (Fußmitte, Y-Sort, Bodenschatten, eigene Zustandsmaschine), Stilvorlage `assets/characters/player.png`; nie steuerbar, nie Voraussetzung für Kamera.
- **Höhenstufen** (Littlewood-Stil) sind bewusst nicht enthalten; sie sind Etappe 5 der Roadmap.
