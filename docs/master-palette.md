# Master-Farbpalette

**Status:** verbindlich · Version 1.0
**Quelle der Wahrheit:** `data/palette.json` (maschinenlesbar, 80 Farben, 18 Rampen). Jedes Pixel in jedem Asset muss eine dieser Farben oder transparent sein. Die QA prüft das für alle PNGs.

## 1. Regeln

1. **Nur Palettenfarben verwenden.** Keine Zwischenfarben, keine Transparenzstufen, keine Farbverläufe.
2. **Pro Material eine Rampe** (3–6 Stufen). Schattieren heißt: innerhalb der Rampe dunkler/heller werden – nicht die Farbfamilie wechseln.
3. **Keine beliebigen neuen Farben pro Asset.** Braucht ein neues Motiv eine Farbe, wird sie hier und in `data/palette.json` ergänzt und begründet. Die QA bleibt die Instanz.
4. **Licht von oben links:** helle Stufen links/oben, dunkle rechts/unten.
5. **Kontur:** `ink_soft` für Figuren/Tiere/Gebäude/Zäune, `leaf_deep` für Pflanzen, `stone_deep` für Stein, `wood_deep` für Holz.
6. **Gebietsvarianten** dürfen später eigene Rampen-Varianten (z. B. Herbstlaub) bekommen – gleiche Anzahl Stufen, gleiche Konturregeln, gleiche Lichtrichtung.

## 2. Neutrale Farben

| Name | HEX | Verwendung |
| --- | --- | --- |
| `ink` | `#171326` | tiefste Kontur, Text-Außenkontur, Pupillen, HUD-Hintergrund |
| `ink_soft` | `#2a2438` | Standard-Außenkontur (Figuren, Tiere, Gebäude, Zäune, UI-Rahmen) |
| `shadow` | `#1d2f3f` | Bodenschatten, Kontaktschatten, Mauselöcher |
| `white_warm` | `#f7f1e3` | Hühnerfedern, Schürze, Blüten, Glasglanz, Text |

## 3. Rampen

### Gras und Wiesen (`grass`) – Kacheln, Grasflächen, Pflanzen
| Stufe | HEX | Hinweis |
| --- | --- | --- |
| `grass_deep` | `#1f4d2e` | tiefster Schatten, Basis unter hohem Gras |
| `grass_dark` | `#2f6b3a` | Halmfuß, Kantenlinie zum Untergrund |
| `grass_base` | `#47923f` | Grundton Wiese |
| `grass_light` | `#67b44e` | Halme, Lichtpunkte |
| `grass_hi` | `#93d162` | Spitzenlichter, Klee |
| `grass_pale` | `#c2e884` | seltene hellste Spitze (reserviert) |

### Laub und Vegetation (`foliage`) – Bäume, Büsche, Hecken
| Stufe | HEX | Hinweis |
| --- | --- | --- |
| `leaf_deep` | `#163a2d` | Kontur und Kernschatten der Krone |
| `leaf_dark` | `#1f5534` | Schattenseite rechts/unten |
| `leaf_base` | `#2d723d` | Grundton |
| `leaf_mid` | `#438c45` | mittlere Belichtung |
| `leaf_light` | `#63ad52` | Lichtseite links/oben |
| `leaf_hi` | `#8fd06b` | Spitzenlicht, Blattreflexe |

### Erde und Acker (`earth`) – Erde, Weg, Ufer
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `earth_deep` | `#3a2419` | tiefe Ritzen, Kieselkern |
| `earth_dark` | `#55361f` | Schatten, Krümel |
| `earth_base` | `#74492a` | Grundton Erde/Hof |
| `earth_mid` | `#97643a` | Krümel, Ufer, Wegkanten |
| `earth_light` | `#bd8b55` | Grundton Weg, Kiesel |
| `earth_pale` | `#dcb37c` | helle Kiesel, Wegsprenkel |

### Ackerboden (`soil`) – bestellte Beete
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `soil_deep` | `#2a1a12` | Furchenschatten, Löcher |
| `soil_dark` | `#3f2819` | Furchenlinie |
| `soil_base` | `#5a3a24` | Grundton Beet |
| `soil_mid` | `#79502f` | Furchenrücken |
| `soil_light` | `#9a6b41` | Scholle, Lichtkante |

### Holz (`wood`) – Stämme, Zäune, Türen, Möbel
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `wood_deep` | `#3b2a1e` | Kontur, Fugen |
| `wood_dark` | `#5a3f28` | Schattenseite |
| `wood_base` | `#7d5a37` | Grundton |
| `wood_mid` | `#a4784c` | Lichtkante, Markierung |
| `wood_light` | `#c99b68` | Highlights, Schnittflächen |

### Verwittertes Holz (`wood_weathered`) – alte Zäune, Stege
| `wood_grey_d` `#4a463c` · `wood_grey` `#6e6857` · `wood_grey_l` `#948c73` · `wood_grey_hl` `#b8af92` |

### Stein (`stone`) – Felsen, Sockel, Schornstein, Pflaster
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `stone_deep` | `#2f333f` | Kontur, Fugen |
| `stone_dark` | `#474d5c` | Schattenseite |
| `stone_base` | `#656d7e` | Grundton |
| `stone_mid` | `#8c95a4` | Lichtseite |
| `stone_light` | `#b6bfca` | Highlights |
| `stone_hi` | `#dbe2e8` | Spitzenlicht |

### Wasser (`water`) – Teich, Fluss, Brunnen
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `water_deep` | `#1c4468` | Uferkante im Wasser, tiefe Stellen |
| `water_dark` | `#28638f` | Wellenschatten |
| `water_base` | `#3b88b4` | Grundton |
| `water_mid` | `#62b0cf` | Wellenlinien |
| `water_light` | `#9fdce6` | Wellenlichter, Glas in Fenstern |
| `water_foam` | `#d6f5f2` | reservierter Schaum (später Wasseranimation) |

### Dächer (`roof`) – Ziegeldächer (Terrakotta)
| Stufe | HEX | Verwendung |
| --- | --- | --- |
| `roof_deep` | `#5e2620` | Traufe, Kontur, Schattenseite |
| `roof_dark` | `#8a3a2a` | rechte Dachhälfte, Schindelfugen |
| `roof_base` | `#b95133` | Grundton |
| `roof_mid` | `#d97845` | Schindel-Lichtkante |
| `roof_light` | `#ef9f66` | linke Dachhälfte, First |

### Fassade (`plaster`) – Putz, Wände
| `plaster_sh` `#a68c68` · `plaster_mid` `#ccb48c` · `plaster_base` `#e8d6b0` · `plaster_hi` `#f7ead0` |

### Akzentfarben

| Rampe | HEX-Werte | Verwendung |
| --- | --- | --- |
| `red` | `#8f3535` `#d6504a` `#ef8070` | Hutband, Läden, Beeren, Blüten, Hühnerkamm |
| `yellow` | `#b07f2e` `#f2c14e` `#ffe08a` | Strohhut, Knöpfe, Blüten, Auswahl-Ecken |
| `pink` | `#b85a86` `#e98bb0` `#f7bcd4` | Blüten, Wangen |
| `purple` | `#5a4690` `#8a6cc9` | reserviert (Beeren, Deko) |
| `blue` | `#2f4f96` `#4f7fd0` `#86b0ea` | Kleidung (NPC-Stilvorlage), Glasreflexe |
| `orange` | `#a8532a` `#e07b39` `#f5a860` | Herbstlaub, Schnabel, Beine, Kürbis |
| `skin` | `#8a5a3c` `#c08a5e` `#e8b98a` | Haut (NPC-Stilvorlage) |
| `hair` | `#3a2a2c` `#5e4338` `#8c6a4a` | Haare |

## 4. Verwendung in den Referenz-Assets

- **Gras/Erde/Weg/Acker/Wasser:** je Grundtextur + Kantenlinie (dunkelste Stufe)+ ein bis zwei Lichtstufen.
- **Baum:** `leaf_deep` (Kontur/Kern), `leaf_dark`, `leaf_base`, `leaf_mid`, `leaf_light`, `leaf_hi` + Stamm `wood`-Rampe.
- **Haus:** Dach `roof`-Rampe, Wand `plaster`-Rampe, Sockel/Schornstein `stone`, Tür/Balken `wood`, Läden `red`, Glas `blue`/`water_light`/`white_warm`, Blüten `red`/`pink`/`yellow`.
- **Figur (NPC-Stilvorlage, nicht steuerbar):** Strohhut `yellow`, Band `red`, Haare `hair`, Haut `skin`, Kleidung `blue`, Schürze `white_warm`, Stiefel `wood`, Augen `ink`, Kontur `ink_soft`.
- **Huhn:** `white_warm` + `plaster_base` (Schatten), Kamm/Lappen `red`, Schnabel/Beine `orange`, Kontur `ink_soft`.

## 5. Reservierte Farben

Aktuell nicht in Assets verwendet (bewusst reserviert): `grass_pale`, `water_foam`, `wood_grey_l`, `wood_grey_hl`, `purple_deep`, `purple_base`, `orange_light` und weitere Einzelstufen für kommende Motive (Herbst, Nacht, Tiere, UI). Sie sind Teil der verbindlichen Palette und dürfen ohne neue Dokumentation genutzt werden.
