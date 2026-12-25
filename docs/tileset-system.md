# Textur- und Tileset-System

**Status:** verbindlich · Version 1.1 (organische Bodenformen, dezente Grasvarianten)
**Dateien:** `assets/terrain/terrain_atlas.png` (256 × 128 px, 16 × 8 Kacheln à 16 px), `resources/tilesets/farm_tileset.tres`, `scripts/core/autotiler.gd`, `data/maps/farm.json`

## 1. Aufbau des Terrain-Atlasses

| Reihe | Spalten | Inhalt |
| --- | --- | --- |
| 0 | 0–7 | **Grasvarianten**: `plain_a`, `plain_b`, `tuft_a`, `tuft_b`, `flower_white`, `flower_yellow`, `clover`, `pebble` |
| 0 | 8–15 | Reserve für weitere Grasvarianten |
| 1–4 | 0–3 | **Erde** (`dirt`) – Autotile-Block 4×4 (16 Masken) |
| 1–4 | 4–7 | **Weg** (`path`) – Autotile-Block 4×4 |
| 1–4 | 8–11 | **Ackerboden** (`tilled`) – Autotile-Block 4×4 |
| 1–4 | 12–15 | **Wasser** (`water`) – Autotile-Block 4×4 (mit Kollision) |
| 5 | 0–3 | **Innen-Ecken Erde** als Overlay (transparent, nur Ecke): NO, SO, SW, NW |
| 5 | 4–7 | Innen-Ecken Weg |
| 5 | 8–11 | Innen-Ecken Ackerboden |
| 5 | 12–15 | Innen-Ecken Wasser (Ufer) |
| 6 | 0–15 | **Deko-Kacheln** (auf Gras): rote Blüten, rote Blüten B, rosa Blüten, rosa B, Mischblüten, hohes Gras, hohes Gras B, Kiesel, Kiesel B, Kleefläche, Pilz, Pilz B, Laub, Laub B, Löwenzahn, Löwenzahn B |
| 7 | 0–15 | Reserve |

**Grundsatz:** Gras ist der Basisboden (immer vorhanden). Erde, Weg, Ackerboden und Wasser sind **Overlay-Terrains**, die über Gras gelegt werden und zu Gras hin einen Rand mit dunkler Kantenlinie zeichnen.

## 2. Autotiling-Regeln

### Maske
Für jede Kachel eines Overlay-Terrains wird eine 4-Bit-Maske berechnet:

| Bit | Wert | Bedeutung |
| --- | --- | --- |
| N | 1 | Nord-Nachbar gehört zur selben Fläche |
| O | 2 | Ost-Nachbar gehört zur selben Fläche |
| S | 4 | Süd-Nachbar gehört zur selben Fläche |
| W | 8 | West-Nachbar gehört zur selben Fläche |

`Index = N·1 + O·2 + S·4 + W·8` (0–15). Atlas-Koordinate = `Blockursprung + (Index % 4, Index / 4)`.

### Verbindungen (`CONNECTS`)
- `dirt` verbindet mit `dirt`, `path`, `tilled` (kein Grasrand zwischen Erde und Weg/Beet).
- `path` verbindet mit `path`, `dirt`.
- `tilled` verbindet mit `tilled`, `dirt`.
- `water` verbindet nur mit `water`.

### Rand, Außen- und Innen-Ecken
- **Offene Seite** (kein verbundener Nachbar): 3 px breiter Grasrand mit unregelmäßiger Kante (deterministisch, 0–1 px Versatz), 1 px dunkle Kantenlinie (`grass_dark`) auf der Erdseite.
- **Außen-Ecke:** Sind zwei benachbarte Seiten offen, wird die Ecke mit Radius 5 px gerundet (im Rand enthalten).
- **Innen-Ecke:** Hat eine Kachel im Norden und Osten verbundene Nachbarn, aber der Nordost-Diagonalnachbar gehört nicht zur Fläche, wird die Overlay-Kachel `Block.ursprung + (0, 5)` in den Overlay-Layer gelegt. Analog SO (1), SW (2), NW (3). Overlay-Kacheln sind transparent und werden über der Bodenkachel gezeichnet.
- **Wasser:** Statt Grasrand ein 2 px breites Erd-Ufer (`earth_mid`/`earth_light`), dunkle Kante `water_deep` zum Wasser und helle Schaumkante (`water_mid`) an Nord- und West-Ufern.
- Alle Wasser-Kacheln des Blocks haben in Godot eine volle Kachel-Kollision (spätere Figuren/NPCs können nicht hinein; die Kamera darf überall hin).

### Grasvarianten
Grasvarianten werden deterministisch aus der Kachelposition gewählt (`Autotiler.grass_variant(x, y)`): nur die **vier dezenten** Varianten 0–3 (40 % `plain_a`, 32 % `plain_b`, je 14 % `tuft_a`/`tuft_b`). Die auffälligeren Atlas-Kacheln 4–7 (Blüten, Klee, Kiesel) kommen **nicht** zufällig ins Gras, sondern nur über die Deko-Liste der Karte – so bleiben Blumenbeete kontrolliert und die Wiese ruhig.

> **Offen (Etappe 1c):** Varianten-Kacheln je Maske für Erde, Weg und Ackerboden (3–4 dezente Varianten pro Bodenkachel) fehlen noch; der Atlas hat dort bisher genau eine Kachel pro Maske.

## 3. Ebenen in der Karte

| Layer | Godot-Knoten | Inhalt |
| --- | --- | --- |
| 1 | `Ground` (`TileMapLayer`, Kollision an) | Grasvarianten + Autotile-Kacheln (Erde, Weg, Acker, Wasser) |
| 2 | `Overlay` (`TileMapLayer`, Kollision aus) | Innen-Ecken (Reihe 5) + Deko-Kacheln (Reihe 6) |
| 3 | `Objects` (`Node2D`, `y_sort_enabled`) | Alle Objekte (Fußmitte als Ursprung) und spätere NPCs – keine Spielfigur |
| 4 | `Selection` (`SelectionMarker`) | Auswahl-Ecken um das angetippte Objekt (`z_index = 60`) |

## 4. Kartenformat (`data/maps/farm.json`)

```jsonc
{
  "id": "farm",
  "name": "Deine Farm",
  "width": 80, "height": 60, "tile_size": 16,
  "spawn": { "x": 264, "y": 286 },          // Altfeld aus Etappe 1 (nicht mehr verwendet; Start der Kamera: CameraRig.HOME_CENTER)
  "ground": ["gggg...", "..."],               // height Zeilen à width Zeichen
  "objects": [{ "type": "farmhouse", "x": 14, "y": 13, "flip": false }],
  "deco": [{ "x": 9, "y": 19, "tile": 0 }]    // Deko-Index in Reihe 6
}
```

**Bodenzaeichen:** `g` Gras · `d` Erde · `p` Weg · `t` Ackerboden · `w` Wasser.
**Objekt-Ursprung:** Kachel `(x, y)` → Weltposition `((x + 0.5) · 16, (y + 1) · 16)` = Fußmitte der Kachel.
**Objekte** werden über `data/objects.json` definiert (Textur, Größe, Kollision, Interaktion, Animation).

Die Karte wird nicht von Hand in einer JSON-Datei gepflegt, sondern mit `tools/map/generate_farm_map.ts` erzeugt (feste, nachvollziehbare Layout-Regeln + Validierung). Spätere Gebiete bekommen eigene Generator- oder Editor-Dateien im selben Format.

### Bodenformen (Etappe 1c, Punkt 1)
Die Bodenflächen sind **organische, gerundete Formen** statt harter Rechtecke: Hof, beide Ackerflächen und die freistehende Gartenfläche (Erde) sind abgerundete Rechtecke mit leicht welliger Kante (`roundRect`), der Hauptweg und der Abzweig zum Teich laufen als geschwungener Korridor mit wechselnder Breite (`pathCorridor`), die Zufahrt Süd hat wellige Kanten und ist im Walddurchbruch (ab Reihe 54) exakt 4 Kacheln breit. Ränder, Außen- und Innen-Ecken kommen unverändert aus `Autotiler`; an den neuen Formen greifen dadurch Innen-Ecken (z. B. Hofausgang, Weggabelung) und gerundete Außenecken sichtbar.

## 5. Neues Material hinzufügen (Checkliste)

1. Rampe in `data/palette.json` prüfen/ergänzen (nur wenn nötig, mit Begründung in `master-palette.md`).
2. Grundtextur in `tools/art/terrain.ts` als `draw<Name>Base` mit **festen** Texturpunkten ergänzen.
3. Block in `TERRAIN_BLOCK` eintragen (4×4, freie Spalten), Verbindungen in `CONNECTS` festlegen, Innen-Ecken-Block in Reihe 5 vorsehen.
4. Kartenzeichen in `Autotiler.terrain_for_char` und in der QA (`allowed`) ergänzen.
5. Tileset neu bauen (`tools/godot/build_tileset.gd`), Assets neu erzeugen, QA ausführen.
6. Erst wenn QA grün und die Kacheln im Browser-Build an einer Testkante geprüft sind, Material in Karten verwenden.

## 6. Warum dieses System?

- **Wiederholbare Flächen** ohne sichtbare Nähte (Texturpunkte innerhalb der Kachel, Ränder außerhalb).
- **Kontrollierte Varianten** statt Zufallsrauschen: gleiche Detaildichte überall.
- **Erweiterbar:** Jedes neue Material (Sand, Pflaster, Schnee) folgt demselben 4×4-Block + Reihe-5-Overlay-Schema.
- **Prüfbar:** Die QA kontrolliert für jede Maske, dass offene Seiten einen Rand und geschlossene Seiten keinen Rand haben.
