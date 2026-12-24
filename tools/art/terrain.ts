// Terrain-Atlas: Gras, Erde, Weg, Ackerboden, Wasser + Autotile-Bloecke + Innen- und Aussenecken + Deko.
// Atlas: 16 Spalten x 8 Reihen, je Kachel 16x16 px (256x128 px).
import { Canvas, hash2d } from "./lib.ts";

export const TILE = 16;
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 8;

export type TerrainId = "dirt" | "path" | "tilled" | "water";

/** Autotile-Block: 4x4 Kacheln. Index = N*1 + O*2 + S*4 + W*8. Bit gesetzt = Nachbar gehoert zur selben Flaeche. */
export const TERRAIN_BLOCK: Record<TerrainId, { col: number; row: number }> = {
  dirt: { col: 0, row: 1 },
  path: { col: 4, row: 1 },
  tilled: { col: 8, row: 1 },
  water: { col: 12, row: 1 },
};

/** Innen-Ecken als Overlay (transparent, nur die Ecke wird gezeichnet). Reihenfolge: NO, SO, SW, NW. */
export const INNER_CORNER_ROW = 5;
export const INNER_CORNER_ORDER = ["NE", "SE", "SW", "NW"] as const;

/** Grasvarianten in Reihe 0. */
export const GRASS_VARIANTS = ["plain_a", "plain_b", "tuft_a", "tuft_b", "flower_white", "flower_yellow", "clover", "pebble"] as const;

/** Deko-Kacheln in Reihe 6 (auf Grasboden setzbar). */
export const DECO_ROW = 6;
export const DECO_TILES = [
  "flower_red",
  "flower_red_b",
  "flower_pink",
  "flower_pink_b",
  "flower_mix",
  "tall_grass",
  "tall_grass_b",
  "pebbles",
  "pebbles_b",
  "clover_patch",
  "mushroom",
  "mushroom_b",
  "leaves",
  "leaves_b",
  "dandelion",
  "dandelion_b",
] as const;

const N = 1;
const E = 2;
const S = 4;
const W = 8;

// ---------- Textur-Bausteine (immer mit globalen Kachelkoordinaten aufgerufen, damit Kanten zusammenpassen) ----------

function blade(c: Canvas, ox: number, oy: number, x: number, y: number): void {
  // 2px hoher Gras-Halm mit dunklem Fuss
  c.set(ox + x, oy + y, "grass_light");
  c.set(ox + x, oy + y + 1, "grass_dark");
  if (y > 0) c.set(ox + x, oy + y - 1, "grass_hi");
}

function tuft(c: Canvas, ox: number, oy: number, x: number, y: number): void {
  c.set(ox + x + 1, oy + y, "grass_light");
  c.set(ox + x + 3, oy + y, "grass_light");
  c.set(ox + x, oy + y + 1, "grass_light");
  c.set(ox + x + 2, oy + y + 1, "grass_hi");
  c.set(ox + x + 4, oy + y + 1, "grass_light");
  c.hline(ox + x, ox + x + 4, oy + y + 2, "grass_dark");
}

function flowerOpen(c: Canvas, ox: number, oy: number, cx: number, cy: number, petal: string, petalHi: string, center: string, centerHi?: string): void {
  c.set(ox + cx, oy + cy - 1, petal);
  c.set(ox + cx - 1, oy + cy, petal);
  c.set(ox + cx, oy + cy, center);
  if (centerHi) c.set(ox + cx, oy + cy, centerHi);
  c.set(ox + cx + 1, oy + cy, petal);
  c.set(ox + cx, oy + cy + 1, petalHi);
  // Stiel
  c.set(ox + cx, oy + cy + 2, "grass_dark");
  c.set(ox + cx + 1, oy + cy + 3, "grass_dark");
}

function pebble(c: Canvas, ox: number, oy: number, x: number, y: number, big = false): void {
  if (big) {
    c.hline(ox + x, ox + x + 2, oy + y, "stone_light");
    c.hline(ox + x - 1, ox + x + 3, oy + y + 1, "stone_base");
    c.set(ox + x - 1, oy + y + 1, "stone_mid");
    c.hline(ox + x - 1, ox + x + 2, oy + y + 2, "stone_dark");
    c.set(ox + x + 3, oy + y + 1, "shadow");
    c.set(ox + x + 3, oy + y + 2, "shadow");
  } else {
    c.hline(ox + x, ox + x + 1, oy + y, "stone_light");
    c.hline(ox + x - 1, ox + x + 2, oy + y + 1, "stone_base");
    c.set(ox + x + 2, oy + y + 1, "stone_dark");
    c.set(ox + x + 2, oy + y + 2, "shadow");
  }
}

function drawGrassBase(c: Canvas, ox: number, oy: number, seed = 0): void {
  c.rect(ox, oy, TILE, TILE, "grass_base");
  // kontrollierte, feste Texturpunkte (kein Rauschen): kleine 2px-Halme
  const spots: [number, number][] = [
    [2, 3],
    [10, 2],
    [13, 8],
    [5, 11],
    [14, 13],
  ];
  for (const [x, y] of spots) {
    const h = hash2d(x, y, 11 + seed);
    c.set(ox + x, oy + y, "grass_light");
    c.set(ox + x, oy + y + 1, "grass_dark");
    if (h > 0.6) c.set(ox + x + 1, oy + y, "grass_base");
  }
  c.set(ox + 7, oy + 6, "grass_dark");
  c.set(ox + 3, oy + 14, "grass_dark");
}

function drawGrassVariant(c: Canvas, ox: number, oy: number, variant: number): void {
  drawGrassBase(c, ox, oy, variant);
  switch (variant) {
    case 1:
      blade(c, ox, oy, 4, 5);
      blade(c, ox, oy, 11, 9);
      blade(c, ox, oy, 7, 13);
      break;
    case 2:
      tuft(c, ox, oy, 5, 7);
      blade(c, ox, oy, 12, 3);
      break;
    case 3:
      tuft(c, ox, oy, 9, 10);
      blade(c, ox, oy, 3, 4);
      blade(c, ox, oy, 13, 5);
      break;
    case 4:
      flowerOpen(c, ox, oy, 5, 6, "white_warm", "white_warm", "yellow_base", "yellow_light");
      flowerOpen(c, ox, oy, 11, 11, "white_warm", "white_warm", "yellow_base", "yellow_base");
      blade(c, ox, oy, 3, 12);
      break;
    case 5:
      flowerOpen(c, ox, oy, 6, 11, "yellow_base", "yellow_light", "orange_base");
      flowerOpen(c, ox, oy, 11, 5, "yellow_base", "yellow_light", "orange_base");
      blade(c, ox, oy, 13, 13);
      break;
    case 6:
      // Klee
      for (const [x, y] of [
        [4, 9],
        [8, 5],
        [11, 11],
      ]) {
        c.set(ox + x, oy + y, "grass_hi");
        c.set(ox + x + 1, oy + y, "grass_light");
        c.set(ox + x, oy + y + 1, "grass_dark");
      }
      break;
    case 7:
      pebble(c, ox, oy, 6, 9);
      blade(c, ox, oy, 12, 4);
      break;
  }
}

function speckleBase(c: Canvas, ox: number, oy: number, base: string, seed: number, dark: string, mid: string, light: string): void {
  c.rect(ox, oy, TILE, TILE, base);
  // Feste, kontrollierte Struktur: 2px-Krümel + einzelne Punkte, an festen Plätzen
  const crumbs: [number, number, string][] = [
    [3, 3, dark],
    [10, 6, mid],
    [6, 11, dark],
    [13, 12, mid],
    [2, 8, mid],
    [8, 2, mid],
  ];
  for (const [x, y, col] of crumbs) {
    const h = hash2d(x, y, seed);
    c.set(ox + x, oy + y, col);
    c.set(ox + x + 1, oy + y, h > 0.5 ? light : col);
    if (h > 0.75) c.set(ox + x, oy + y + 1, col);
  }
  c.set(ox + 12, oy + 2, light);
  c.set(ox + 5, oy + 6, light);
  c.set(ox + 14, oy + 8, dark);
  c.set(ox + 1, oy + 13, dark);
}

function drawDirtBase(c: Canvas, ox: number, oy: number): void {
  speckleBase(c, ox, oy, "earth_base", 3, "earth_dark", "earth_mid", "earth_light");
  // kleiner Kiesel
  c.set(ox + 8, oy + 13, "earth_pale");
  c.set(ox + 9, oy + 13, "earth_mid");
}

function drawPathBase(c: Canvas, ox: number, oy: number): void {
  speckleBase(c, ox, oy, "earth_light", 5, "earth_mid", "earth_pale", "earth_pale");
  // plattgetretener Kies
  pebble(c, ox, oy, 4, 12, false);
  pebble(c, ox, oy, 10, 4, false);
}

function drawTilledBase(c: Canvas, ox: number, oy: number): void {
  c.rect(ox, oy, TILE, TILE, "soil_base");
  for (let y = 0; y < TILE; y++) {
    if (y % 4 === 0) c.hline(ox, ox + 15, oy + y, "soil_dark");
    if (y % 4 === 1) {
      for (let x = 0; x < TILE; x++) {
        if (hash2d(x, y, 21) > 0.62) c.set(ox + x, oy + y, "soil_light");
        else c.set(ox + x, oy + y, "soil_mid");
      }
    }
    if (y % 4 === 2) {
      c.set(ox + 5, oy + y, "soil_deep");
      c.set(ox + 12, oy + y, "soil_deep");
    }
  }
  c.set(ox + 2, oy + 2, "soil_light");
  c.set(ox + 9, oy + 10, "soil_light");
  c.set(ox + 14, oy + 6, "soil_mid");
}

function drawWaterBase(c: Canvas, ox: number, oy: number): void {
  c.rect(ox, oy, TILE, TILE, "water_base");
  // ruhige, wiederholbare Wellenlinien
  const waves: [number, number, number][] = [
    [2, 3, 3],
    [9, 4, 4],
    [4, 8, 4],
    [11, 9, 3],
    [1, 13, 3],
    [8, 14, 5],
  ];
  for (const [x, y, len] of waves) {
    c.hline(ox + x, ox + Math.min(15, x + len), oy + y, "water_mid");
    c.set(ox + x, oy + y, "water_light");
    c.set(ox + x + 1, oy + y + 1, "water_dark");
    c.set(ox + Math.min(15, x + len), oy + y + 1, "water_dark");
  }
  c.set(ox + 6, oy + 5, "water_light");
  c.set(ox + 14, oy + 12, "water_dark");
}

function drawTerrainBase(c: Canvas, ox: number, oy: number, terrain: TerrainId): void {
  switch (terrain) {
    case "dirt":
      drawDirtBase(c, ox, oy);
      return;
    case "path":
      drawPathBase(c, ox, oy);
      return;
    case "tilled":
      drawTilledBase(c, ox, oy);
      return;
    case "water":
      drawWaterBase(c, ox, oy);
      return;
  }
}

// ---------- Kantenlogik ----------

function jitter(a: number, b: number, seed: number): number {
  return hash2d(a, b, seed) > 0.5 ? 1 : 0;
}

/** true, wenn Pixel (lx,ly) auf der Randseite liegt (Rim des Untergrunds). */
function inRim(lx: number, ly: number, mask: number, depth: number, cornerRadius: number): boolean {
  const openN = (mask & N) === 0;
  const openE = (mask & E) === 0;
  const openS = (mask & S) === 0;
  const openW = (mask & W) === 0;
  const jN = jitter(lx, 1, 31);
  const jS = jitter(lx, 2, 32);
  const jW = jitter(ly, 3, 33);
  const jE = jitter(ly, 4, 34);
  if (openN && ly <= depth - 1 + jN) return true;
  if (openS && ly >= TILE - depth - jS) return true;
  if (openW && lx <= depth - 1 + jW) return true;
  if (openE && lx >= TILE - depth - jE) return true;
  // Aussenecken abrunden
  if (openN && openW && lx + ly <= cornerRadius) return true;
  if (openN && openE && 15 - lx + ly <= cornerRadius) return true;
  if (openS && openW && lx + 15 - ly <= cornerRadius) return true;
  if (openS && openE && 15 - lx + 15 - ly <= cornerRadius) return true;
  return false;
}

/** Zeichnet die Kachel eines Autotile-Blocks (Basis + Rand zum Gras). */
function drawAutoTile(c: Canvas, ox: number, oy: number, terrain: TerrainId, mask: number): void {
  drawTerrainBase(c, ox, oy, terrain);
  if (mask === 15) return;

  if (terrain === "water") {
    // Ufer: Erde am Rand, dunkle Uferkante zum Wasser, helle Schaumkante an der Nord/West-Seite
    const bank = (lx: number, ly: number) => inRim(lx, ly, mask, 2, 5);
    for (let ly = 0; ly < TILE; ly++) {
      for (let lx = 0; lx < TILE; lx++) {
        if (bank(lx, ly)) {
          c.set(ox + lx, oy + ly, "earth_mid");
          if (hash2d(lx, ly, 41) > 0.86) c.set(ox + lx, oy + ly, "earth_light");
        } else {
          // Kante: Wasserpixel direkt neben Ufer
          const near =
            bank(lx - 1, ly) || bank(lx + 1, ly) || bank(lx, ly - 1) || bank(lx, ly + 1) ||
            (lx > 0 && ly > 0 && bank(lx - 1, ly - 1)) ||
            (lx < 15 && ly > 0 && bank(lx + 1, ly - 1)) ||
            (lx > 0 && ly < 15 && bank(lx - 1, ly + 1)) ||
            (lx < 15 && ly < 15 && bank(lx + 1, ly + 1));
          if (near) c.set(ox + lx, oy + ly, "water_deep");
        }
      }
    }
    // Uferkante zur Wiese (dunkle Linie am Rand)
    for (let ly = 0; ly < TILE; ly++) {
      for (let lx = 0; lx < TILE; lx++) {
        const isBank = bank(lx, ly);
        if (!isBank) continue;
        const outer =
          (lx === 0 && (mask & W) === 0) ||
          (lx === 15 && (mask & E) === 0) ||
          (ly === 0 && (mask & N) === 0) ||
          (ly === 15 && (mask & S) === 0);
        // Gras-Anschluss: 2px Grasrand hinter dem Ufer
        const onOuterEdge = (ly === 0 && (mask & N) === 0) || (lx === 0 && (mask & W) === 0) || (lx === 15 && (mask & E) === 0) || (ly === 15 && (mask & S) === 0);
        if (outer && onOuterEdge) c.set(ox + lx, oy + ly, "grass_base");
      }
    }
    // Schaumkante: 1px helle Linie auf der Wasserseite von Nord- und West-Ufern
    for (let ly = 0; ly < TILE; ly++) {
      for (let lx = 0; lx < TILE; lx++) {
        if (bank(lx, ly)) continue;
        const northBank = ly > 0 && bank(lx, ly - 1) && (mask & N) === 0;
        const westBank = lx > 0 && bank(lx - 1, ly) && (mask & W) === 0;
        if ((northBank || westBank) && hash2d(lx, ly, 43) > 0.25) c.set(ox + lx, oy + ly, "water_mid");
      }
    }
    return;
  }

  // Gras-Rand ueber Erde/Weg/Acker
  const grass = (lx: number, ly: number) => inRim(lx, ly, mask, 3, 5);
  for (let ly = 0; ly < TILE; ly++) {
    for (let lx = 0; lx < TILE; lx++) {
      if (!grass(lx, ly)) continue;
      c.set(ox + lx, oy + ly, "grass_base");
    }
  }
  // Textur im Grasrand: ein paar Halme
  for (let ly = 0; ly < TILE; ly++) {
    for (let lx = 0; lx < TILE; lx++) {
      if (!grass(lx, ly)) continue;
      if (hash2d(lx, ly, 47) > 0.9) c.set(ox + lx, oy + ly, "grass_light");
    }
  }
  // Dunkle Kante (Sel-Out) zwischen Grasrand und Untergrund
  for (let ly = 0; ly < TILE; ly++) {
    for (let lx = 0; lx < TILE; lx++) {
      if (grass(lx, ly)) continue;
      const near =
        grass(lx - 1, ly) || grass(lx + 1, ly) || grass(lx, ly - 1) || grass(lx, ly + 1);
      if (near) c.set(ox + lx, oy + ly, "grass_dark");
    }
  }
}

/** Innen-Ecke: Gras (bzw. Ufer) schiebt sich in die Ecke einer Flaeche. corner: 0=NO,1=SO,2=SW,3=NW */
function drawInnerCorner(c: Canvas, ox: number, oy: number, terrain: TerrainId, corner: number): void {
  const radius = 6;
  const inside = (lx: number, ly: number): boolean => {
    switch (corner) {
      case 0:
        return 15 - lx + ly <= radius; // NO
      case 1:
        return 15 - lx + 15 - ly <= radius; // SO
      case 2:
        return lx + 15 - ly <= radius; // SW
      default:
        return lx + ly <= radius; // NW
    }
  };
  for (let ly = 0; ly < TILE; ly++) {
    for (let lx = 0; lx < TILE; lx++) {
      if (!inside(lx, ly)) continue;
      let col = "grass_base";
      if (terrain === "water") {
        col = "earth_mid";
      }
      c.set(ox + lx, oy + ly, col);
    }
  }
  for (let ly = 0; ly < TILE; ly++) {
    for (let lx = 0; lx < TILE; lx++) {
      if (!inside(lx, ly)) continue;
      const edge =
        !inside(Math.max(0, lx - 1), ly) ||
        !inside(Math.min(15, lx + 1), ly) ||
        !inside(lx, Math.max(0, ly - 1)) ||
        !inside(lx, Math.min(15, ly + 1));
      // Nur die Kante zeichnen, die im Kachelinneren liegt (nicht die Kachelgrenze)
      const atBorder =
        (lx === 0 && (corner === 2 || corner === 3)) ||
        (lx === 15 && (corner === 0 || corner === 1)) ||
        (ly === 0 && (corner === 0 || corner === 3)) ||
        (ly === 15 && (corner === 1 || corner === 2));
      if (edge && !atBorder) c.set(ox + lx, oy + ly, terrain === "water" ? "water_deep" : "grass_dark");
    }
  }
}

function drawDecoTile(c: Canvas, ox: number, oy: number, index: number): void {
  drawGrassBase(c, ox, oy, 100 + index);
  switch (index) {
    case 0:
      flowerOpen(c, ox, oy, 5, 6, "red_base", "red_light", "red_deep");
      flowerOpen(c, ox, oy, 11, 10, "red_base", "red_light", "red_deep");
      flowerOpen(c, ox, oy, 10, 4, "red_light", "red_light", "red_deep");
      break;
    case 1:
      flowerOpen(c, ox, oy, 4, 10, "red_base", "red_light", "red_deep");
      flowerOpen(c, ox, oy, 9, 5, "red_base", "red_light", "red_deep");
      tuft(c, ox, oy, 8, 11);
      break;
    case 2:
      flowerOpen(c, ox, oy, 5, 7, "pink_base", "pink_light", "pink_deep");
      flowerOpen(c, ox, oy, 11, 5, "pink_base", "pink_light", "pink_deep");
      flowerOpen(c, ox, oy, 8, 12, "pink_light", "pink_light", "pink_deep");
      break;
    case 3:
      flowerOpen(c, ox, oy, 4, 11, "pink_base", "pink_light", "pink_deep");
      flowerOpen(c, ox, oy, 10, 8, "pink_light", "pink_light", "pink_deep");
      blade(c, ox, oy, 13, 3);
      break;
    case 4:
      flowerOpen(c, ox, oy, 4, 5, "white_warm", "white_warm", "yellow_base", "yellow_light");
      flowerOpen(c, ox, oy, 10, 8, "yellow_base", "yellow_light", "orange_base");
      flowerOpen(c, ox, oy, 6, 12, "pink_base", "pink_light", "pink_deep");
      break;
    case 5:
      // hohes Gras: 3 breite Halme
      for (const x of [3, 8, 12]) {
        c.vline(ox + x, oy + 7, oy + 13, "grass_light");
        c.vline(ox + x + 1, oy + 8, oy + 13, "grass_dark");
        c.set(ox + x, oy + 7, "grass_hi");
        c.set(ox + x - 1, oy + 9, "grass_light");
        c.set(ox + x + 1, oy + 8, "grass_light");
      }
      c.hline(ox + 1, ox + 14, oy + 14, "grass_deep");
      break;
    case 6:
      for (const x of [2, 6, 10, 13]) {
        const top = 6 + (x % 3);
        c.vline(ox + x, oy + top, oy + 13, "grass_light");
        c.vline(ox + x + 1, oy + top + 2, oy + 13, "grass_dark");
        c.set(ox + x, oy + top, "grass_hi");
      }
      c.hline(ox + 1, ox + 14, oy + 14, "grass_deep");
      break;
    case 7:
      pebble(c, ox, oy, 5, 6, true);
      pebble(c, ox, oy, 11, 11, false);
      break;
    case 8:
      pebble(c, ox, oy, 9, 5, true);
      pebble(c, ox, oy, 4, 11, false);
      pebble(c, ox, oy, 12, 12, false);
      break;
    case 9:
      for (const [x, y] of [
        [3, 5],
        [6, 8],
        [10, 6],
        [12, 11],
        [5, 12],
        [9, 12],
      ]) {
        c.set(ox + x, oy + y, "grass_hi");
        c.set(ox + x + 1, oy + y, "grass_light");
        c.set(ox + x, oy + y + 1, "grass_dark");
      }
      break;
    case 10:
      // Pilz: rot mit weissen Punkten
      c.rect(ox + 6, oy + 9, 4, 3, "white_warm");
      c.set(ox + 6, oy + 11, "plaster_mid");
      c.set(ox + 9, oy + 11, "plaster_mid");
      c.hline(ox + 4, ox + 11, oy + 6, "red_base");
      c.hline(ox + 5, ox + 10, oy + 5, "red_light");
      c.hline(ox + 5, ox + 10, oy + 7, "red_deep");
      c.set(ox + 6, oy + 6, "white_warm");
      c.set(ox + 9, oy + 6, "white_warm");
      c.hline(ox + 5, ox + 11, oy + 12, "grass_deep");
      break;
    case 11:
      c.rect(ox + 10, oy + 9, 3, 2, "white_warm");
      c.set(ox + 10, oy + 11, "plaster_mid");
      c.hline(ox + 9, ox + 13, oy + 7, "orange_base");
      c.hline(ox + 10, ox + 12, oy + 6, "orange_light");
      c.set(ox + 11, oy + 7, "orange_deep");
      c.hline(ox + 3, ox + 6, oy + 5, "red_base");
      c.hline(ox + 4, ox + 5, oy + 4, "red_light");
      c.set(ox + 5, oy + 6, "white_warm");
      break;
    case 12:
      // Laubblätter
      c.hline(ox + 4, ox + 6, oy + 8, "orange_base");
      c.set(ox + 5, oy + 9, "orange_deep");
      c.hline(ox + 10, ox + 12, oy + 11, "yellow_base");
      c.set(ox + 11, oy + 12, "yellow_deep");
      c.set(ox + 8, oy + 5, "leaf_light");
      break;
    case 13:
      c.hline(ox + 3, ox + 4, oy + 6, "yellow_base");
      c.set(ox + 4, oy + 7, "yellow_deep");
      c.hline(ox + 9, ox + 11, oy + 9, "orange_base");
      c.set(ox + 10, oy + 10, "orange_deep");
      c.set(ox + 12, oy + 4, "red_base");
      break;
    case 14:
      // Loewenzahn
      c.set(ox + 5, oy + 6, "yellow_base");
      c.set(ox + 4, oy + 7, "yellow_light");
      c.set(ox + 5, oy + 7, "yellow_base");
      c.set(ox + 6, oy + 7, "yellow_base");
      c.set(ox + 5, oy + 8, "yellow_deep");
      c.set(ox + 5, oy + 9, "grass_dark");
      c.set(ox + 5, oy + 10, "grass_dark");
      blade(c, ox, oy, 11, 11);
      break;
    case 15:
      c.set(ox + 10, oy + 5, "yellow_base");
      c.set(ox + 9, oy + 6, "yellow_light");
      c.set(ox + 10, oy + 6, "yellow_base");
      c.set(ox + 11, oy + 6, "yellow_base");
      c.set(ox + 10, oy + 7, "yellow_deep");
      c.vline(ox + 10, oy + 8, oy + 10, "grass_dark");
      tuft(c, ox, oy, 3, 9);
      break;
  }
}

export function drawTerrainAtlas(): Canvas {
  const c = new Canvas(ATLAS_COLS * TILE, ATLAS_ROWS * TILE);

  // Reihe 0: Grasvarianten
  GRASS_VARIANTS.forEach((_, i) => drawGrassVariant(c, i * TILE, 0, i));

  // Autotile-Blöcke
  for (const terrain of Object.keys(TERRAIN_BLOCK) as TerrainId[]) {
    const { col, row } = TERRAIN_BLOCK[terrain];
    for (let idx = 0; idx < 16; idx++) {
      const tx = col + (idx % 4);
      const ty = row + Math.floor(idx / 4);
      drawAutoTile(c, tx * TILE, ty * TILE, terrain, idx);
    }
  }

  // Innen-Ecken (Overlay)
  for (const terrain of Object.keys(TERRAIN_BLOCK) as TerrainId[]) {
    const col = TERRAIN_BLOCK[terrain].col;
    for (let corner = 0; corner < 4; corner++) {
      drawInnerCorner(c, (col + corner) * TILE, INNER_CORNER_ROW * TILE, terrain, corner);
    }
  }

  // Deko-Kacheln
  for (let i = 0; i < DECO_TILES.length; i++) drawDecoTile(c, i * TILE, DECO_ROW * TILE, i);

  return c;
}
