# Kamera, Spielprinzip und Steuerung

**Status:** verbindlich · Version 1.0 (Ergänzung zu [perspective-and-camera.md](perspective-and-camera.md))
**Vorbild für das Bediengefühl:** Hay Day · **Perspektive bleibt:** Littlewood / GBA-Pokémon (siehe [perspective-and-camera.md](perspective-and-camera.md))

## 1. Grundlegendes Spielprinzip

- **Der Spieler besitzt keine steuerbare Spielfigur.** Es gibt keinen Charakter, der durch die Farm läuft, und kein virtuelles Steuerkreuz.
- Der Spieler betrachtet und verwaltet die Farm **direkt über die Kamera und den Touchscreen** (Ziehen, Zoomen, Tippen).
- **NPCs** (später) sind Teil der Welt und bewegen sich eigenständig. Sie sind niemals die Spielfigur des Spielers und keine Voraussetzung für Kamera oder Spielwelt.
- Die Farm ist **die Referenz** für Kamerabewegung, Zoomstufen, Sichtbarkeit, Objektplatzierung, Interaktionsflächen, UI-Anordnung und Pixel-Art-Lesbarkeit. Alle späteren Gebiete werden für dieses Prinzip gestaltet.

## 2. Kamera

| Eigenschaft | Verbindlicher Wert |
| --- | --- |
| System | `scripts/core/camera_rig.gd` (`class_name CameraRig`, erbt von `Camera2D`) + reine Rechenlogik `scripts/core/camera_math.gd` (`class_name CameraMath`) |
| Abhängigkeit | **Keine.** Die Kamera kennt keine Spielfigur; sie wird nur von `Controls` bewegt |
| Startansicht | Kartenmitte `(320, 250)` = Hof zwischen Bauernhaus, Wegen und Ackerfläche, Zoomstufe 1.0 |
| Zoomstufen | **0.5× (Überblick) · 1.0× (Standard) · 2.0× (Detail)** – nur diese drei |
| Sicht bei 16:9 (480 × 270 logisch) | 960 × 540 Weltpixel (60 × 34 Kacheln) · 480 × 270 (30 × 17) · 240 × 135 (15 × 8) |
| Kartenbegrenzung | 80 × 60 Kacheln = 1280 × 960 Weltpixel; die Kamera zeigt nie Fläche außerhalb der Karte |
| Grenzen | **Dynamisch** aus Karte, aktueller Ansichtsgröße und Zoom: Mittelpunkt zwischen halber Sichtgröße und Kartenrand minus halber Sichtgröße. Ist die Karte in einer Achse kleiner als die Sicht (z. B. sehr breites Handy bei 0.5×), wird diese Achse mittig gehalten |
| Kameraträgheit | Sanft: nach dem Loslassen läuft die Bewegung mit höchstens 900 Weltpixeln/s aus (Dämpfung 6/s, Maximalweg ≈ 150 Weltpixel), immer innerhalb der Grenzen |
| Tastatur-Pan | 260 logische Pixel/s (WASD / Pfeiltasten) |
| Drehung / Wackeln | nicht vorhanden; Norden bleibt immer oben |

### Pixelgenaue Zoomstufen (Lösung für Pixel-Flimmern)

- Ungünstige Zwischenstufen wie 1.25×, 1.5× oder 0.75× würden Weltpixel unterschiedlich groß machen (mal 1, mal 2 logische Pixel) und beim Schieben flimmern.
- Deshalb gibt es **nur Stufen mit ganzzahligem Verhältnis** zwischen Weltpixeln und logischen Pixeln: **2:1 (0.5×), 1:1 (1.0×), 1:2 (2.0×)**. Bei jeder Endstufe ist jeder Weltpixel ein exaktes Vielfaches eines logischen Pixels.
- **Rastung:** Der Kameramittelpunkt wird so ausgerichtet, dass `(Weltpixel − Mittelpunkt) · Zoom + Ansicht/2` immer eine ganze Zahl ist (`CameraMath.snap_center`). Bei 1.0× sind das ganze Weltpixel, bei 0.5× 2-Pixel-Schritte, bei 2.0× halbe Weltpixel. Ergebnis: keine zitternden Pixel beim Ziehen.
- **Übergang:** Ein Zoomwechsel wird in etwa 0,2 s weich überblendet und endet **exakt** auf der Zielstufe (kein Nachschwingen zwischen Stufen). Während des kurzen Übergangs bleibt die Rastung aktiv.
- Die Sichtgröße wird bei jedem Bild aus dem Viewport gelesen; Änderungen des Seitenverhältnisses (z. B. Drehen oder anderes Gerät) berechnen die Grenzen sofort neu.
- **Leistung:** keine Shader, keine Nachbearbeitung, keine laufenden Partikel; die Kamera rechnet nur wenige Vektoren pro Bild. Das läuft auch auf schwachen Android-Geräten flüssig.

### Zoom-Ankerpunkt

- Beim Zoomen (Mausrad, Pinch, Zoomknöpfe, +/−) bleibt der Punkt **unter dem Finger bzw. dem Mauszeiger** an derselben Bildschirmstelle (`_anchor_world` + `_anchor_screen`). Die Kamera wird so verschoben, dass dieser Weltpunkt stehen bleibt; die Grenzen werden danach angewendet.
- Ziehen während eines Zoomübergangs ist erlaubt: Der Anker wird dann auf den neuen Stand nachgeführt.

## 3. Bedienung

### Touch (Android und Touch-Browser)

| Geste | Wirkung |
| --- | --- |
| **1 Finger ziehen** | Kamera verschieben. Die Karte folgt dem Finger 1:1 (Kamerabewegung = −Fingerbewegung ÷ Zoom). Nach dem Loslassen sanfte Trägheit |
| **2 Finger spreizen / zusammenziehen (Pinch)** | Zoomstufe wechseln. Streckung ≥ 1,3× = eine Stufe hinein, ≤ 1/1,3 = eine Stufe heraus; Ankerpunkt = Mitte zwischen den Fingern. Die Bewegung der Mitte verschiebt die Karte gleichzeitig mit |
| **Tippen** | Objekt auswählen (siehe Abschnitt 4). Gilt nur bei Bewegung ≤ 8 logische Pixel und Dauer ≤ 0,5 s |
| Ziehen statt Tippen | Sobald der Finger mehr als 8 logische Pixel wandert, ist die Geste ein Ziehen – es wird **kein** Objekt ausgewählt |
| Nach einem Pinch | Der übrig bleibende Finger wird ignoriert, bis alle Finger abgehoben sind (kein versehentliches Ziehen oder Tippen) |
| 3. und weitere Finger | werden ignoriert |

### Maus und Tastatur (Browser / Desktop)

| Eingabe | Wirkung |
| --- | --- |
| **Linke Maustaste ziehen** | Kamera verschieben (wie 1 Finger), mit Trägheit |
| **Mausrad** | Eine Zoomstufe hinein bzw. heraus, Ankerpunkt = Mauszeiger |
| **Klick** (ohne Ziehen) | Objekt auswählen, wie Tippen |
| **WASD / Pfeiltasten** | Kamera verschieben |
| **+ / −** | Zoomen (Mitte als Ankerpunkt) |
| **R / Pos1** | Ansicht zurücksetzen (Startansicht, Zoom 1.0) |
| **F2** | Speichern |
| HUD-Knöpfe | „Speichern“ oben rechts; „−“ und „+“ unten rechts (dieselben Zoomstufen, auch für Touch nutzbar) |

Beide Plattformen nutzen **dieselbe Spielwelt und dieselben Interaktionsregeln**: `scripts/autoload/controls.gd` übersetzt alle Roh-Eingaben in Absichten; die Kamera und die Auswahl wissen nichts von Maus oder Touch.

### Trennung von Kamera und Objektbedienung

- `Controls` sendet getrennte Signale: `pan_gesture` / `pan_ended` (Kamera), `pinch_started` / `pinch_gesture` / `pinch_ended` (Kamera), `zoom_requested` / `zoom_button` (Kamera), `tap_gesture` (Auswahl), `key_pan`, `reset_view_requested`, `save_requested`.
- **Eine Geste ist entweder Kamera oder Auswahl.** Ein Tipp wird erst beim Loslassen ausgelöst und nur, wenn nicht gezogen wurde. Ein Ziehen bewegt nur die Kamera.
- Eingaben auf HUD-Knöpfen verbraucht Godot zuerst; sie erreichen die Welt nicht. `Controls` arbeitet mit `_unhandled_input`.
- Verliert das Fenster den Fokus oder wird die App pausiert, werden laufende Gesten sauber beendet (`_cancel_all`).

## 4. Objektauswahl (Tippen / Klicken)

- Bildschirmposition → Weltposition: `CameraRig.world_at_screen(pos)` = `CameraMath.screen_to_world(...)`.
- `FarmWorld.pick_prop(welt_pos)` prüft alle auswählbaren Objekte: Der Tipp zählt nur, wenn er auf einem **sichtbaren Pixel** (Alpha > 0) des Sprites liegt (`Prop.contains_point`, inkl. Spiegelung und Animations-Frame). Bei Überlappung gewinnt das **vordere** Objekt (größeres y).
- Zäune (`fence_h`, `fence_v`, `fence_post`) sind nicht auswählbar (`"selectable": false`), das Weidegatter schon.
- Auswahlanzeige: vier **Auswahl-Ecken** (8 × 8 px, `assets/fx/select_corner.png`, 3 px Abstand um das Sprite, `SelectionMarker`, `z_index = 60`) plus Toast oben mitte: **Name: Interaktionstext** (z. B. „Bauernhaus: Dein Zuhause. Die Tür ist noch verschlossen.“).
- Tippen auf leere Fläche (Gras, Weg, Wasser) hebt die Auswahl auf.
- Alle Texte stehen in `data/objects.json` (`label`, `interact`, `selectable`) – neue Objekte brauchen keinen Code.

### Spätere Interaktionen (vorbereitet, noch nicht gebaut)

Gebäude antippen (Öffnen), Tiergehege öffnen, Tier auswählen, Feld auswählen, Gegenstand platzieren, Fläche durch Ziehen markieren, Dekorationen verschieben, Gebäude platzieren. Regeln dafür:

1. `tap_gesture` bleibt der Einstieg für „Objekt/Bereich wählen“; `pan_gesture` bleibt der Kamera vorbehalten.
2. Ein **Zieh-Werkzeug** (Fläche markieren, Deko verschieben) wird nur aktiv, wenn ein Modus oder ein ausgewähltes Objekt es erlaubt; sonst zieht der Finger immer die Kamera. Der Modus wird im HUD sichtbar angezeigt.
3. Jede Interaktionsfläche ist mindestens 16 × 16 px groß (bei 0.5× noch 8 × 8 logische Pixel) und hat eine klare Auswahlanzeige.

## 5. HUD und Safe Areas

- **Aufbau:** Ortsname oben links („Deine Farm“), „Speichern“ oben rechts, Hinweis unten links (blendet nach 16 s aus; Text je nach Gerät Tastatur/Maus oder Touch), Zoomknöpfe „−“/„+“ unten rechts, Toast/Objektinfo oben mitte. Mehr UI liegt nicht über der Farm.
- **Safe Areas:** `Hud._apply_safe_area()` rückt alle Elemente um die Ränder des sicheren Bereichs ein (`DisplayServer.get_display_safe_area()` gegen Fenstergröße und -position, auf die logische Auflösung umgerechnet; auf Web/Desktop 0). Bei Ansichtsänderung (`size_changed`) wird neu gerechnet; nie mehr als ein Drittel des Bildes.
- **Wichtige Bereiche** (Haus, Äcker, Weiden) werden nicht von UI verdeckt: Die UI liegt nur in den Ecken und blendet den Hinweis aus; die Kamera ist frei bewegbar.
- Der Spieler kann die Farm bis an jeden Rand schieben; die Karte ist überall mit Waldrand abgeschlossen (keine leeren Flächen).

## 6. NPCs (Regeln für spätere Etappen)

- NPCs sind **Teil der Welt, nicht steuerbar**. Keine Eingabe bewegt einen NPC.
- Stilvorlage: `assets/characters/player.png` (16 × 24 px, 4 Blickrichtungen, 3 Frames, 8 fps). Sie wird im Spiel **nicht** als Spielerfigur verwendet.
- Aufbau wie jedes Weltobjekt: Ursprung Fußmitte, Y-Sortierung im Layer `Objects`, harter Bodenschatten (`shadow`, 16 × 8), 1-px-Kontur `ink_soft`, Licht oben links.
- Eigenständige Bewegung: kleine Zustandsmaschine (Idle mit Idle-Animation, Gehen entlang von Wegen zu Zielpunkten wie Haus, Acker, Weide, kurze Pausen). Bewegung nur auf begehbarem Boden (nicht Wasser, nicht in feste Objekte); bleibt innerhalb der Karte.
- NPCs können mit Gebäuden interagieren (z. B. an der Tür warten) und Bereiche aufsuchen. Sie sind nie Voraussetzung für Kamera, Eingabe oder Speicherstand.

## 7. Umsetzung (Dateien)

| Datei | Aufgabe |
| --- | --- |
| `scripts/core/camera_math.gd` | Reine Mathematik: Zoomstufen, Sichtgröße, Grenzen, Rastung, Bildschirm ↔ Welt, Zieh-Umrechnung. Headless getestet |
| `scripts/core/camera_rig.gd` | `Camera2D`: Ziehen, Trägheit, Pinch, Zoomstufen mit Ankerpunkt, Tastatur-Pan, Grenzen, Zustand speichern/laden |
| `scripts/autoload/controls.gd` | Gestenerkennung für Touch, Maus, Tastatur; trennt Kamera- und Auswahlabsichten |
| `scripts/main.gd` | Verbindet `Controls` mit Kamera, Auswahl und Speichern; Startansicht; Autosave |
| `scripts/world/farm_world.gd`, `scripts/world/prop.gd`, `scripts/world/selection_marker.gd` | Objekte, Pixeltreffer, Auswahl-Ecken |
| `scripts/ui/hud.gd` | HUD im Code, Safe Areas, Zoomknöpfe |
| `scenes/main.tscn` | `Main` → `Camera` (`CameraRig`) + `HUD` |

**Entfernt:** `scripts/player/player.gd` (steuerbare Figur), virtueller Joystick und Aktionstaste (`assets/ui/joystick_*`, `button_interact.png`).

## 8. Speichern

`user://farm_save.json`, Schema **Version 2**:

```json
{ "map": "farm", "camera": { "x": 320.0, "y": 250.0, "zoom_index": 1 }, "save_version": 2, "saved_at": 1798156507.0 }
```

- Gespeichert werden Karten-ID und Kamerastand (Mittelpunkt, Zoomstufe) – keine Spielfigur.
- Autosave alle 8 s, wenn sich Zoomstufe oder Kameraposition um ≥ 12 px geändert haben; zusätzlich F2/„Speichern“ und beim Schließen/Pausieren.
- Alte Spielstände (Version 1 mit `player`) werden automatisch migriert: Die Figurdaten entfallen, die Kamera startet in der Startansicht (Toast „Willkommen zurück!“ nur bei vorhandenem Kamerastand).

## 9. Prüfungen

- **Headless (`tools/godot/test_core.gd`):** Zoomstufen, Grenzen je Stufe und Ansichtsgröße, Rastung auf ganze logische Pixel für alle Stufen, Bildschirm ↔ Welt, Ziehen 1:1, Trägheit, Zoom-Ankerpunkt (Abweichung ≤ 1 px), Pinch hinein/heraus, Minimal-/Maximalzoom, Kartengrenzen, Tastatur-Pan, Zustand speichern/laden, Zurücksetzen, Migration v1 → v2.
- **Browser (visuell und mit Zustandsprüfung):** Startansicht, Objektauswahl (Haus) mit Auswahl-Ecken, Ziehen per Touch-Geste, Trägheit, Mausrad-Zoom (Ankerpunkt rechnerisch geprüft), Pinch, Zoomstufen 0.5/1.0/2.0, Grenzen an der linken oberen Ecke bei 0.5×, Autosave und Speichern-Knopf, Wiederherstellen nach Neuladen.
- **Automatische QA (`tools/qa/check_all.ts`):** prüft zusätzlich, dass keine steuerbare Spielfigur und kein Joystick mehr im Projekt sind, dass Gesten- und Kamerafunktionen vorhanden sind, `label`/`selectable` in `objects.json` stehen und die Safe-Area-Funktion existiert.

## 10. Referenzwerte für neue Gebiete

- Kartenmaß mindestens **960 × 540 Weltpixel** pro zusammenhängender Fläche, damit der Überblick (0.5×) sinnvoll bleibt; Ränder geschlossen (Wald, Wasser, Fels), 16-px-Raster.
- Details müssen bei **0.5×** noch als Fläche lesbar sein (keine 1-px-Muster, die nur bei 2.0× erkennbar sind, als wichtiges Spielelement).
- Interaktionsflächen ≥ 16 × 16 px, klar getrennt von der Kamera-Ziehfläche (gesamte Welt).
- Zoomstufen, HUD-Anordnung und Speicher-Schema bleiben unverändert.
- Kein Gebiet setzt eine steuerbare Spielfigur voraus.
