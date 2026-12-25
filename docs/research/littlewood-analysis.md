# Recherche: Littlewood – Perspektive, Pixel-Art und Spielfarm

**Stand:** Dezember 2026 · Recherche aus öffentlichen Quellen (Store-Seiten, Interviews, Wiki, Changelogs, Reviews, Sprite-Datenbank-Tags).
**Wichtig:** Littlewood ist ein kommerzielles Spiel von SmashGames (Sean Young). Interne technische Details (interne Auflösung, Kachelgröße in Pixeln, Shader, Sprite-Abmessungen) sind **nicht öffentlich dokumentiert**. Was hier als „beobachtbar“ steht, ist durch Quellen belegt oder aus öffentlichen Beschreibungen ablesbar; alles andere ist ausdrücklich **Interpretation** oder unsere **eigene Entscheidung**. Wir kopieren keine Grafiken und kein Leveldesign.

## 1. Belegbare Fakten (Quellen)

### Entwicklung und Werkzeuge
- Entwickler: Sean Young, Studio SmashGames (Ein-Personen-Studio, gegründet 2014). Engine: **Unity**, Grafik in **Photoshop**, Code in C#. Veröffentlicht 4. August 2020 (Steam), 25. Februar 2021 (Switch).
  Quellen: gamedevelopertips.com „The making of Littlewood“; Medium-Interview mit Sean Young; Steam-Seite (App 894940).
- Genannte Einflüsse: Animal Crossing, RuneScape, Dark Cloud (Medium-Interview).
- Der Entwickler nannte im Rückblick einen Punkt, den er anders machen würde: die Spielerbewegung nicht auf das Kachelraster zu beschränken (gamedevelopertips.com). Únsere Demo erlaubt deshalb freie Bewegung in Weltpixeln.

### Kamera und Perspektive
- MobyGames führt die Perspektive als **„Diagonal-down“**, Darstellung „2D scrolling“.
- The Spriters Resource führt das Spiel unter „Perspektive: Bird view / Isometric“ und Engine Unity.
- Reviews beschreiben „an almost top-down view of the layers of terrain“ (Rapid Reviews UK), „top-down 2D look“ (GameSpace), „top-down grids, chunky sprites, saturated colour palettes“ (Spawning Point).
- Die Kamera folgt der Figur und wurde mehrfach geglättet (Changelog: „Made camera follow smoother“ v0.92, „Smoothed FPS and smoothed player/camera movement“ v0.70, „Added panning camera for new save files“). Eine **„Scenic Mode“** (Optionen, v0.752) zeigt später die ganze Stadt (Littlewood-Wiki, Versions/Archive; Steam-News).
- **Nicht belegt:** orthografisch oder perspektivisch, Blickwinkel in Grad, interner Renderauflösung. Die einzige gefundene Zahl ist ein Anzeige-Befehl „P“ im Hauptmenü, der das Fenster auf 800×600 stellt (Changelog v0.9) – das ist **keine** interne Auflösung.

### Kacheln, Raster und Terrain
- Bewegung ist **kachelbasiert**: Jeder Richtungsdruck bewegt die Figur genau eine Kachel (TechRaptor-Vorschau; Littlewood-Wiki „How to play guide“).
- Das Stadtgebiet ist standardmäßig **50 × 50 Kacheln** und erweiterbar (jede Erweiterung entfernt 4 Spalten Waldrand) (Wiki „Your Town“).
- **Höhenstufen:** Basis-Ebene + 2 erhöhte Ebenen (3 Stufen); Absenken unter die Basis macht Wasser (Wiki „Your Town“, „How to play“; Reviews bestätigen „up to three total levels“).
- Terrain-Typen im Spiel: „Grassy Earth“, Dirt, Tilled Soil, Wasser, Böden/Wege („Flooring → Ground“), Brücken/Stege (Wiki „Grassy Earth“, „Tilled Soil“, Patch Notes).
- Terrain-Grafik wurde während der Entwicklung überarbeitet („Updated elevated land sprites“, „Updated Tree Sprites“, saisonale Wege) (Changelog).

### Gebäude
- Gebäude belegen Kachel-Flächen: Häuser 4×3, Büro/Steinbruch 5×3, Stadtplatz 8×7, Marktplatz 10×7, Ballon-Plattform 8×6 (Wiki „Your Town“).
- **Dächer und Außenwände sind getrennte, austauschbare Grafik-Sätze**: „Added 24 new roof and exterior wall designs for your house“ (v0.845).
- Gebäude haben saisonale Varianten und Nachtlichter (Changelog).

### Figuren und Animation
- Kleine Welt-Sprites plus größere, detaillierte Dialog-Porträts mit mehreren Gesichtsausdrücken (Reviews; Changelog).
- Dokumentierte Animationen: Laufen **und** Rennen („Slowed down run animation a bit“), Idle („Fixed weird running idle animation bug“), Emotes für Bewohner, Aktionen wie Hüpfen beim Insektenfangen, Angel-Animation, Hüpfen beim Hacken (Changelog).
- Charakteranpassung: über 7 Frisuren, Haarfarben, 3 Hauttöne, 7 Outfits (Wiki „How to play“).
- Ein Review beschreibt die Sprites als „tiny, sprite-based designs … a bit spare, but still recognizable“ und die Porträts als „chibi-esque“ (Cultured Vultures).

### Tiefensortierung und Verdeckung
- Changelog belegt **geschichtete Tiefensortierung**: „Fixed tool sprite showing through trees/ores“, „Fixed tool sprite being covered by your hair sprite“, „Fixed Evil tree's snoring sprite from being behind the tree“, „Weeds will no longer spawn directly behind houses“ (v0.9–v0.91, v0.752).
- **Nicht belegt:** ein Ausblenden/Durchsichtigwerden von Bäumen oder Häusern, wenn die Figur dahinter läuft. Dazu gibt es keine öffentliche Aussage. Die Changelog-Einträge sprechen für Sortierung, nicht für Transparenz.

### Gebiets-Paletten und Atmosphäre
- Gebietsspezifische Paletten (z. B. Endless Forest vs. Dust Caverns), Jahreszeiten-Farbwechsel, Regen, Tag/Nacht mit nächtlicher Beleuchtung (Changelog; Reviews kritisieren die Herbst-/Winter-Paletten teils als schwächer).
- Look-and-feel-Beschreibungen: „lo-fi 8-bit … very NES-inspired, but with a radiant colour palette“ (Keengamer), „gorgeous low-resolution town“ (GameSpace), „chunky sprites, saturated colour palettes“ (Spawning Point).
- UI: Kachel-Menüs (Inventar mit 10 Kategorien, Journal, Build-Mode-Knöpfe), Text in einer Nicht-Pixel-Schrift – von Teilen der Community kritisiert (Nintendo-Life-Kommentar).

## 2. Gestalterische Interpretation (nicht belegt)

- Die Angaben „Diagonal-down“, „bird view/isometric“ und „almost top-down view of the layers of terrain“ passen am besten zu einer **hohen 3/4-Schrägsicht von oben** – keine echte 45°-Isometrie und keine reine Draufsicht. Dafür sprechen auch die rechteckigen Kachel-Fußabdrücke (4×3, 5×3) und die Trennung von Dach- und Wandgrafiken.
- Die Höhenstufen werden als gestapelte Kachel-Ebenen mit eigenen Kanten-Sprites dargestellt (2D, Unity-Sprite-Sortierung).
- Die „chunky“ Figuren wirken wie Chibi-Figuren mit großem Kopf und kurzen Beinen; die genaue Pixelgröße ist offen.
- Das Raumgefühl entsteht aus: weiter, offener Karte, weichem Kamera-Follow, wenigen, großen Objekten, klaren Bodenmustern und Tiefe durch Überlappung.

## 3. Was wir übernehmen (eigene technische Entscheidungen)

| Beobachtung bei Littlewood | Unsere Entscheidung |
| --- | --- |
| Hohe 3/4-Top-down-Sicht, Norden oben | Übernommen: 3/4-Top-down, orthografisch, Norden oben, keine Isometrie |
| Kachelbasierte Welt mit großen Kachel-Flächen | 16-px-Kacheln, 80×60-Karte (größer als Littlewoods 50×50, weil wir nur eine Farm bauen) |
| Freie Bewegung wurde nachträglich als besserer Weg genannt | **Ergänzung 1b:** Keine steuerbare Spielfigur; der Spieler bewegt die Kamera frei per Touch/Maus (Hay-Day-Prinzip). Die Farm wird direkt über die Kamera verwaltet |
| Dächer/Wände als getrennte Sätze | Eigene Hausgrafik mit klarer Trennung Dach/Fassade; modularer Aufbau für spätere Gebäude vorgesehen |
| Tiefensortierung verdeckt Objekte | Y-Sortierung mit Fußursprung (ohne Fade, ohne zweite Kartenebene) |
| Höhenstufen | **Nicht in Etappe 1** – flache Farm; Höhen als spätere Etappe vorgemerkt |
| Gebiets-/Jahreszeiten-Paletten | Eigene Master-Palette; Gebietsvarianten später als Rampenvarianten |
| Scenic Mode (Übersicht) | Als Überblick-Zoomstufe 0.5× umgesetzt (60 × 34 Kacheln); Karten- und Kameralogik erlauben einen späteren Scenic Mode |
| Nicht-Pixel-Schrift wurde kritisiert | Offener Punkt für die Freigabe: eigene Pixel-Schrift für HUD |

## 4. Nicht behauptet

- Keine Aussagen über Littlewoods interne Renderauflösung, Pixelmaße von Kacheln oder Sprites, Animations-Framecounts, Shader, Lichtberechnung oder Engine-interne Sortierverfahren. Diese Dinge sind nicht öffentlich dokumentiert.
- Keine Kopie von Littlewood-Grafiken, -Figuren, -Gebäuden oder -Layouts.

## 5. Quellen

- gamedevelopertips.com – „The making of Littlewood“ (Interview mit Sean Young)
- Medium – Interview mit Sean Young (Einflüsse, Arbeitsweise)
- Steam – Littlewood (App 894940), Steam-News/Changelogs
- Littlewood-Wiki (Fandom): „Your Town“, „How to play guide for Littlewood“, „Grassy Earth“, „Tilled Soil“, „Versions/Archive“
- MobyGames – Littlewood (Perspektive „Diagonal-down“)
- The Spriters Resource – Littlewood (Perspektive-Tag, Sheet-Größen)
- TechRaptor – Littlewood Preview (Kachelbewegung)
- Rapid Reviews UK, GameSpace, Keengamer, Cultured Vultures, Nintendo Life, Spawning Point – Reviews (Look, Figuren, Paletten, UI)
