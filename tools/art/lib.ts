// Pixel-Art Werkzeuge: PNG-Encoder, Canvas, Palette, deterministischer Zufall.
import { deflateSync } from "node:zlib";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

export const PALETTE_JSON = JSON.parse(readFileSync("data/palette.json", "utf8")) as {
  colors: Record<string, string>;
  ramps: Record<string, string[]>;
};
export const COLORS: Record<string, string> = PALETTE_JSON.colors;
export const RAMPS: Record<string, string[]> = PALETTE_JSON.ramps;

export type ColorKey = string | null;

function hexToRgba(hex: string): [number, number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

export function encodePNG(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const sig = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export class Canvas {
  w: number;
  h: number;
  data: Uint8Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
  }

  clone(): Canvas {
    const c = new Canvas(this.w, this.h);
    c.data.set(this.data);
    return c;
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** Setzt ein Pixel. key = Palettenname, '#rrggbb' oder null (transparent). */
  set(x: number, y: number, key: ColorKey): void {
    if (!this.inBounds(x, y)) return;
    const i = (y * this.w + x) * 4;
    if (key === null) {
      this.data[i] = this.data[i + 1] = this.data[i + 2] = this.data[i + 3] = 0;
      return;
    }
    const hex = COLORS[key] ?? key;
    if (!hex.startsWith("#")) throw new Error(`Unbekannte Farbe: ${key}`);
    const [r, g, b, a] = hexToRgba(hex);
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = a;
  }

  getKey(x: number, y: number): string | null {
    if (!this.inBounds(x, y)) return null;
    const i = (y * this.w + x) * 4;
    if (this.data[i + 3] === 0) return null;
    return `#${[this.data[i], this.data[i + 1], this.data[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  }

  isOpaque(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    return this.data[(y * this.w + x) * 4 + 3] > 0;
  }

  rect(x: number, y: number, w: number, h: number, key: ColorKey): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, key);
  }

  hline(x0: number, x1: number, y: number, key: ColorKey): void {
    for (let x = x0; x <= x1; x++) this.set(x, y, key);
  }

  vline(x: number, y0: number, y1: number, key: ColorKey): void {
    for (let y = y0; y <= y1; y++) this.set(x, y, key);
  }

  /** Zeichnet ein Kreis-/Ellipsen-gefülltes Gebiet, optional nur innerhalb einer Bedingung. */
  ellipse(cx: number, cy: number, rx: number, ry: number, key: ColorKey): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) this.set(x, y, key);
      }
    }
  }

  /** Kopiert ein Rechteck aus einem anderen Canvas (mit optionalem X-Spiegeln). */
  blit(src: Canvas, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, flipX = false): void {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const sxp = flipX ? sx + sw - 1 - x : sx + x;
        const si = ((sy + y) * src.w + sxp) * 4;
        if (src.data[si + 3] === 0) continue;
        const di = ((dy + y) * this.w + (dx + x)) * 4;
        if (!this.inBounds(dx + x, dy + y)) continue;
        this.data[di] = src.data[si];
        this.data[di + 1] = src.data[si + 1];
        this.data[di + 2] = src.data[si + 2];
        this.data[di + 3] = src.data[si + 3];
      }
    }
  }

  /** Stempelt ASCII-Pixelart. '.' ist transparent, andere Zeichen werden über map aufgelöst. */
  stamp(rows: string[], map: Record<string, ColorKey>, ox = 0, oy = 0): void {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === ".") return;
        if (!(ch in map)) throw new Error(`Zeichen '${ch}' fehlt in der Farbtabelle`);
        this.set(ox + x, oy + y, map[ch]);
      });
    });
  }

  /** Spiegelt das ganze Canvas horizontal und liefert eine Kopie. */
  flippedX(): Canvas {
    const c = new Canvas(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const si = (y * this.w + (this.w - 1 - x)) * 4;
        const di = (y * this.w + x) * 4;
        c.data.set(this.data.subarray(si, si + 4), di);
      }
    }
    return c;
  }

  /** Harte 1px-Kontur um alle undurchsichtigen Bereiche (innerhalb des Canvas). */
  outline(key: ColorKey, diagonal = false): void {
    const src = this.clone();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src.isOpaque(x, y)) continue;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ];
        if (diagonal) neighbors.push([x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]);
        if (neighbors.some(([nx, ny]) => src.isOpaque(nx, ny))) this.set(x, y, key);
      }
    }
  }

  toPNG(): Uint8Array {
    return encodePNG(this.w, this.h, this.data);
  }
}

export function savePNG(path: string, canvas: Canvas): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, canvas.toPNG());
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2d(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Gibt die Rampe einer Palette als HEX-Liste zurück. */
export function ramp(name: string): string[] {
  const r = RAMPS[name];
  if (!r) throw new Error(`Unbekannte Rampe: ${name}`);
  return r;
}

export function colorHex(key: string): string {
  const c = COLORS[key];
  if (!c) throw new Error(`Unbekannte Farbe: ${key}`);
  return c;
}
