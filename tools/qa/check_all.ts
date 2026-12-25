// Automatisierte Qualitätskontrolle für das Farmgame-Fundament.
// Aufruf: bun run tools/qa/check_all.ts   (Exit-Code 0 = alles grün)
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";

const PALETTE: { colors: Record<string, string>; ramps: Record<string, string[]> } = JSON.parse(readFileSync("data/palette.json", "utf8"));
const MANIFEST: { assets: { path: string; width: number; height: number; kind: string; tile_size?: number; columns?: number; rows?: number }[] } = JSON.parse(
  readFileSync("data/asset_manifest.json", "utf8"),
);
const OBJECTS: { objects: Record<string, { texture: string; size: number[]; solid: boolean; interact: string; interact_radius: number }> } = JSON.parse(
  readFileSync("data/objects.json", "utf8"),
);
const MAP = JSON.parse(readFileSync("data/maps/farm.json", "utf8"));

let failures = 0;
let checks = 0;
const results: string[] = [];
function check(cond: boolean, label: string): void {
  checks++;
  if (!cond) {
    failures++;
    results.push(`  FAIL  ${label}`);
  }
}

const PALETTE_HEX = new Map<string, string>();
for (const [name, hex] of Object.entries(PALETTE.colors)) PALETTE_HEX.set(hex.toLowerCase(), name);
const RAMP_NAMES: Record<string, Set<string>> = {};
for (const [ramp, keys] of Object.entries(PALETTE.ramps)) RAMP_NAMES[ramp] = new Set(keys);

// ---------- PNG-Dekoder (8 Bit RGBA, Filter 0-4) ----------
type Image = { width: number; height: number; pixels: Uint8Array }; // RGBA
function decodePNG(path: string): Image {
  const buf = readFileSync(path);
  // Signatur
  if (buf.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error(`Kein PNG: ${path}`);
  let off = 8;
  let width = 0;
  let height = 0;
  let colorType = -1;
  let bitDepth = 0;
  const idat: Buffer[] = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString("ascii");
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    off += 12 + len;
  }
  if (bitDepth !== 8 || colorType !== 6) throw new Error(`PNG muss 8-Bit RGBA sein: ${path} (depth=${bitDepth}, type=${colorType})`);
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = 4;
  const stride = width * bpp;
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
    const cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 0xff;
    }
    out.set(cur, y * stride);
    prev = cur;
  }
  return { width, height, pixels: out };
}

function px(img: Image, x: number, y: number): [number, number, number, number] {
  const i = (y * img.width + x) * 4;
  return [img.pixels[i], img.pixels[i + 1], img.pixels[i + 2], img.pixels[i + 3]];
}
function hexOf(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function colorNameAt(img: Image, x: number, y: number): string | null {
  const [r, g, b, a] = px(img, x, y);
  if (a === 0) return null;
  const hex = hexOf(r, g, b);
  return PALETTE_HEX.get(hex) ?? `#${hex}(unbekannt)`;
}

// ---------- 1. Manifest, Dateien, Benennung ----------
const manifestPaths = new Set(MANIFEST.assets.map((a) => a.path));
for (const a of MANIFEST.assets) check(existsSync(a.path), `Asset aus Manifest fehlt: ${a.path}`);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p.replace(/\\/g, "/"));
  }
  return out;
}
for (const file of walk("assets").filter((f) => !f.endsWith(".import"))) {
  check(file.endsWith(".png"), `Nur PNG in assets/: ${file}`);
  check(/^assets\/[a-z_]+\/[a-z0-9_]+\.png$/.test(file), `Namenskonvention (snake_case, Ordner): ${file}`);
  check(manifestPaths.has(file), `Asset nicht im Manifest: ${file}`);
}
for (const file of manifestPaths) check(/^assets\/[a-z_]+\/[a-z0-9_]+\.png$/.test(file), `Namenskonvention im Manifest: ${file}`);

// ---------- 2. Größen, Alpha, Pixelraster, Palette ----------
const images = new Map<string, Image>();
for (const a of MANIFEST.assets) {
  if (!existsSync(a.path)) continue;
  let img: Image;
  try {
    img = decodePNG(a.path);
  } catch (e) {
    check(false, `PNG lesbar: ${a.path} (${(e as Error).message})`);
    continue;
  }
  images.set(a.path, img);
  check(img.width === a.width && img.height === a.height, `Größe laut Manifest: ${a.path} (${img.width}x${img.height} != ${a.width}x${a.height})`);
  if (a.kind === "tileset") {
    check(a.tile_size === 16, `Tile-Größe 16: ${a.path}`);
    check(img.width % 16 === 0 && img.height % 16 === 0, `Tileset teilbar durch 16: ${a.path}`);
  }
  if (a.kind === "spritesheet" && a.columns && a.rows) {
    check(img.width % a.columns === 0 && img.height % a.rows === 0, `Spritesheet-Raster (${a.columns}x${a.rows}): ${a.path}`);
  }
  check(img.width % 8 === 0 && img.height % 8 === 0, `Pixelraster (8er-Raster): ${a.path}`);
  if (a.path.includes("/ui/")) check(a.width >= 16 && a.height >= 16, `UI-Mindestgröße: ${a.path}`);

  // Alpha: nur 0 oder 255; undurchsichtige Assets müssen voll deckend sein
  let semi = 0;
  let transparent = 0;
  let badColor = 0;
  const badExamples: string[] = [];
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const [r, g, b, al] = px(img, x, y);
      if (al === 0) {
        transparent++;
        continue;
      }
      if (al !== 255) semi++;
      const hex = hexOf(r, g, b);
      if (!PALETTE_HEX.has(hex)) {
        badColor++;
        if (badExamples.length < 3) badExamples.push(`${hex}@${x},${y}`);
      }
    }
  }
  check(semi === 0, `Alpha nur 0/255 (keine Halbtransparenz): ${a.path} (${semi} weiche Pixel)`);
  check(badColor === 0, `Nur Master-Palette: ${a.path} (${badColor} Fremdfarben: ${badExamples.join(", ")})`);
  if (a.kind === "tileset") {
    // Nur Reihe 5 (Innenecken-Overlays) und Reihe 7 (Reserve) dürfen transparent sein.
    let outsideOverlay = 0;
    for (let y = 0; y < img.height; y++) {
      for (let x = 0; x < img.width; x++) {
        const row = Math.floor(y / 16);
        if (row === 5 || row === 7) continue;
        if (row === 0 && x >= 8 * 16) continue; // Reihe 0, Spalten 8-15: Reserve für weitere Grasvarianten
        if (px(img, x, y)[3] === 0) outsideOverlay++;
      }
    }
    check(outsideOverlay === 0, `Tileset voll deckend außer Overlay-Reihen: ${a.path} (${outsideOverlay} transparente Pixel)`);
  } else {
    check(transparent > 0, `Transparenter Hintergrund vorhanden: ${a.path}`);
  }
}

// ---------- 3. Kachelanschlüsse (Autotile-Blöcke im Atlas) ----------
const atlas = images.get("assets/terrain/terrain_atlas.png");
if (atlas) {
  const GRASS = RAMP_NAMES["grass"];
  const WATER = RAMP_NAMES["water"];
  const blocks: { terrain: string; col: number; row: number; rim: Set<string>; terrainRamp: Set<string> }[] = [
    { terrain: "dirt", col: 0, row: 1, rim: GRASS, terrainRamp: RAMP_NAMES["earth"] },
    { terrain: "path", col: 4, row: 1, rim: GRASS, terrainRamp: new Set(["earth_pale", "earth_light", "earth_mid"]) },
    { terrain: "tilled", col: 8, row: 1, rim: GRASS, terrainRamp: RAMP_NAMES["soil"] },
    { terrain: "water", col: 12, row: 1, rim: RAMP_NAMES["earth"], terrainRamp: WATER },
  ];
  const sides = [
    { bit: 1, probe: [8, 1], name: "N" },
    { bit: 2, probe: [14, 8], name: "O" },
    { bit: 4, probe: [8, 14], name: "S" },
    { bit: 8, probe: [1, 8], name: "W" },
  ];
  for (const b of blocks) {
    for (const mask of [0, 1, 2, 4, 8, 5, 10, 15]) {
      const tx = b.col + (mask % 4);
      const ty = b.row + Math.floor(mask / 4);
      for (const s of sides) {
        const [lx, ly] = s.probe;
        const name = colorNameAt(atlas, tx * 16 + lx, ty * 16 + ly);
        const open = (mask & s.bit) === 0;
        const isRim = name !== null && b.rim.has(name);
        if (open) check(isRim, `Autotile ${b.terrain} Maske ${mask}: offene Seite ${s.name} hat Rand (gefunden: ${name})`);
        else check(!isRim, `Autotile ${b.terrain} Maske ${mask}: geschlossene Seite ${s.name} hat keinen Grasrand (gefunden: ${name})`);
      }
    }
    // Mitte des vollen Blocks (Maske 15) ist reine Terrain-Textur
    for (const [lx, ly] of [[3, 3], [8, 8], [12, 12], [5, 11]]) {
      const name = colorNameAt(atlas, (b.col + 3) * 16 + lx, (b.row + 3) * 16 + ly);
      check(name !== null && b.terrainRamp.has(name), `Autotile ${b.terrain} Maske 15: Mitte ist Terrain (gefunden: ${name})`);
    }
  }
  // Innen-Ecken sind Overlays (nicht komplett deckend) und liegen in Reihe 5
  for (const col of [0, 4, 8, 12]) {
    for (let c = 0; c < 4; c++) {
      let opaque = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (px(atlas, (col + c) * 16 + x, 5 * 16 + y)[3] > 0) opaque++;
      check(opaque > 10 && opaque < 120, `Innenecke bei Spalte ${col + c} ist Overlay (${opaque} Pixel)`);
    }
  }
  // Ecken rund: Maske 0 (nur eine Kachel) hat an der Aussenecke Gras
  const cornerProbe = colorNameAt(atlas, 0 * 16 + 0, 1 * 16 + 0);
  check(cornerProbe !== null && RAMP_NAMES["grass"].has(cornerProbe), `Aussenecke (Maske 0, oben links) ist Gras (gefunden: ${cornerProbe})`);
}

// ---------- 4. Karte ----------
{
  check(MAP.width === 80 && MAP.height === 60, `Kartengröße 80x60 (ist ${MAP.width}x${MAP.height})`);
  check(MAP.ground.length === MAP.height, `Kartenzeilen = height`);
  const allowed = new Set(["g", "d", "p", "t", "w"]);
  let badChars = 0;
  for (const row of MAP.ground as string[]) {
    check(row.length === MAP.width, "Kartenzeile hat width Zeichen");
    for (const ch of row) if (!allowed.has(ch)) badChars++;
  }
  check(badChars === 0, `Karte enthält nur bekannte Bodenzaeichen (${badChars} falsch)`);
  const counts: Record<string, number> = {};
  for (const row of MAP.ground as string[]) for (const ch of row) counts[ch] = (counts[ch] ?? 0) + 1;
  for (const ch of ["g", "d", "p", "t", "w"]) check((counts[ch] ?? 0) > 30, `Mindestfläche für '${ch}' vorhanden (${counts[ch] ?? 0})`);
  check((counts["t"] ?? 0) >= 100, `Ackerfläche groß genug (${counts["t"]} Kacheln)`);
  check((counts["w"] ?? 0) >= 60, `Wasserfläche vorhanden (${counts["w"]} Kacheln)`);
  check((MAP.objects as any[]).length > 500, `Farm hat genug Objekte (${(MAP.objects as any[]).length})`);

  // Objekttypen bekannt, Texturen vorhanden, Positionen gültig
  const solids = new Set<string>();
  for (const o of MAP.objects as { type: string; x: number; y: number }[]) {
    check(OBJECTS.objects[o.type] !== undefined, `Objekttyp bekannt: ${o.type}`);
    check(o.x >= 0 && o.y >= 0 && o.x < MAP.width && o.y < MAP.height, `Objekt in Karte: ${o.type}@${o.x},${o.y}`);
    if (OBJECTS.objects[o.type]?.solid) solids.add(`${o.x},${o.y}`);
  }
  for (const [type, def] of Object.entries(OBJECTS.objects)) {
    check(existsSync(def.texture.replace("res://", "")), `Objekt-Textur existiert: ${type} -> ${def.texture}`);
    const img = images.get(def.texture.replace("res://", ""));
    if (img) {
      const frameCount = (def as { frames?: number }).frames ?? 0;
      const singleFrameOk = img.height === def.size[1] && img.width % def.size[0] === 0;
      const sheetOk = frameCount > 0 ? img.width === def.size[0] * frameCount && img.height === def.size[1] : singleFrameOk;
      check(sheetOk, `Objektgröße passt zu Textur: ${type} (${img.width}x${img.height} vs. ${def.size[0]}x${def.size[1]})`);
    }
    check(typeof (def as any).label === "string" && (def as any).label.length > 0, `Anzeigename gesetzt: ${type}`);
    check(typeof (def as any).selectable === "boolean", `Auswaehlbarkeit gesetzt: ${type}`);
  }
  // Startpunkt begehbar
  const sx = Math.floor(MAP.spawn.x / 16);
  const sy = Math.floor(MAP.spawn.y / 16);
  check(MAP.ground[sy][sx] !== "w", `Startpunkt nicht im Wasser (${sx},${sy})`);
  check(!solids.has(`${sx},${sy}`), `Startpunkt nicht von festem Objekt belegt (${sx},${sy})`);
  // Waldrand umschließt die Karte (kein Entkommen)
  // Die äußeren zwei Ringe (plus untere Kante) müssen komplett mit Bäumen besetzt sein.
  const treeSet = new Set((MAP.objects as { type: string; x: number; y: number }[]).filter((o) => o.type === "tree").map((o) => `${o.x},${o.y}`));
  let borderOpen = 0;
  for (let y = 0; y < MAP.height; y++) {
    for (let x = 0; x < MAP.width; x++) {
      const outerRing = x < 2 || x >= MAP.width - 2 || y < 2 || y >= MAP.height - 2 || y === MAP.height - 1;
      const roadMouth = x >= 38 && x <= 41 && y === MAP.height - 2; // Zufahrt muendet sichtbar in den Wald
      if (outerRing && !roadMouth && !treeSet.has(`${x},${y}`)) borderOpen++;
    }
  }
  check(borderOpen === 0, `Waldrand lückenlos (${borderOpen} offene Randkacheln im Außenring)`);
  // Deko gültig und nur auf Gras
  let badDeco = 0;
  for (const d of MAP.deco as { x: number; y: number; tile: number }[]) {
    if (MAP.ground[d.y][d.x] !== "g" || d.tile < 0 || d.tile > 15) badDeco++;
  }
  check(badDeco === 0, `Deko nur auf Gras und gültige Indizes (${badDeco} falsch)`);
  // Weiden vorhanden (2 umzäunte Flächen)
  const gates = (MAP.objects as { type: string }[]).filter((o) => o.type === "fence_gate").length;
  check(gates === 2, `Zwei Weidegatter vorhanden (${gates})`);
}

// ---------- 5. Fehlende Ressourcen in Scripts/Szenen ----------
{
  const refs: string[] = [];
  for (const file of [...walk("scripts"), "scenes/main.tscn", "project.godot"]) {
    const text = readFileSync(file, "utf8").replace(/^;.*$/gm, "");
    for (const m of text.matchAll(/res:\/\/[A-Za-z0-9_./-]+/g)) refs.push(m[0]);
  }
  // Erlaubte dynamische Pfade (data/*.json sind keine importierten Resources)
  for (const ref of refs) {
    const rel = ref.replace("res://", "").replace(/\.remap$/, "");
    if (rel.startsWith("data/")) continue;
    check(existsSync(rel), `Referenzierte Ressource existiert: ${ref}`);
  }
  check(refs.some((r) => r.includes("assets/fx/select_corner.png")), "Auswahl-Ecken werden referenziert");
  check(refs.some((r) => r.includes("resources/tilesets/farm_tileset.tres")), "Tileset wird referenziert");
}

// ---------- 6. Browser-Kompatibilität ----------
{
  const project = readFileSync("project.godot", "utf8");
  check(project.includes('renderer/rendering_method="gl_compatibility"'), "Renderer GL Compatibility (Web-tauglich)");
  check(project.includes('window/stretch/mode="viewport"'), "Stretch-Modus viewport (pixelgenau)");
  check(project.includes('window/stretch/scale_mode="integer"'), "Ganzzahlige Skalierung aktiv");
  check(project.includes("textures/canvas_textures/default_texture_filter=0") || project.includes("default_texture_filter=0"), "Nearest-Neighbor-Texturfilter");
  const presets = readFileSync("export_presets.cfg", "utf8");
  check(/name="Web"/.test(presets) && /platform="Web"/.test(presets), "Web-Export-Preset vorhanden");
  check(/variant\/thread_support=false/.test(presets), "Web-Export ohne Threads (keine speziellen Server-Header nötig)");
  check(/canvas_resize_policy=1/.test(presets), "Web-Canvas nutzt Projektgröße (zentriert + pixelgenau)");
  check(/image-rendering:pixelated/.test(presets), "Web-Canvas mit pixelated-Darstellung");
  check(/include_filter="data\/\*\.json/.test(presets), "JSON-Daten werden in den Export eingepackt");
  for (const f of ["build/web/index.html", "build/web/index.js", "build/web/index.wasm", "build/web/index.pck"]) {
    check(existsSync(f), `Web-Build vorhanden: ${f}`);
  }
  if (existsSync("build/web/index.pck")) {
    const pck = readFileSync("build/web/index.pck").toString("latin1");
    check(pck.includes("data/maps/farm.json") || pck.includes("farm.json"), "Web-Build enthält die Karten-Datei");
    check(pck.includes("objects.json"), "Web-Build enthält objects.json");
    check(pck.includes("terrain_atlas"), "Web-Build enthält den Terrain-Atlas");
  }
}

// ---------- 7. Android-Kompatibilität ----------
{
  const project = readFileSync("project.godot", "utf8");
  const presets = readFileSync("export_presets.cfg", "utf8");
  check(/window\/handheld\/orientation=4/.test(project), "Android: Sensor-Querformat (Landschaft)");
  check(/name="Android"/.test(presets) && /platform="Android"/.test(presets), "Android-Export-Preset vorhanden");
  check(/package\/unique_name="com\.appstoremaster\.farmgame"/.test(presets), "Android: eindeutiger Paketname");
  check(/architectures\/arm64-v8a=true/.test(presets), "Android: 64-Bit-ARM aktiviert");
  check(project.includes('window/stretch/scale_mode="integer"'), "Android: ganzzahlige Skalierung gegen Unschärfe");
}

// ---------- 7b. Kamera, Gesten und Auswahl (Hay-Day-Prinzip, keine Spielfigur) ----------
{
  const camera = readFileSync("scripts/core/camera_rig.gd", "utf8");
  const camMath = readFileSync("scripts/core/camera_math.gd", "utf8");
  const controls = readFileSync("scripts/autoload/controls.gd", "utf8");
  const mainGd = readFileSync("scripts/main.gd", "utf8");
  const worldGd = readFileSync("scripts/world/farm_world.gd", "utf8");
  const hudGd = readFileSync("scripts/ui/hud.gd", "utf8");
  const scene = readFileSync("scenes/main.tscn", "utf8");

  check(/ZOOM_STEPS: Array\[float\] = \[0\.5, 1\.0, 2\.0\]/.test(camMath), "Zoomstufen 0.5 / 1.0 / 2.0 sind pixelgenau festgelegt");
  check(camMath.includes("clamp_center") && camMath.includes("snap_center") && camMath.includes("screen_to_world"), "Kamera-Mathematik: Grenzen, Pixelraster, Bildschirm->Welt");
  check(camera.includes("CameraMath.clamp_and_snap") && camera.includes("CameraMath.ZOOM_STEPS"), "Kamera nutzt Zoomstufen und dynamische Grenzen");
  check(camera.includes("begin_pinch") && camera.includes("pinch_update") && camera.includes("zoom_step"), "Kamera: Pinch, Zoomtasten und Mausrad");
  check(camera.includes("_anchor_world") && camera.includes("_anchor_screen"), "Zoom hält den Punkt unter den Fingern fest");
  check(camera.includes("INERTIA_DAMPING") && camera.includes("apply_pan"), "Ziehen mit sanfter Trägheit");
  check(!camera.includes("player") && !mainGd.includes("player"), "Kamera ist unabhängig von einer Spielfigur");
  check(controls.includes("InputEventScreenTouch") && controls.includes("InputEventScreenDrag"), "Touch-Gesten (Ziehen, Pinch) implementiert");
  check(controls.includes("InputEventMouseButton") && controls.includes("InputEventMouseMotion"), "Maus-Steuerung implementiert (Browser/Desktop)");
  check(controls.includes("MOUSE_BUTTON_WHEEL_UP") && controls.includes("MOUSE_BUTTON_WHEEL_DOWN"), "Mausrad-Zoom implementiert");
  check(controls.includes("tap_gesture") && controls.includes("TAP_SLOP") && controls.includes("TAP_MAX_TIME"), "Tippen (Auswahl) ist von Ziehen (Kamera) getrennt");
  check(controls.includes("signal pan_gesture") && controls.includes("signal pinch_gesture") && controls.includes("signal zoom_requested"), "Steuerung sendet getrennte Absichten an die Kamera");
  check(mainGd.includes("camera.world_at_screen") && mainGd.includes("world.pick_prop"), "Tippen wählt Objekte über Bildschirm->Welt um");
  check(worldGd.includes("pick_prop") && worldGd.includes("contains_point"), "Objekttreffer prüfen sichtbare Pixel");
  check(!worldGd.includes("Player.new") && !mainGd.includes("Player.new") && !existsSync("scripts/player/player.gd"), "Keine steuerbare Spielfigur im Spiel");
  check(!existsSync("assets/ui/joystick_base.png") && !hudGd.includes("joy_vector"), "Kein virtuelles Steuerkreuz mehr vorhanden");
  check(hudGd.includes("get_display_safe_area"), "Safe Areas (Notch/Statusleiste) berücksichtigt");
  check(hudGd.includes("zoom_button") && hudGd.includes("ZoomInButton") && hudGd.includes("ZoomOutButton"), "Zoomknöpfe im HUD (auch ohne Pinch bedienbar)");
  check(scene.includes("scripts/core/camera_rig.gd"), "Hauptszene nutzt die eigenständige CameraRig");
  check(existsSync("scripts/world/selection_marker.gd") && existsSync("assets/fx/select_corner.png"), "Auswahlrahmen (Ecken) vorhanden");
  const objData = JSON.parse(readFileSync("data/objects.json", "utf8"));
  for (const [type, def] of Object.entries<any>(objData.objects)) {
    check(typeof def.label === "string" && def.label.length > 0, `Objekt hat Anzeigenamen: ${type}`);
    check(typeof def.selectable === "boolean", `Objekt hat selectable-Feld: ${type}`);
  }
  check(objData.objects.farmhouse.label === "Bauernhaus" && objData.objects.chicken.label === "Huhn", "Anzeigenamen Bauernhaus und Huhn gesetzt");
}

// ---------- 8. Dokumentation ----------
{
  const docs = [
    "docs/visual-style-bible.md",
    "docs/camera-and-controls.md",
    "docs/perspective-and-camera.md",
    "docs/pixel-art-rules.md",
    "docs/master-palette.md",
    "docs/tileset-system.md",
    "docs/asset-standards.md",
    "docs/technical-architecture.md",
    "docs/development-roadmap.md",
    "docs/research/littlewood-analysis.md",
    "docs/research/pokemon-perspective-analysis.md",
  ];
  for (const d of docs) {
    check(existsSync(d), `Dokument vorhanden: ${d}`);
    if (existsSync(d)) check(readFileSync(d, "utf8").length > 400, `Dokument hat Inhalt: ${d}`);
  }
  for (const r of ["docs/reference/asset-overview.png", "docs/reference/farm-scene.png"]) {
    check(existsSync(r), `Referenzgrafik vorhanden: ${r}`);
  }
}

// ---------- Bericht ----------
const usedColors = new Set<string>();
for (const img of images.values()) {
  for (let i = 0; i < img.pixels.length; i += 4) {
    if (img.pixels[i + 3] === 0) continue;
    usedColors.add(hexOf(img.pixels[i], img.pixels[i + 1], img.pixels[i + 2]));
  }
}
console.log(`QA-Prüfungen: ${checks}, Fehler: ${failures}`);
console.log(`Palette: ${PALETTE_HEX.size} Farben definiert, ${usedColors.size} in Assets verwendet`);
if (results.length > 0) {
  console.log(results.slice(0, 60).join("\n"));
  if (results.length > 60) console.log(`  ... und ${results.length - 60} weitere`);
}
process.exit(failures === 0 ? 0 : 1);
