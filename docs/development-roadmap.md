# Entwicklungs-Roadmap

**Status:** verbindlich · Version 1.1 (Spielprinzip ohne Spielfigur, freie Kamera, Gestensteuerung)
**Grundregel:** Etappenweise arbeiten. **Keine vollständige Spielentwicklung vor der Freigabe des Fundaments.** Keine Stadt, keine weiteren Gebiete, keine Dungeons, keine großen Content-Mengen in Etappe 1.

## Etappe 1 – Fundament und visuelle Abnahme (abgeschlossen)

| Schritt | Ergebnis |
| --- | --- |
| 1. Recherche Littlewood + GBA-Pokémon | `docs/research/littlewood-analysis.md`, `docs/research/pokemon-perspective-analysis.md` |
| 2. Visual Style Bible | `docs/visual-style-bible.md` + Detaildokumente |
| 3. Perspektive und Raster | 480 × 270, 16-px-Kacheln, 3/4-Top-down, Y-Sort, `docs/perspective-and-camera.md` |
| 4. Master-Palette | 80 Farben, 18 Rampen, `data/palette.json`, `docs/master-palette.md` |
| 5. Textur- und Tileset-System | Autotile-Blöcke, Innen-/Außen-Ecken, Deko, `docs/tileset-system.md`, `tools/art/terrain.ts` |
| 6. Referenz-Assets | Gras, Erde, Acker, Weg, Baum, Busch, Zaun, Haus, NPC-Stilvorlage (`player.png`), Huhn, Schatten, Auswahl-Ecken; `docs/reference/asset-overview.png` |
| 7. Farm-Szene | 80 × 60 Kacheln (1280 × 960 px): Haus, Hof, zwei Ackerflächen, Teich, zwei Weiden, Wege, Waldrand, freie Wiesen; `data/maps/farm.json` |
| 8. Browser-Prototyp | Interaktiv geprüft; `build/web/`, online unter https://appstoremaster.github.io/Farmgame/ |
| 9. Qualitätssicherung | `tools/qa/check_all.ts`, `tools/godot/test_core.gd`, Smoke-Lauf, Browser-Test |

## Etappe 1b – Kamera, Spielprinzip und Steuerung (abgeschlossen, verbindliche Ergänzung)

| Schritt | Ergebnis |
| --- | --- |
| 1. Spielprinzip | **Keine steuerbare Spielfigur.** Die Farm wird direkt über die Kamera verwaltet (Hay-Day-Prinzip). `scripts/player/player.gd` entfernt, `assets/characters/player.png` bleibt als NPC-Stilvorlage |
| 2. Kameralösung | `CameraRig` (`Camera2D`) + `CameraMath`: freies Ziehen mit Trägheit, Pinch/Mausrad/Zoomtasten, drei pixelgenaue Zoomstufen 0.5× / 1.0× / 2.0×, Ankerpunkt bleibt stehen, dynamische Kartengrenzen je Zoom, Rastung auf logische Pixel |
| 3. Steuerung | `Controls` als Gestenerkenner: 1 Finger/Maustaste ziehen, 2 Finger Pinch, Mausrad, Klick/Tippen (getrennt von Ziehen über `TAP_SLOP`), WASD/Pfeile, +/−, R, F2; HUD-Zoomknöpfe |
| 4. Auswahl | Pixeltreffer (`Prop.contains_point`), vorderstes Objekt gewinnt, Auswahl-Ecken (`select_corner.png`), Info-Toast mit Name und Text aus `objects.json` (`label`, `selectable`), Tippen auf leere Fläche hebt auf |
| 5. HUD und Safe Areas | Joystick und Aktionstaste entfernt; neue Anordnung nur in den Ecken; `_apply_safe_area()` für Notch/Statusleiste; Hinweis blendet nach 16 s aus |
| 6. Speichern | Schema Version 2: `{ map, camera{x,y,zoom_index} }`; Autosave bei Zoom-/Kamerabewegung; Migration v1 → v2 (Spielfigur entfällt) |
| 7. Dokumente | Neu: `docs/camera-and-controls.md`; aktualisiert: `perspective-and-camera`, `visual-style-bible`, `pixel-art-rules`, `asset-standards`, `technical-architecture`, `tileset-system`, Recherche-Entscheidungen, `README` |
| 8. Prüfungen | Headless-Kern-Tests (Autotiler, Kamera-Mathematik, Kamera-Steuerung, Speichern inkl. Migration), QA, Smoke-Lauf, Browser-Tests (Auswahl, Ziehen, Trägheit, Mausrad-Zoom mit Ankerpunkt, Pinch, Zoomstufen, Grenzen, Autosave, Wiederherstellen) |

**Freigabe durch den Nutzer:** Ansehen der Referenz-Assets (`asset-overview.png`), der Browser-Demo und der Screenshots (`farm-scene.png`, `farm-overview.png`, `farm-detail.png`). Erst danach Etappe 2.

## Etappe 1c – Visuals der Farm-Karte (in Arbeit)

Nur Optik, keine neuen Features, keine Änderungen an der Spiellogik. Vorgehen: zuerst Asset-Bestand prüfen und melden, was fehlt; fehlende Grafiken werden **nicht** per Code gezeichnet.

| Punkt | Inhalt | Stand |
| --- | --- | --- |
| 1. Terrain | Autotiling mit Kanten/Innen-/Außenecken, keine harten Rechtecke, 3–4 dezente Varianten pro Bodenkachel | **umgesetzt mit vorhandenen Grafiken:** organische Bodenformen im Kartengenerator, Gras nur noch in 4 dezenten Varianten. Offen: Varianten-Kacheln für Erde/Weg/Acker (fehlende Grafiken) |
| 2. Zäune | Automatische Verbindung (Ende, Gerade, Ecke, Kreuzung) | offen – Autotile-Set für Zäune fehlt |
| 3. Wald | 3 Baumvarianten, versetzt, Weg als Schneise | offen – 2 Baumvarianten fehlen |
| 4. Deko | Gruppen mit freien Flächen, nicht auf Wegen/Feldern/Türen | offen (Grafiken vorhanden, Platzierung folgt) |
| 5. Tiefe | Y-Sorting, einheitliche weiche Schatten | offen – Schatten nur 16 × 8 vorhanden, Schatten im Haus eingebrannt |
| 6. Pixel | Eine Kachelgröße, eine Skalierung, Nearest, Palette max. 32 Farben | teils offen – 16 px/Nearest vorhanden; Palette hat 80 Farben, Entscheidung nötig |
| 7. UI | Holz-/Pergament-Stil, Hinweis nach Sekunden ausblenden | offen – UI-Grafiken fehlen; Hinweis blendet nach 16 s aus |

## Platzreserven auf der Farm (80 × 60 Kacheln)

| Zone | Kacheln | Fläche | Zweck |
| --- | --- | --- | --- |
| Haus und Hof | 9–21 × 9–19 (gerundet) | 13 × 11 | Farmhaus, warme Hoffläche (Weg-Boden), späterer Garten |
| Acker 1 | 24–39 × 8–12 (gerundet) | 16 × 5 | Anbaufläche, später weitere Beete |
| Acker 2 | 24–39 × 14–18 (gerundet) | 16 × 5 | Erweiterung Anbau |
| Gartenfläche (Erde) | 10–17 × 23–28 (gerundet, freistehend) | 8 × 6 | Erdbeet, später Garten |
| Teich | 56–72 × 16–26 | 17 × 11 | Wasser, Angeln (später), Uferbepflanzung |
| Weide 1 (Hühner) | 50–67 × 36–46 | 18 × 11 | Tierhaltung, Stallplatz an der Nordseite |
| Weide 2 (leer) | 18–33 × 38–46 | 16 × 9 | zweite Tierart / Stall |
| Offene Wiese West | 3–17 × 20–56 | 15 × 37 | freie Gestaltung, Bäume, Deko, Erweiterung |
| Offene Wiese Ost | 42–76 × 5–15 und 42–55 × 21–35 | groß | weitere Felder, Gebäude, Wege |
| Zufahrt Süd | 38–41 × 20–59 (Kanten leicht wellig, im Wald exakt 4 breit) | 4–5 × 40 | Verbindung zum späteren Dorf (nicht Teil von Etappe 1) |

Die Karte ist bewusst großzügig: Alle geplanten Farminhalte haben Platz, ohne dass die Karte später vergrößert werden muss. Der Waldrand schließt die Karte sichtbar ab. Sie ist mit 1280 × 960 px deutlich größer als der Überblick bei 0.5× (960 × 540 px), sodass Ziehen und Zoomen sinnvoll bleiben.

## Etappe 2 – Farmmechanik-Kern (nach Freigabe)

- **Direktbedienung auf der Farm** nach [camera-and-controls.md](camera-and-controls.md): Feld antippen → Feldinfo/Auswahl; Auswahl + Werkzeugleiste (Graben, Gießen, Ernten) als kleiner HUD-Bereich am unteren Rand, der die Farm nicht verdeckt; Ziehen über ein Feld markiert eine Fläche, solange ein Werkzeug aktiv ist (sonst zieht der Finger immer die Kamera).
- Werkzeuge und Bodenbearbeitung auf `tilled`/neuen Boden-Zuständen (trocken/gegossen/gewachsen).
- Saatgut, Wachstumszeiten, Inventar (Daten in `data/items.json`, Regeln in `scripts/core/`, ohne Knoten testbar).
- Tageszeit und Schlafen im Farmhaus (Haus antippen → Info/Aktion); erstes Wirtschaftssystem.
- Hühnerantippen → Tierinfo; später Füttern, Eier sammeln, einfaches Tierverhalten in Weide 1.

## Etappe 3 – Tiere, Ställe, Ausbau und NPCs

- Weide 2 mit zweiter Tierart, Stall/Scheune als zweites Gebäude (gleiche Bauregeln wie Bauernhaus).
- Zäune/Gatter öffnen und schließen (Gatter antippen), Tiere laufen lassen.
- **NPCs** nach den Regeln in [camera-and-controls.md](camera-and-controls.md) Abschnitt 6: eigenständig umherlaufende Figuren (Stilvorlage `player.png`), eigene Zustandsmaschine, Fußmitte + Y-Sort + Schatten, nie steuerbar; sie besuchen Gebäude, Wege und Weiden.
- Kochen/Handwerk, Deko-Gegenstände, Möbel (alle nach `docs/asset-standards.md`), Dekorationen per Auswahl verschieben.

## Etappe 4 – Android-Feinschliff und Veröffentlichung

- Android-Gerätetests (echte Touch-Geräte: Ziehen, Pinch, Tippen, Safe Areas, Akku, Ladezeit), APK/AAB-Export mit Keystore.
- Weitere UI-Sprache, Pixel-Schrift (Option), reduzierte Bewegung, Farbenblindheit-Prüfung.
- Öffentliches Hosting des Browser-Builds (gleicher Build, keine eigene Webversion) – bereits als Vorschau über GitHub Pages eingerichtet.

## Etappe 5 – Spätere Erweiterungen (nur auf Wunsch)

- Höhenstufen (Littlewood-Stil) mit Kanten-Sprites – erfordert Erweiterung des Autotile-Systems.
- Weitere Gebiete über die Zufahrt Süd (Dorf, Wald, Küste) mit eigenen Kartendateien, gleicher Bildsprache, **gestaltet für dieselbe Kamerasteuerung** (Abschnitt 10 in `camera-and-controls.md`) und ggf. Gebiets-Farbvarianten der Rampen.
- Jahreszeiten und Wetter (Rampenvarianten, Partikel), Tag-/Nacht-Licht.

## Qualitätsregeln für jede Etappe

1. Neue Assets nur nach [asset-standards.md](asset-standards.md) und [pixel-art-rules.md](pixel-art-rules.md).
2. Vor jedem Commit: Assets/Karte neu erzeugen, QA, Kern-Tests, Web-Export, Browser-Sichtprüfung.
3. Neue Systeme als reine Regelklassen plus Daten; Darstellung getrennt halten; **keine steuerbare Spielfigur einführen**.
4. Kein Feature ohne Eintrag in den Dokumenten, wenn es die Bildsprache oder Architektur betrifft.
5. Nach jeder Etappe: kurze Freigabe durch den Nutzer, bevor die nächste beginnt.

## Offene Punkte für die Freigabe

- Pixel-Schrift für HUD/Toast (aktuell Godot-Standardschrift) – ja/nein?
- Android-APK-Export: liegen Android SDK/JDK auf dem Rechner oder soll das später eingerichtet werden?
- Auswahl-Info: reicht der kurze Toast oben (Name + ein Satz), oder soll später ein kleines Info-Panel am Rand erscheinen?
