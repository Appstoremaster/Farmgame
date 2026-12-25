// Referenz-Objekte: Baum, Busch, Zaun, Bauernhaus, Fels, Baumstumpf, Schild, Huhn, Schatten, UI.
import { Canvas, hash2d } from "./lib.ts";

type Rect = { x0: number; y0: number; x1: number; y1: number };

function insideLobes(x: number, y: number, lobes: [number, number, number][]): boolean {
  for (const [cx, cy, r] of lobes) {
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}

/** Schattierter, aus mehreren Kreisen zusammengesetzter Blob mit Licht von oben links. */
function drawLobedBlob(
  c: Canvas,
  ox: number,
  oy: number,
  lobes: [number, number, number][],
  ramp: string[],
  bbox: Rect,
  seed: number,
  noise = 0.16,
): void {
  for (let y = bbox.y0; y <= bbox.y1; y++) {
    for (let x = bbox.x0; x <= bbox.x1; x++) {
      if (!insideLobes(x, y, lobes)) continue;
      const nx = (x - bbox.x0) / Math.max(1, bbox.x1 - bbox.x0);
      const ny = (y - bbox.y0) / Math.max(1, bbox.y1 - bbox.y0);
      const n = (hash2d(x >> 1, y >> 1, seed) - 0.5) * noise;
      let v = 0.6 * nx + 0.85 * ny - 0.32 + n;
      v = Math.max(0, Math.min(0.999, v));
      const band = Math.floor(v * ramp.length);
      c.set(ox + x, oy + y, ramp[band]);
    }
  }
}

// ---------------- Baum (32x48) ----------------

export function drawTree(): Canvas {
  const c = new Canvas(32, 48);
  // Bodenschatten
  c.ellipse(17, 45, 12, 2.6, "shadow");
  // Stamm
  c.rect(13, 34, 6, 11, "wood_dark");
  c.vline(14, 35, 44, "wood_base");
  c.vline(15, 36, 43, "wood_base");
  c.set(14, 38, "wood_mid");
  c.set(15, 41, "wood_mid");
  c.set(18, 36, "wood_deep");
  c.set(18, 40, "wood_deep");
  c.set(18, 43, "wood_deep");
  // Wurzeln
  c.hline(11, 13, 45, "wood_dark");
  c.hline(11, 12, 46, "wood_deep");
  c.hline(18, 20, 45, "wood_dark");
  c.hline(19, 20, 46, "wood_deep");
  c.set(13, 44, "wood_base");
  c.set(18, 44, "wood_deep");
  // Baumkrone
  const lobes: [number, number, number][] = [
    [16, 16, 12],
    [8, 22, 8.5],
    [24, 21, 8.5],
    [16, 27, 9.5],
    [10, 11, 6.5],
    [22, 10, 6.5],
  ];
  drawLobedBlob(c, 0, 0, lobes, ["leaf_deep", "leaf_dark", "leaf_base", "leaf_mid", "leaf_light", "leaf_hi"], { x0: 1, y0: 2, x1: 31, y1: 38 }, 7);
  // Blattbüschel (kleine dunkle Kerben für Struktur)
  const marks: [number, number][] = [
    [9, 10],
    [15, 8],
    [21, 10],
    [6, 18],
    [12, 16],
    [18, 15],
    [24, 17],
    [9, 25],
    [15, 23],
    [21, 24],
    [26, 25],
    [13, 31],
    [19, 30],
  ];
  for (const [x, y] of marks) {
    const cur = c.getKey(x, y);
    const darker: Record<string, string> = {
      "#63ad52": "leaf_mid",
      "#438c45": "leaf_base",
      "#2d723d": "leaf_dark",
      "#1f5534": "leaf_deep",
      "#8fd06b": "leaf_light",
    };
    // nur abdunkeln, wenn die Fläche nicht schon die dunkelste Stufe ist
    for (const key of Object.keys(darker)) {
      if (cur === key) {
        c.set(x, y, darker[cur]);
        c.set(x + 1, y, darker[cur]);
        c.set(x + 1, y + 1, darker[cur]);
        break;
      }
    }
  }
  // Lichtreflexe
  for (const [x, y] of [
    [11, 6],
    [16, 5],
    [8, 10],
    [20, 6],
  ]) {
    const cur = c.getKey(x, y);
    if (cur === "#8fd06b" || cur === "#63ad52") c.set(x, y, "leaf_hi");
    else c.set(x, y, "leaf_light");
  }
  c.outline("leaf_deep");
  return c;
}

// ---------------- Busch (16x16) ----------------

export function drawBush(): Canvas {
  const c = new Canvas(16, 16);
  c.ellipse(8, 14, 6, 1.6, "shadow");
  const lobes: [number, number, number][] = [
    [8, 9, 5.2],
    [4.5, 10, 3.4],
    [11.5, 10, 3.4],
    [8, 6, 3.4],
  ];
  drawLobedBlob(c, 0, 0, lobes, ["leaf_deep", "leaf_dark", "leaf_base", "leaf_mid", "leaf_light", "leaf_hi"], { x0: 1, y0: 2, x1: 14, y1: 13 }, 13, 0.22);
  // Beeren
  for (const [x, y] of [
    [5, 8],
    [10, 11],
    [11, 7],
  ]) {
    c.set(x, y, "red_base");
    c.set(x, y - 1, "red_light");
  }
  // dunkle Kerbe
  c.set(7, 10, "leaf_dark");
  c.set(8, 11, "leaf_dark");
  c.outline("leaf_deep");
  return c;
}

// ---------------- Zaun (4 Kacheln à 16x16: horizontal, vertikal, Pfosten, Gatter) ----------------

export function drawFenceSheet(): Canvas {
  const c = new Canvas(64, 16);
  const post = (ox: number, x: number, yTop: number, yBot: number) => {
    c.vline(ox + x + 1, yTop + 1, yBot, "wood_mid");
    c.vline(ox + x + 2, yTop + 1, yBot, "wood_base");
    c.vline(ox + x + 3, yTop + 1, yBot, "wood_dark");
    c.hline(ox + x, ox + x + 4, yTop, "wood_deep");
    c.set(ox + x, yTop + 1, "wood_deep");
    c.set(ox + x + 4, yTop + 1, "wood_deep");
    c.set(ox + x + 2, yTop + 1, "wood_light");
  };

  // 0: horizontal
  {
    const ox = 0;
    post(ox, 1, 3, 13);
    post(ox, 10, 3, 13);
    // obere Schiene
    c.hline(ox, ox + 15, 7, "wood_deep");
    c.hline(ox, ox + 15, 8, "wood_light");
    c.hline(ox, ox + 15, 9, "wood_dark");
    // untere Schiene
    c.hline(ox, ox + 15, 11, "wood_deep");
    c.hline(ox, ox + 15, 12, "wood_base");
    c.hline(ox, ox + 15, 13, "wood_dark");
    c.hline(ox + 1, ox + 3, 14, "shadow");
    c.hline(ox + 10, ox + 12, 14, "shadow");
  }

  // 1: vertikal
  {
    const ox = 16;
    // Pfosten oben
    c.hline(ox + 4, ox + 11, 1, "wood_deep");
    c.hline(ox + 5, ox + 10, 2, "wood_light");
    c.hline(ox + 5, ox + 10, 3, "wood_mid");
    c.rect(ox + 5, 4, 6, 3, "wood_base");
    c.vline(ox + 5, 2, 6, "wood_light");
    c.vline(ox + 10, 2, 6, "wood_dark");
    // Zaunfeld nach unten (schmale perspektivische Sicht)
    c.vline(ox + 5, 7, 15, "wood_deep");
    c.vline(ox + 10, 7, 15, "wood_deep");
    c.vline(ox + 6, 7, 15, "wood_mid");
    c.vline(ox + 7, 7, 15, "wood_base");
    c.vline(ox + 8, 7, 15, "wood_base");
    c.vline(ox + 9, 7, 15, "wood_dark");
    c.hline(ox + 6, ox + 9, 10, "wood_deep");
    c.hline(ox + 6, ox + 9, 13, "wood_deep");
  }

  // 2: einzelner Pfosten
  {
    const ox = 32;
    post(ox, 5, 3, 13);
    c.hline(ox + 6, ox + 7, 4, "wood_light");
    // Pfostenkappe
    c.hline(ox + 5, ox + 9, 2, "wood_deep");
    c.hline(ox + 6, ox + 8, 3, "wood_mid");
    c.hline(ox + 5, ox + 9, 14, "shadow");
  }

  // 3: Gatter
  {
    const ox = 48;
    post(ox, 1, 3, 13);
    post(ox, 10, 3, 13);
    // Bretter
    c.hline(ox, ox + 15, 5, "wood_deep");
    c.hline(ox, ox + 15, 6, "wood_light");
    c.hline(ox, ox + 15, 7, "wood_base");
    c.hline(ox, ox + 15, 8, "wood_deep");
    c.hline(ox, ox + 15, 9, "wood_light");
    c.hline(ox, ox + 15, 10, "wood_base");
    c.hline(ox, ox + 15, 11, "wood_deep");
    // Querstrebe
    for (let i = 0; i < 7; i++) c.set(ox + 4 + i, 11 - i, "wood_grey");
    for (let i = 0; i < 7; i++) c.set(ox + 5 + i, 11 - i, "wood_grey_l");
    // Griff
    c.set(ox + 11, 7, "yellow_base");
    c.set(ox + 11, 8, "yellow_deep");
  }
  return c;
}

// ---------------- Bauernhaus (80x80) ----------------

export function drawFarmhouse(): Canvas {
  const house = new Canvas(80, 80);

  // ---- Wand ----
  const wallX0 = 8;
  const wallX1 = 71;
  const wallY0 = 42;
  const wallY1 = 68;
  house.rect(wallX0, wallY0, wallX1 - wallX0 + 1, wallY1 - wallY0 + 1, "plaster_base");
  // Schatten unter der Traufe
  house.rect(wallX0, 42, wallX1 - wallX0 + 1, 3, "plaster_sh");
  house.rect(wallX0, 45, wallX1 - wallX0 + 1, 1, "plaster_mid");
  // helle Stelle an der Wand
  house.hline(16, 31, 48, "plaster_hi");
  house.hline(50, 70, 47, "plaster_hi");
  // Eckbalken
  for (const bx of [wallX0, wallX1 - 2]) {
    house.rect(bx, wallY0, 3, wallY1 - wallY0 + 1, "wood_dark");
    house.vline(bx, wallY0, wallY1, "wood_base");
    house.vline(bx + 2, wallY0, wallY1, "wood_deep");
    house.set(bx, wallY0 + 3, "wood_mid");
    house.set(bx, wallY0 + 8, "wood_mid");
    house.set(bx, wallY0 + 14, "wood_mid");
  }
  // Sockel aus Stein
  house.rect(wallX0 + 3, 61, wallX1 - wallX0 - 5, 8, "stone_base");
  house.hline(wallX0 + 3, wallX1 - 3, 61, "stone_mid");
  for (let row = 0; row < 2; row++) {
    const y0 = 64 + row * 4 - 3;
    house.hline(wallX0 + 3, wallX1 - 3, y0 + 3, "stone_dark");
    for (let x = wallX0 + 3 + row * 4; x < wallX1 - 3; x += 9) {
      house.vline(x, y0, y0 + 2, "stone_dark");
      house.hline(x + 1, Math.min(x + 7, wallX1 - 3), y0, "stone_light");
    }
  }
  house.hline(wallX0 + 3, wallX1 - 3, 68, "stone_dark");

  // ---- Fenster ----
  const drawWindow = (x0: number, y0: number) => {
    // Rahmen
    house.rect(x0, y0, 13, 13, "wood_dark");
    house.rect(x0 + 1, y0 + 1, 11, 11, "wood_base");
    // Glas
    house.rect(x0 + 2, y0 + 2, 9, 9, "blue_light");
    house.rect(x0 + 2, y0 + 2, 9, 3, "water_light");
    // Sprossen
    house.vline(x0 + 6, y0 + 2, y0 + 10, "wood_mid");
    house.hline(x0 + 2, x0 + 10, y0 + 6, "wood_mid");
    // Glanz
    house.set(x0 + 3, y0 + 3, "white_warm");
    house.set(x0 + 4, y0 + 3, "white_warm");
    house.set(x0 + 3, y0 + 4, "white_warm");
    house.set(x0 + 8, y0 + 9, "blue_base");
    // Fensterbank
    house.hline(x0 - 1, x0 + 13, y0 + 13, "wood_mid");
    house.hline(x0 - 1, x0 + 13, y0 + 14, "wood_dark");
    // Läden
    for (const sx of [x0 - 4, x0 + 13]) {
      house.rect(sx, y0 + 1, 4, 12, "red_base");
      house.vline(sx, y0 + 1, y0 + 12, "red_light");
      house.vline(sx + 3, y0 + 1, y0 + 12, "red_deep");
      for (let y = y0 + 3; y < y0 + 12; y += 3) house.hline(sx + 1, sx + 2, y, "red_deep");
    }
  };
  drawWindow(17, 49);
  drawWindow(52, 49);

  // Blumenkasten unter linkem Fenster
  house.rect(15, 64, 17, 4, "wood_base");
  house.hline(15, 31, 64, "wood_light");
  house.hline(15, 31, 67, "wood_dark");
  for (let x = 16; x <= 30; x += 2) {
    house.set(x, 63, x % 4 === 0 ? "leaf_light" : "leaf_base");
    if (x === 18 || x === 24 || x === 28) {
      house.set(x, 62, "red_base");
      house.set(x + 1, 62, "pink_base");
    }
    if (x === 21) house.set(x, 62, "yellow_base");
  }

  // ---- Tür ----
  house.rect(33, 47, 14, 22, "wood_deep");
  house.rect(34, 48, 12, 21, "wood_base");
  // Türbretter
  for (const px of [34, 38, 42]) {
    house.vline(px, 48, 68, "wood_mid");
    house.vline(px + 1, 48, 68, "wood_base");
    house.vline(px + 3, 48, 68, "wood_dark");
  }
  // Türfenster
  house.rect(36, 50, 8, 7, "wood_deep");
  house.rect(37, 51, 6, 5, "blue_light");
  house.rect(37, 51, 6, 2, "water_light");
  house.set(38, 52, "white_warm");
  house.set(39, 52, "white_warm");
  // Klinke
  house.set(43, 59, "yellow_light");
  house.set(43, 60, "yellow_deep");
  house.set(44, 59, "yellow_base");
  // Schwelle
  house.rect(31, 68, 18, 3, "stone_base");
  house.hline(31, 48, 68, "stone_light");
  house.hline(31, 48, 70, "stone_dark");

  // ---- Dach ----
  const ridgeY = 10;
  const eaveY = 46;
  const ridgeL = 21;
  const ridgeR = 58;
  const eaveL = 1;
  const eaveR = 78;
  for (let y = ridgeY; y <= eaveY; y++) {
    const t = (y - ridgeY) / (eaveY - ridgeY);
    const xl = Math.round(ridgeL + (eaveL - ridgeL) * t);
    const xr = Math.round(ridgeR + (eaveR - ridgeR) * t);
    const band = Math.floor((y - ridgeY) / 5);
    const ry = (y - ridgeY) % 5;
    for (let x = xl; x <= xr; x++) {
      const fromLeft = x - xl;
      const fromRight = xr - x;
      let col = "roof_base";
      if (ry === 0) col = "roof_mid";
      else if (ry === 4) col = "roof_dark";
      // Schindelfugen (versetzt)
      const seam = (x + band * 4) % 8;
      if (ry >= 2 && seam === 0) col = "roof_dark";
      if (ry === 0 && seam === 0) col = "roof_base";
      // Licht links, Schatten rechts
      if (fromLeft < 3) col = ry === 4 ? "roof_base" : "roof_light";
      else if (fromLeft < 9) col = ry === 4 ? "roof_base" : ry === 0 ? "roof_light" : "roof_mid";
      else if (fromRight < 2) col = "roof_deep";
      else if (fromRight < 8) col = ry === 0 ? "roof_base" : "roof_dark";
      house.set(x, y, col);
    }
    // Traufe
    if (y === eaveY) {
      house.hline(xl, xr, y, "roof_deep");
      house.hline(xl + 2, xr - 2, y + 1, "roof_deep");
    }
  }
  // Firstbalken
  house.hline(ridgeL - 1, ridgeR + 1, ridgeY - 2, "roof_light");
  house.hline(ridgeL - 1, ridgeR + 1, ridgeY - 1, "roof_mid");
  house.hline(ridgeL - 1, ridgeR + 1, ridgeY, "roof_base");
  house.hline(ridgeL, ridgeR, ridgeY + 1, "roof_dark");
  house.hline(ridgeL, ridgeR, ridgeY + 2, "roof_deep");
  // runde Firstenden
  house.set(ridgeL - 1, ridgeY - 1, "roof_light");
  house.set(ridgeL - 2, ridgeY, "roof_mid");
  house.set(ridgeR + 1, ridgeY - 1, "roof_base");
  house.set(ridgeR + 2, ridgeY, "roof_dark");

  // ---- Schornstein ----
  const cx0 = 55;
  const cx1 = 62;
  house.rect(cx0, 6, cx1 - cx0 + 1, 20, "stone_base");
  for (let y = 6; y < 26; y += 4) {
    house.hline(cx0, cx1, y, "stone_dark");
    const off = ((y - 6) / 4) % 2 === 0 ? 0 : 3;
    for (let x = cx0 + 2 + off; x < cx1; x += 5) house.vline(x, y + 1, y + 3, "stone_dark");
    house.hline(cx0 + 1, cx1 - 1, y + 1, "stone_mid");
  }
  house.vline(cx0, 6, 25, "stone_light");
  house.vline(cx1, 6, 25, "stone_dark");
  // Kappe
  house.rect(cx0 - 2, 3, cx1 - cx0 + 5, 4, "stone_mid");
  house.hline(cx0 - 2, cx1 + 2, 3, "stone_light");
  house.hline(cx0 - 2, cx1 + 2, 6, "stone_dark");
  house.vline(cx1 + 2, 3, 5, "stone_dark");
  house.hline(cx0 - 1, cx1 + 1, 2, "stone_hi");

  // ---- Dachfenster (Gaube) ----
  const dx0 = 33;
  const dy0 = 22;
  // kleines Gaubendach
  for (let i = 0; i < 9; i++) {
    house.hline(dx0 - 1 + i, dx0 + 14 - i + 1, dy0 + i, i < 2 ? "roof_light" : i < 6 ? "roof_mid" : "roof_dark");
  }
  house.hline(dx0 + 2, dx0 + 13, dy0 + 9, "roof_deep");
  house.rect(dx0 + 2, dy0 + 9, 12, 9, "plaster_base");
  house.hline(dx0 + 2, dx0 + 13, dy0 + 9, "plaster_sh");
  house.rect(dx0 + 4, dy0 + 11, 8, 6, "wood_dark");
  house.rect(dx0 + 5, dy0 + 12, 6, 4, "blue_light");
  house.set(dx0 + 6, dy0 + 12, "white_warm");
  house.set(dx0 + 7, dy0 + 12, "water_light");
  house.set(dx0 + 10, dy0 + 15, "blue_base");

  // ---- Kontur ----
  house.outline("ink_soft");

  // ---- Endgültiges Bild mit Bodenschatten ----
  const c = new Canvas(80, 80);
  c.ellipse(40, 71, 38, 5.5, "shadow");
  c.blit(house, 0, 0, 80, 80, 0, 0);
  return c;
}

// ---------------- Fels (16x16) ----------------

export function drawRock(): Canvas {
  const c = new Canvas(16, 16);
  c.ellipse(8, 14, 6, 1.5, "shadow");
  const lobes: [number, number, number][] = [
    [8, 9.5, 5.5],
    [5.5, 11, 3.5],
    [10.5, 11, 3.5],
  ];
  drawLobedBlob(c, 0, 0, lobes, ["stone_deep", "stone_dark", "stone_base", "stone_mid", "stone_light"], { x0: 2, y0: 4, x1: 13, y1: 13 }, 23, 0.14);
  // Riss
  c.set(8, 7, "stone_dark");
  c.set(9, 8, "stone_dark");
  c.set(9, 9, "stone_dark");
  c.set(10, 10, "stone_dark");
  c.set(6, 6, "stone_light");
  c.outline("stone_deep");
  return c;
}

// ---------------- Baumstumpf (16x16) ----------------

export function drawStump(): Canvas {
  const c = new Canvas(16, 16);
  c.ellipse(8, 14, 6, 1.5, "shadow");
  // Stammseite
  c.rect(4, 8, 8, 5, "wood_dark");
  c.vline(5, 8, 12, "wood_base");
  c.vline(6, 8, 12, "wood_base");
  c.vline(11, 8, 12, "wood_deep");
  c.hline(3, 5, 12, "wood_base");
  c.hline(10, 12, 12, "wood_deep");
  // Schnittfläche
  c.ellipse(8, 7, 5, 2.6, "wood_light");
  c.ellipse(8, 7, 3.2, 1.5, "wood_mid");
  c.ellipse(8, 7, 1.3, 0.7, "wood_base");
  c.set(8, 7, "wood_dark");
  c.outline("wood_deep");
  return c;
}

// ---------------- Hinweisschild (16x24) ----------------

export function drawSign(): Canvas {
  const c = new Canvas(16, 24);
  c.ellipse(8, 22, 5, 1.2, "shadow");
  // Pfosten
  c.rect(7, 12, 2, 10, "wood_base");
  c.vline(7, 12, 21, "wood_mid");
  c.vline(8, 12, 21, "wood_dark");
  // Brett
  c.rect(1, 3, 14, 11, "wood_light");
  c.hline(1, 14, 3, "wood_mid");
  c.hline(1, 14, 13, "wood_dark");
  c.vline(14, 3, 13, "wood_base");
  // Textzeilen
  for (const y of [6, 8, 10]) c.hline(4, 11, y, "wood_dark");
  c.set(3, 5, "wood_deep");
  c.set(12, 5, "wood_deep");
  c.outline("wood_deep");
  return c;
}

// ---------------- Huhn (3 Frames à 16x16) ----------------

function drawChickenFrame(c: Canvas, ox: number, oy: number, frame: number): void {
  const hen = new Canvas(16, 16);
  // Körper
  hen.ellipse(8.5, 9.5, 5, 3.4, "white_warm");
  // Schwanz
  hen.ellipse(12.6, 6.5, 1.8, 2.6, "white_warm");
  // Flügelandeutung
  hen.set(7, 9, "plaster_base");
  hen.set(8, 9, "plaster_base");
  hen.set(9, 10, "plaster_base");
  hen.set(10, 10, "plaster_base");
  // Bauchschatten
  for (let x = 5; x <= 12; x++) hen.set(x, 12, "plaster_base");
  hen.set(12, 11, "plaster_mid");
  hen.set(13, 9, "plaster_base");
  // Beine
  const lx = frame === 1 ? 0 : 0;
  hen.set(6 + lx, 13, "orange_base");
  hen.set(6 + lx, 14, "orange_base");
  hen.set(5 + lx, 15, "orange_base");
  hen.set(6 + lx, 15, "orange_base");
  hen.set(9 + lx, 13, "orange_base");
  hen.set(9 + lx, 14, "orange_base");
  hen.set(8 + lx, 15, "orange_base");
  hen.set(9 + lx, 15, "orange_base");
  // Kopf (Frame 1: pickt nach unten)
  const hx = frame === 1 ? 4 : 5;
  const hy = frame === 1 ? 8 : frame === 2 ? 5 : 5;
  hen.ellipse(hx, hy, 2.7, 2.7, "white_warm");
  // Kamm
  hen.set(hx - 1, hy - 3, "red_base");
  hen.set(hx, hy - 3, "red_base");
  hen.set(hx + 1, hy - 3, "red_base");
  hen.set(hx, hy - 4, "red_light");
  // Schnabel
  hen.set(hx - 3, hy, "orange_base");
  hen.set(hx - 4, hy, "orange_light");
  hen.set(hx - 3, hy + 1, "orange_deep");
  // Auge
  hen.set(hx - 1, hy, "ink_soft");
  // Kehllappen
  hen.set(hx - 2, hy + 2, "red_base");
  hen.set(hx - 1, hy + 2, "red_base");
  if (frame !== 1) {
    // Hals verbindet Kopf und Körper
    hen.hline(hx + 1, hx + 3, hy + 2, "white_warm");
  }
  hen.outline("ink_soft");
  c.blit(hen, 0, 0, 16, 16, ox, oy);
}

export function drawChickenSheet(): Canvas {
  const c = new Canvas(48, 16);
  for (let f = 0; f < 3; f++) drawChickenFrame(c, f * 16, 0, f);
  return c;
}

// ---------------- Schatten (16x8) ----------------

export function drawShadowSprite(): Canvas {
  const c = new Canvas(16, 8);
  c.ellipse(8, 4, 6.5, 2.6, "shadow");
  return c;
}

// ---------------- Auswahl-Ecken (32x8: 4 Frames a 8x8: oben-links, oben-rechts, unten-links, unten-rechts) ----------------

export function drawSelectCorners(): Canvas {
  const c = new Canvas(32, 8);
  const tl = new Canvas(8, 8);
  tl.stamp(
    [
      "KKKKKKKK",
      "KWWWWWWW",
      "KWYYYYYY",
      "KWYKKKKK",
      "KWYK....",
      "KWYK....",
      "KYYK....",
      "KKKK....",
    ],
    { K: "ink_soft", W: "white_warm", Y: "yellow_base" },
  );
  const tr = tl.flippedX();
  const bl = new Canvas(8, 8);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bl.set(x, y, tl.getKey(x, 7 - y));
  const br = bl.flippedX();
  c.blit(tl, 0, 0, 8, 8, 0, 0);
  c.blit(tr, 0, 0, 8, 8, 8, 0);
  c.blit(bl, 0, 0, 8, 8, 16, 0);
  c.blit(br, 0, 0, 8, 8, 24, 0);
  return c;
}

// ---------------- UI ----------------

export function drawJoystickBase(): Canvas {
  const c = new Canvas(48, 48);
  c.ellipse(24, 24, 23, 23, "ink_soft");
  c.ellipse(24, 24, 21, 21, "wood_grey_d");
  c.ellipse(24, 24, 19, 19, "stone_dark");
  // Richtungsmarken
  for (const [x, y] of [
    [23, 8],
    [23, 37],
    [8, 23],
    [37, 23],
  ]) {
    c.rect(x, y, 2, 2, "stone_mid");
  }
  c.ellipse(24, 24, 5, 5, "stone_deep");
  return c;
}

export function drawJoystickKnob(): Canvas {
  const c = new Canvas(24, 24);
  c.ellipse(12, 12, 11.5, 11.5, "ink_soft");
  c.ellipse(12, 12, 10, 10, "wood_base");
  c.ellipse(11, 11, 6, 6, "wood_mid");
  c.ellipse(10, 10, 3, 3, "wood_light");
  return c;
}

export function drawInteractButton(): Canvas {
  const c = new Canvas(40, 40);
  c.ellipse(20, 20, 19.5, 19.5, "ink_soft");
  c.ellipse(20, 20, 17.5, 17.5, "yellow_deep");
  c.ellipse(20, 19.5, 16.5, 16.5, "yellow_base");
  c.ellipse(18, 16, 8, 5.5, "yellow_light");
  // Hand-Symbol (weiße Handfläche)
  c.rect(17, 14, 6, 9, "white_warm");
  c.rect(15, 17, 2, 5, "white_warm");
  c.rect(23, 16, 2, 5, "white_warm");
  c.set(16, 14, "white_warm");
  c.set(18, 13, "white_warm");
  c.set(21, 13, "white_warm");
  c.hline(17, 22, 23, "plaster_mid");
  c.set(22, 23, "plaster_mid");
  return c;
}
