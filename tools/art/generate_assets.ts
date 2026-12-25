// Erzeugt alle Referenz-Assets, das Manifest und die Übersichtsgrafik.
// Aufruf: bun run tools/art/generate_assets.ts
import { writeFileSync, mkdirSync } from "node:fs";
import { Canvas, savePNG, COLORS, PALETTE_JSON } from "./lib.ts";
import { drawTerrainAtlas, TILE, ATLAS_COLS, ATLAS_ROWS } from "./terrain.ts";
import {
  drawTree,
  drawBush,
  drawFenceSheet,
  drawFarmhouse,
  drawRock,
  drawStump,
  drawSign,
  drawChickenSheet,
  drawShadowSprite,
  drawSelectCorners,
  drawJoystickBase,
  drawJoystickKnob,
  drawInteractButton,
} from "./objects.ts";
import { drawPlayerSheet } from "./characters.ts";

type ManifestEntry = {
  path: string;
  width: number;
  height: number;
  kind: "tileset" | "sprite" | "spritesheet" | "ui" | "fx";
  tile_size?: number;
  columns?: number;
  rows?: number;
  note?: string;
};

const manifest: ManifestEntry[] = [];

function emit(path: string, canvas: Canvas, kind: ManifestEntry["kind"], extra: Partial<ManifestEntry> = {}): Canvas {
  savePNG(path, canvas);
  manifest.push({ path, width: canvas.w, height: canvas.h, kind, ...extra });
  return canvas;
}

const terrain = emit("assets/terrain/terrain_atlas.png", drawTerrainAtlas(), "tileset", {
  tile_size: TILE,
  columns: ATLAS_COLS,
  rows: ATLAS_ROWS,
  note: "Grasvarianten (Reihe 0), Autotile-Blöcke (Reihe 1-4), Innen-Ecken (Reihe 5), Deko (Reihe 6)",
});

const tree = emit("assets/objects/tree.png", drawTree(), "sprite");
const bush = emit("assets/objects/bush.png", drawBush(), "sprite");
const fence = emit("assets/objects/fence.png", drawFenceSheet(), "spritesheet", {
  tile_size: TILE,
  columns: 4,
  rows: 1,
  note: "0=horizontal, 1=vertikal, 2=Pfosten, 3=Gatter",
});
const house = emit("assets/objects/farmhouse.png", drawFarmhouse(), "sprite");
const rock = emit("assets/objects/rock.png", drawRock(), "sprite");
const stump = emit("assets/objects/stump.png", drawStump(), "sprite");
const sign = emit("assets/objects/sign.png", drawSign(), "sprite");
const chicken = emit("assets/objects/chicken.png", drawChickenSheet(), "spritesheet", {
  columns: 3,
  rows: 1,
  note: "3 Frames: stehen, picken, nicken",
});
const shadow = emit("assets/fx/shadow.png", drawShadowSprite(), "fx");
const selectCorners = emit("assets/fx/select_corner.png", drawSelectCorners(), "fx", {
  columns: 4,
  rows: 1,
  note: "Auswahl-Ecken 8x8: oben-links, oben-rechts, unten-links, unten-rechts",
});
// Keine steuerbare Spielfigur im Spiel: Das Figuren-Sheet ist die Stilvorlage für spätere NPCs.
const player = emit("assets/characters/player.png", drawPlayerSheet(), "spritesheet", {
  columns: 3,
  rows: 4,
  note: "NPC-Stilvorlage (nicht vom Spieler gesteuert): Reihen unten, oben, links, rechts; Spalten idle, Schritt A, Schritt B",
});

// ---------------- Übersichtsgrafik (3x pixelgenau skaliert) ----------------
function buildOverview(): Canvas {
  const W = 320;
  const H = 312;
  const base = new Canvas(W, H);
  base.rect(0, 0, W, H, "ink_soft");
  // dezente Rahmenlinien
  base.hline(4, W - 5, 4, "stone_dark");
  base.hline(4, W - 5, H - 5, "stone_dark");

  // Reihe 1: Grasvarianten + Materialien
  base.blit(terrain, 0, 0, 128, 16, 8, 10);
  const dirtFull = (() => {
    const t = new Canvas(16, 16);
    t.blit(terrain, 0 * 16 + 3 * 16, 1 * 16 + 3 * 16, 16, 16, 0, 0);
    return t;
  })();
  // Materialien: Mitte des Autotile-Blocks (Maske 15)
  const blocks: [string, number, number][] = [
    ["dirt", 0, 1],
    ["path", 4, 1],
    ["tilled", 8, 1],
    ["water", 12, 1],
  ];
  blocks.forEach(([, col, row], i) => {
    base.blit(terrain, (col + 3) * 16, (row + 3) * 16, 16, 16, 152 + i * 20, 10);
  });
  void dirtFull;

  // Reihe 2: Autotile-Blöcke 4x4
  blocks.forEach(([, col, row], i) => {
    base.blit(terrain, col * 16, row * 16, 64, 64, 8 + i * 76, 34);
  });
  // Innen-Ecken
  base.blit(terrain, 0, 5 * 16, 64, 16, 8, 102);
  base.blit(terrain, 64, 5 * 16, 64, 16, 80, 102);
  base.blit(terrain, 128, 5 * 16, 64, 16, 152, 102);
  base.blit(terrain, 192, 5 * 16, 64, 16, 224, 102);

  // Reihe 3: Objekte
  base.blit(tree, 0, 0, 32, 48, 8, 122);
  base.blit(bush, 0, 0, 16, 16, 46, 154);
  base.rect(45, 153, 18, 18, "grass_base");
  base.blit(bush, 0, 0, 16, 16, 46, 154);
  base.blit(fence, 0, 0, 64, 16, 70, 124);
  base.blit(rock, 0, 0, 16, 16, 70, 148);
  base.blit(stump, 0, 0, 16, 16, 88, 148);
  base.blit(sign, 0, 0, 16, 24, 106, 140);
  base.blit(chicken, 0, 0, 48, 16, 128, 140);
  base.blit(shadow, 0, 0, 16, 8, 128, 160);
  base.blit(selectCorners, 0, 0, 32, 8, 70, 170);
  base.blit(player, 0, 0, 48, 96, 184, 122);
  // Deko-Kacheln
  base.blit(terrain, 0, 6 * 16, 128, 16, 8, 176);
  base.blit(terrain, 128, 6 * 16, 128, 16, 8, 194);

  // Haus
  base.blit(house, 0, 0, 80, 80, 246, 122 + 30);

  // Palette-Felder
  const keys = Object.keys(COLORS);
  keys.forEach((key, i) => {
    const x = 8 + (i % 24) * 13;
    const y = 260 + Math.floor(i / 24) * 14;
    base.rect(x, y, 11, 11, key);
    base.set(x, y, "white_warm");
  });

  // 3x pixelgenau
  const out = new Canvas(W * 3, H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = out.getKey(x, y);
      void px;
      const i = (y * W + x) * 4;
      const a = base.data[i + 3];
      if (a === 0) continue;
      for (let dy = 0; dy < 3; dy++) {
        for (let dx = 0; dx < 3; dx++) {
          const di = ((y * 3 + dy) * out.w + (x * 3 + dx)) * 4;
          out.data[di] = base.data[i];
          out.data[di + 1] = base.data[i + 1];
          out.data[di + 2] = base.data[i + 2];
          out.data[di + 3] = 255;
        }
      }
    }
  }
  return out;
}

savePNG("docs/reference/asset-overview.png", buildOverview());

mkdirSync("data", { recursive: true });
writeFileSync("data/asset_manifest.json", JSON.stringify({ version: 1, assets: manifest }, null, 2) + "\n");
writeFileSync("data/palette_keys.json", JSON.stringify({ count: Object.keys(COLORS).length, keys: Object.keys(COLORS) }, null, 2) + "\n");
void PALETTE_JSON;
console.log(`Assets erzeugt: ${manifest.length}`);
for (const m of manifest) console.log(`  ${m.path}  ${m.width}x${m.height}`);
