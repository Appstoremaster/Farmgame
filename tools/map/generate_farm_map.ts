// Erzeugt data/maps/farm.json: 80x60 Kacheln grosse Farm mit Haus, Feldern, Teich, Weiden, Wegen und Waldrand.
// Aufruf: bun run tools/map/generate_farm_map.ts
import { writeFileSync, mkdirSync } from "node:fs";
import { hash2d } from "../art/lib.ts";

const W = 80;
const H = 60;

type Cell = "g" | "d" | "p" | "t" | "w";
const grid: Cell[][] = Array.from({ length: H }, () => Array<Cell>(W).fill("g"));
const setG = (x: number, y: number, c: Cell) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  grid[y][x] = c;
};
const getG = (x: number, y: number): Cell | "#" => {
  if (x < 0 || y < 0 || x >= W || y >= H) return "#";
  return grid[y][x];
};
const rect = (x0: number, y0: number, x1: number, y1: number, c: Cell) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setG(x, y, c);
};

// 1) Teich (rechts oben)
const POND = { cx: 64, cy: 21, rx: 8, ry: 5 };
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const dx = (x - POND.cx) / POND.rx;
    const dy = (y - POND.cy) / POND.ry;
    if (dx * dx + dy * dy <= 1) setG(x, y, "w");
  }
}

// 2+3) Bodenformen (Etappe 1c): organische, abgerundete Flaechen statt harter Rechtecke.
// Nur die Form der Bodenflaechen aendert sich; das Autotile-System (Masken, Innen-/Aussenecken) bleibt unveraendert.
// Weiche, gleichmaessige Wellenlinie (Kachel-Einheiten): macht Kanten organisch, ohne einzelne Kacheln herauszubrechen.
const wobble = (x: number, y: number, seed: number, amp: number): number =>
  (Math.sin(x * 0.9 + seed * 0.73) + Math.cos(y * 1.1 + seed * 1.37) + 0.6 * Math.sin((x + y) * 0.55 + seed)) * (amp / 2.2);

/** Abgerundetes Rechteck mit weich welliger Kante; bleibt immer innerhalb von x0..x1 / y0..y1. */
const roundRect = (x0: number, y0: number, x1: number, y1: number, r: number, seed: number, amp: number) => {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hx = (x1 - x0 + 1) / 2;
  const hy = (y1 - y0 + 1) / 2;
  const rr = Math.min(r, hx, hy);
  return (x: number, y: number): boolean => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const dx = Math.max(Math.abs(x - cx) - (hx - rr), 0);
    const dy = Math.max(Math.abs(y - cy) - (hy - rr), 0);
    // Gerade Kanten bleiben zusammenhaengend; Ecken werden rund und die Welle knabbert nur einzelne Kantenkacheln ab.
    return Math.hypot(dx, dy) - rr <= -0.35 + wobble(x, y, seed, amp) * 0.5;
  };
};

/** Weg als Korridor entlang einer Punktkette; r = halbe Breite in Kacheln, wechselt weich zwischen den Punkten. */
type PathPoint = { x: number; y: number; r: number };
const pathCorridor = (pts: PathPoint[], seed: number, amp: number) => {
  return (x: number, y: number): boolean => {
    let best = Infinity;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const len2 = vx * vx + vy * vy;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / len2)) : 0;
      const dist = Math.hypot(x - (a.x + vx * t), y - (a.y + vy * t));
      best = Math.min(best, dist - (a.r + (b.r - a.r) * t));
    }
    return best + wobble(x, y, seed, amp) <= 0;
  };
};

// Hof um das Haus: warme, abgerundete Hofflaeche (Weg-Boden) statt braunem Quadrat.
const yard = roundRect(9, 9, 21, 19, 3.2, 211, 0.1);
for (let y = 6; y <= 22; y++) for (let x = 6; x <= 24; x++) if (yard(x, y)) setG(x, y, "p");

// Freistehende Gartenflaeche (Erde) auf der Wiese suedoestlich vom Hof, spaeter als Beet nutzbar.
// Eigenstaendig mit Grasrand rundum (kein harter Materialwechsel mitten im Hof).
const garden = roundRect(10, 23, 17, 28, 2.0, 212, 0.14);
for (let y = 20; y <= 31; y++) for (let x = 7; x <= 20; x++) if (getG(x, y) === "g" && garden(x, y)) setG(x, y, "d");

// Hauptweg: vom Hof geschwungen nach Osten bis zum Aussichtsplatz am Teich (Breite wechselt leicht).
const mainPath = pathCorridor(
  [
    { x: 16, y: 19, r: 1.7 },
    { x: 19.5, y: 20, r: 1.35 },
    { x: 25, y: 20, r: 1.3 },
    { x: 31, y: 20, r: 1.3 },
    { x: 37, y: 20, r: 1.3 },
    { x: 43, y: 19.6, r: 1.3 },
    { x: 48, y: 20.2, r: 1.2 },
    { x: 51.5, y: 21.5, r: 1.2 },
    { x: 54.5, y: 24, r: 1.25 },
    { x: 56.5, y: 26.5, r: 1.4 },
    { x: 59, y: 28, r: 2.1 },
    { x: 62.5, y: 28.4, r: 2.0 },
  ],
  221,
  0.3,
);
for (let y = 16; y <= 32; y++) {
  for (let x = 12; x <= 67; x++) {
    const g = getG(x, y);
    if (g !== "w" && g !== "t" && g !== "d" && mainPath(x, y)) setG(x, y, "p");
  }
}

// Ackerflaechen: zwei organische Beete mit abgerundeten Ecken (weiterhin zwei getrennte Flaechen).
const fieldA = roundRect(24, 8, 39, 12, 2.4, 201, 0.14);
const fieldB = roundRect(24, 14, 39, 18, 2.4, 202, 0.14);
for (let y = 5; y <= 21; y++) {
  for (let x = 21; x <= 42; x++) {
    if (fieldA(x, y) || fieldB(x, y)) setG(x, y, "t");
  }
}

// Zufahrt nach Sueden: leichte Kantenwellen, im Walddurchbruch (ab Reihe 54) exakt 4 Kacheln breit (x 38..41),
// damit die Schneise im Wald sauber frei bleibt.
for (let y = 20; y <= 59; y++) {
  let cx = 39.5;
  let bwLeft = 2.0;
  let bwRight = 2.0;
  if (y < 54) {
    cx = 39.5 + Math.sin(y * 0.37) * 0.45;
    if (hash2d(0, y, 232) > 0.74) bwLeft += 0.5;
    if (hash2d(1, y, 233) > 0.74) bwRight += 0.5;
  }
  for (let x = 36; x <= 44; x++) {
    const g = getG(x, y);
    if (g === "w" || g === "t" || g === "d") continue;
    const d = x - cx;
    if (d >= -bwLeft && d <= bwRight) setG(x, y, "p");
  }
}

// 4) Objekte
type Obj = { type: string; x: number; y: number; flip?: boolean };
const objects: Obj[] = [];
const occupied = new Set<string>();
const key = (x: number, y: number) => `${x},${y}`;

const canPlace = (x: number, y: number, allow: Cell[] = ["g"]): boolean => {
  const c = getG(x, y);
  return c !== "#" && allow.includes(c) && !occupied.has(key(x, y));
};
const place = (type: string, x: number, y: number, allow: Cell[] = ["g"], flip?: boolean) => {
  if (!canPlace(x, y, allow)) {
    throw new Error(`Objekt ${type} kann nicht auf (${x},${y}) stehen (Feld=${getG(x, y)})`);
  }
  occupied.add(key(x, y));
  objects.push(flip === undefined ? { type, x, y } : { type, x, y, flip });
};

// Bauernhaus: 5x5 Kacheln, Ursprung (Fussmitte) auf Kachel (14,13)
place("farmhouse", 14, 13, ["d", "p"]);
for (let y = 9; y <= 13; y++) for (let x = 12; x <= 16; x++) occupied.add(key(x, y));

// Schild am Dorfweg
place("sign", 37, 29);

// Weide 1 (Huehner) und Weide 2 (leer, fuer spaeter)
const paddock = (x0: number, y0: number, x1: number, y1: number, gateX: number) => {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const onEdge = x === x0 || x === x1 || y === y0 || y === y1;
      if (!onEdge) continue;
      if (x === gateX && y === y1) {
        place("fence_gate", x, y, ["g", "p", "d"]);
      } else {
        const horizontal = y === y0 || y === y1;
        if (horizontal) place("fence_h", x, y, ["g", "p", "d"]);
        else place("fence_v", x, y, ["g", "p", "d"]);
      }
    }
  }
};
// Ecken als Pfosten
const cornerPost = (x: number, y: number) => {
  for (let i = objects.length - 1; i >= 0; i--) {
    if (objects[i].x === x && objects[i].y === y) objects.splice(i, 1);
  }
  objects.push({ type: "fence_post", x, y });
  occupied.add(key(x, y));
};
const buildPaddock = (x0: number, y0: number, x1: number, y1: number, gateX: number) => {
  paddock(x0, y0, x1, y1, gateX);
  cornerPost(x0, y0);
  cornerPost(x1, y0);
  cornerPost(x0, y1);
  cornerPost(x1, y1);
};
buildPaddock(50, 36, 67, 46, 58);
buildPaddock(18, 38, 33, 46, 25);

// Waldrand (3 Kacheln dick); die Zufahrt bleibt bis Reihe 58 sichtbar
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const border = x < 3 || x >= W - 3 || y < 3 || y >= H - 3;
    if (!border) continue;
    const onRoadOpening = x >= 38 && x <= 41 && y >= 57 && y <= 58;
    if (onRoadOpening) continue;
    // Innenkante an den geraden Seiten leicht auflockern; Ecken bleiben voll.
    const innerRing = x === 2 || x === W - 3 || y === 2 || y === H - 3;
    const atCorner = (x < 3 || x >= W - 3) && (y < 3 || y >= H - 3);
    if (innerRing && !atCorner && hash2d(x, y, 77) < 0.22) continue;
    place("tree", x, y, ["g", "d", "p", "t", "w"], hash2d(x, y, 91) > 0.5);
  }
}
// Baumreihe schliesst die Zufahrt am unteren Kartenrand (Reihe 59 wird oben bereits gesetzt)

// Einzelne Baeume auf der Farm
const trees: [number, number][] = [
  [6, 9],
  [5, 22],
  [8, 29],
  [6, 38],
  [10, 52],
  [22, 26],
  [20, 31],
  [44, 24],
  [46, 31],
  [43, 36],
  [73, 10],
  [72, 35],
  [74, 44],
  [45, 50],
  [60, 53],
  [70, 54],
  [24, 53],
  [31, 55],
  [4, 48],
  [76, 22],
  [68, 6],
  [50, 6],
];
for (const [x, y] of trees) place("tree", x, y, ["g"], hash2d(x, y, 3) > 0.5);

// Buesche
const bushes: [number, number][] = [
  [22, 11],
  [22, 15],
  [8, 19],
  [19, 22],
  [47, 17],
  [49, 25],
  [72, 30],
  [74, 48],
  [16, 36],
  [35, 36],
  [44, 45],
  [66, 50],
  [12, 33],
  [55, 33],
  [23, 8],
  [48, 41],
  [20, 50],
];
for (const [x, y] of bushes) place("bush", x, y);

// Felsen
const rocks: [number, number][] = [
  [7, 17],
  [45, 29],
  [75, 14],
  [36, 52],
  [24, 34],
  [53, 10],
  [10, 44],
  [68, 49],
  [34, 24],
  [26, 30],
];
for (const [x, y] of rocks) place("rock", x, y);

// Baumstuempfe
const stumps: [number, number][] = [
  [40, 10],
  [70, 14],
  [20, 48],
  [52, 52],
  [30, 29],
  [74, 40],
];
for (const [x, y] of stumps) place("stump", x, y);

// Huehner in Weide 1
for (const [x, y] of [
  [54, 40],
  [57, 42],
  [61, 41],
  [63, 43],
] as [number, number][]) {
  occupied.add(key(x, y));
  objects.push({ type: "chicken", x, y });
}

// 5) Deko-Kacheln (nur auf freiem Gras)
type Deco = { x: number; y: number; tile: number };
const deco: Deco[] = [];
const decoSet = new Set<string>();
const addDeco = (x: number, y: number, tile: number) => {
  if (getG(x, y) !== "g" || occupied.has(key(x, y)) || decoSet.has(key(x, y))) return;
  decoSet.add(key(x, y));
  deco.push({ x, y, tile });
};
// Bluetenbeete vor dem Haus (bewusst gesetzt)
for (const [x, y, t] of [
  [9, 19, 0],
  [11, 19, 2],
  [12, 19, 4],
  [13, 19, 1],
  [11, 21, 2],
  [13, 21, 0],
  [17, 21, 3],
  [19, 21, 4],
  [23, 19, 14],
  [22, 21, 1],
] as [number, number, number][]) {
  addDeco(x, y, t);
}
// Teichufer: Schilf und Blumen
for (let y = 14; y <= 30; y++) {
  for (let x = 52; x <= 75; x++) {
    if (getG(x, y) !== "g") continue;
    const nearWater = getG(x - 1, y) === "w" || getG(x + 1, y) === "w" || getG(x, y - 1) === "w" || getG(x, y + 1) === "w";
    if (nearWater && hash2d(x, y, 123) < 0.5) addDeco(x, y, hash2d(x, y, 124) > 0.5 ? 5 : 6);
  }
}
// Weide 2: spaeteres Gras
for (let y = 39; y <= 45; y++) for (let x = 19; x <= 32; x++) if (hash2d(x, y, 55) < 0.18) addDeco(x, y, hash2d(x, y, 56) > 0.5 ? 10 : 5);
// Weide 1: ein paar Halmbueschel
for (let y = 37; y <= 45; y++) for (let x = 51; x <= 66; x++) if (hash2d(x, y, 57) < 0.12) addDeco(x, y, 6);
// Allgemeine Wiese: kontrollierte, seltene Deko
for (let y = 3; y < H - 3; y++) {
  for (let x = 3; x < W - 3; x++) {
    if (getG(x, y) !== "g") continue;
    const h = hash2d(x, y, 501);
    if (h < 0.010) addDeco(x, y, 0);
    else if (h < 0.018) addDeco(x, y, 2);
    else if (h < 0.026) addDeco(x, y, 4);
    else if (h < 0.036) addDeco(x, y, hash2d(x, y, 502) > 0.5 ? 5 : 6);
    else if (h < 0.043) addDeco(x, y, hash2d(x, y, 503) > 0.5 ? 7 : 8);
    else if (h < 0.049) addDeco(x, y, 9);
    else if (h < 0.053) addDeco(x, y, hash2d(x, y, 504) > 0.5 ? 10 : 11);
    else if (h < 0.057) addDeco(x, y, hash2d(x, y, 505) > 0.5 ? 12 : 13);
    else if (h < 0.063) addDeco(x, y, hash2d(x, y, 506) > 0.5 ? 14 : 15);
  }
}

// 6) Validierung
for (const o of objects) {
  const allowed = ["g", "d", "p", "t", "w"];
  if (!allowed.includes(getG(o.x, o.y) as string)) throw new Error(`Objekt ausserhalb: ${o.type} @ ${o.x},${o.y}`);
}
const out = {
  id: "farm",
  name: "Deine Farm",
  width: W,
  height: H,
  tile_size: 16,
  spawn: { x: 16 * 16 + 8, y: 17 * 16 + 14 },
  ground: grid.map((row) => row.join("")),
  objects,
  deco,
};
mkdirSync("data/maps", { recursive: true });
writeFileSync("data/maps/farm.json", JSON.stringify(out) + "\n");
const counts = objects.reduce<Record<string, number>>((a, o) => {
  a[o.type] = (a[o.type] ?? 0) + 1;
  return a;
}, {});
console.log(`Farmkarte: ${W}x${H} Kacheln, ${objects.length} Objekte, ${deco.length} Deko-Kacheln`);
console.log(counts);
