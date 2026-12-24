# Entwicklungs-Roadmap

**Status:** verbindlich · Version 1.0
**Grundregel:** Etappenweise arbeiten. **Keine vollständige Spielentwicklung vor der Freigabe des Fundaments.** Keine Stadt, keine weiteren Gebiete, keine Dungeons, keine großen Content-Mengen in Etappe 1.

## Etappe 1 – Fundament und visuelle Abnahme (abgeschlossen, wartet auf Freigabe)

| Schritt | Ergebnis |
| --- | --- |
| 1. Recherche Littlewood + GBA-Pokémon | `docs/research/littlewood-analysis.md`, `docs/research/pokemon-perspective-analysis.md` |
| 2. Visual Style Bible | `docs/visual-style-bible.md` + Detaildokumente |
| 3. Perspektive und Raster | 480 × 270, 16-px-Kacheln, 3/4-Top-down, Y-Sort, `docs/perspective-and-camera.md` |
| 4. Master-Palette | 80 Farben, 18 Rampen, `data/palette.json`, `docs/master-palette.md` |
| 5. Textur- und Tileset-System | Autotile-Blöcke, Innen-/Außen-Ecken, Deko, `docs/tileset-system.md`, `tools/art/terrain.ts` |
| 6. Referenz-Assets | Gras, Erde, Acker, Weg, Baum, Busch, Zaun, Haus, Figur (4 Richtungen), Huhn, Schatten, UI; `docs/reference/asset-overview.png` |
| 7. Farm-Szene | 80 × 60 Kacheln (1280 × 960 px): Haus, Hof, zwei Ackerflächen, Teich, zwei Weiden, Wege, Waldrand, freie Wiesen; `data/maps/farm.json` |
| 8. Browser-Prototyp | Interaktiv geprüft: Laufen (Tastatur, Klick, Joystick), Kamera, Kollision, Y-Sort, Interaktion mit Toast, Speichern/Laden (IndexedDB); `build/web/` |
| 9. Qualitätssicherung | `tools/qa/check_all.ts` (2284 Prüfungen), `tools/godot/test_core.gd` (497 Prüfungen), Smoke-Lauf, Browser-Test |

**Freigabe durch den Nutzer:** Ansehen der Referenz-Assets (`asset-overview.png`), der Browser-Demo und der Screenshots. Erst danach Etappe 2.

## Platzreserven auf der Farm (80 × 60 Kacheln)

| Zone | Kacheln | Fläche | Zweck |
| --- | --- | --- | --- |
| Haus und Hof | 9–21 × 10–18 | 13 × 9 | Farmhaus, Hof, späterer Garten |
| Acker 1 | 26–37 × 8–12 | 12 × 5 | Anbaufläche, später weitere Beete |
| Acker 2 | 26–37 × 14–17 | 12 × 4 | Erweiterung Anbau |
| Teich | 56–72 × 16–26 | 17 × 11 | Wasser, Angeln (später), Uferbepflanzung |
| Weide 1 (Hühner) | 50–67 × 36–46 | 18 × 11 | Tierhaltung, Stallplatz an der Nordseite |
| Weide 2 (leer) | 18–33 × 38–46 | 16 × 9 | zweite Tierart / Stall |
| Offene Wiese West | 3–17 × 20–56 | 15 × 37 | freie Gestaltung, Bäume, Deko, Erweiterung |
| Offene Wiese Ost | 42–76 × 5–15 und 42–55 × 21–35 | groß | weitere Felder, Gebäude, Wege |
| Zufahrt Süd | 38–41 × 21–59 | 4 × 39 | Verbindung zum späteren Dorf (nicht Teil von Etappe 1) |

Die Karte ist bewusst großzügig: Alle geplanten Farminhalte haben Platz, ohne dass die Karte später vergrößert werden muss. Der Waldrand schließt die Karte sichtbar ab.

## Etappe 2 – Farmmechanik-Kern (nach Freigabe)

- Werkzeuge und Bodenbearbeitung (Graben, Gießen, Ernten) auf `tilled`/neuen Boden-Zuständen (trocken/gegossen/gewachsen).
- Saatgut, Wachstumszeiten, Inventar (Daten in `data/items.json`, Regeln in `scripts/core/`, ohne Knoten testbar).
- Tageszeit und Schlafen im Farmhaus; erstes Wirtschaftssystem.
- Hühner füttern, Eier sammeln, einfaches Tierverhalten in Weide 1.

## Etappe 3 – Tiere, Ställe und Ausbau

- Weide 2 mit zweiter Tierart, Stall/Scheune als zweites Gebäude (gleiche Bauregeln wie Bauernhaus).
- Zäune öffnen/schließen, Tiere laufen lassen.
- Kochen/Handwerk, Deko-Gegenstände, Möbel (alle nach `docs/asset-standards.md`).

## Etappe 4 – Android-Feinschliff und Veröffentlichung

- Android-Gerätetests (Touch-Joystick, Safe Areas, Akku, Ladezeit), APK/AAB-Export mit Keystore.
- Weitere UI-Sprache, Pixel-Schrift (Option), reduzierte Bewegung, Farbenblindheit-Prüfung.
- Öffentliches Hosting des Browser-Builds (gleicher Build, keine eigene Webversion).

## Etappe 5 – Spätere Erweiterungen (nur auf Wunsch)

- Höhenstufen (Littlewood-Stil) mit Kanten-Sprites – erfordert Erweiterung des Autotile-Systems.
- Weitere Gebiete über die Zufahrt Süd (Dorf, Wald, Küste) mit eigenen Kartendateien, gleicher Bildsprache und ggf. Gebiets-Farbvarianten der Rampen.
- Jahreszeiten und Wetter (Rampenvarianten, Partikel), Tag-/Nacht-Licht.

## Qualitätsregeln für jede Etappe

1. Neue Assets nur nach [asset-standards.md](asset-standards.md) und [pixel-art-rules.md](pixel-art-rules.md).
2. Vor jedem Commit: Assets/Karte neu erzeugen, QA, Kern-Tests, Web-Export, Browser-Sichtprüfung.
3. Neue Systeme als reine Regelklassen plus Daten; Darstellung getrennt halten.
4. Kein Feature ohne Eintrag in den Dokumenten, wenn es die Bildsprache oder Architektur betrifft.
5. Nach jeder Etappe: kurze Freigabe durch den Nutzer, bevor die nächste beginnt.

## Offene Punkte für die Freigabe

- Pixel-Schrift für HUD/Toast (aktuell Godot-Standardschrift) – ja/nein?
- Soll der öffentliche Browser-Link (Hosting) eingerichtet werden?
- Android-APK-Export: liegen Android SDK/JDK auf dem Rechner oder soll das später eingerichtet werden?
