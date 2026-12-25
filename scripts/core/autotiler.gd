class_name Autotiler
extends RefCounted
## Reine Rechenlogik für das Autotiling des Terrain-Atlasses.
## Keine Szenenabhängigkeit, dadurch headless testbar.
## Atlas-Aufbau: siehe docs/tileset-system.md und tools/art/terrain.ts.

const TILE: int = 16

## Autotile-Blöcke (4x4 Kacheln). Index = N*1 + O*2 + S*4 + W*8.
const TERRAIN_BLOCK: Dictionary = {
	"dirt": Vector2i(0, 1),
	"path": Vector2i(4, 1),
	"tilled": Vector2i(8, 1),
	"water": Vector2i(12, 1),
}

## Welche Nachbarn werden als "gleiche Fläche" behandelt (kein Rand)?
const CONNECTS: Dictionary = {
	"dirt": ["dirt", "path", "tilled"],
	"path": ["path", "dirt"],
	"tilled": ["tilled", "dirt"],
	"water": ["water"],
}

const INNER_CORNER_ROW: int = 5
const INNER_CORNER_COUNT: int = 4
const GRASS_VARIANT_COUNT: int = 8
const DECO_ROW: int = 6
const DECO_COUNT: int = 16

const BIT_N: int = 1
const BIT_E: int = 2
const BIT_S: int = 4
const BIT_W: int = 8


## Kartenzeichen -> Terrainname ("" = kein Autotile-Terrain, z.B. Gras).
static func terrain_for_char(ch: String) -> String:
	match ch:
		"d":
			return "dirt"
		"p":
			return "path"
		"t":
			return "tilled"
		"w":
			return "water"
	return ""


static func cell_at(grid: PackedStringArray, x: int, y: int) -> String:
	if x < 0 or y < 0 or y >= grid.size():
		return "#"
	var row: String = grid[y]
	if x >= row.length():
		return "#"
	return row[x]


static func connects(terrain: String, neighbor: String) -> bool:
	var list: Array = CONNECTS.get(terrain, [terrain])
	return list.has(neighbor)


## Prüft, ob ein Kartenzeichen zur Fläche des Terrains gehört.
static func cell_connects(terrain: String, ch: String) -> bool:
	var neighbor_terrain: String = terrain_for_char(ch)
	if neighbor_terrain == "":
		return false
	return connects(terrain, neighbor_terrain)


## 4-Bit-Maske: Bit gesetzt, wenn der Nachbar zur selben Fläche gehört.
static func neighbors_mask(grid: PackedStringArray, x: int, y: int, terrain: String) -> int:
	var mask: int = 0
	if cell_connects(terrain, cell_at(grid, x, y - 1)):
		mask |= BIT_N
	if cell_connects(terrain, cell_at(grid, x + 1, y)):
		mask |= BIT_E
	if cell_connects(terrain, cell_at(grid, x, y + 1)):
		mask |= BIT_S
	if cell_connects(terrain, cell_at(grid, x - 1, y)):
		mask |= BIT_W
	return mask


## Atlas-Koordinate der Autotile-Kachel für Terrain + Maske.
static func tile_coords(terrain: String, mask: int) -> Vector2i:
	if not TERRAIN_BLOCK.has(terrain):
		push_error("Unbekanntes Terrain: %s" % terrain)
		return Vector2i.ZERO
	var origin: Vector2i = TERRAIN_BLOCK[terrain]
	return Vector2i(origin.x + (mask % 4), origin.y + int(mask / 4.0))


## Grasvariante für eine Kachel (deterministisch aus x/y, ohne globalen Zufall).
## Es werden nur die vier dezenten Varianten 0-3 verwendet (plain_a, plain_b, tuft_a, tuft_b).
## Die auffälligeren Atlas-Kacheln 4-7 (Blüten, Klee, Kiesel) bleiben bewusst für gesetzte Deko reserviert.
static func grass_variant(x: int, y: int) -> Vector2i:
	var h: int = ((x * 73856093) ^ (y * 19349663)) & 0x7fffffff
	var r: int = h % 100
	if r < 40:
		return Vector2i(0, 0)
	if r < 72:
		return Vector2i(1, 0)
	if r < 86:
		return Vector2i(2, 0)
	return Vector2i(3, 0)


## Innen-Ecken als Overlay-Kacheln (transparente Ecken, Reihe 5).
## Reihenfolge im Block: 0=NO, 1=SO, 2=SW, 3=NW.
static func inner_corner_overlays(grid: PackedStringArray, x: int, y: int, terrain: String) -> Array[Vector2i]:
	var result: Array[Vector2i] = []
	var origin: Vector2i = TERRAIN_BLOCK[terrain]
	var n: bool = cell_connects(terrain, cell_at(grid, x, y - 1))
	var e: bool = cell_connects(terrain, cell_at(grid, x + 1, y))
	var s: bool = cell_connects(terrain, cell_at(grid, x, y + 1))
	var w: bool = cell_connects(terrain, cell_at(grid, x - 1, y))
	var ne: bool = cell_connects(terrain, cell_at(grid, x + 1, y - 1))
	var se: bool = cell_connects(terrain, cell_at(grid, x + 1, y + 1))
	var sw: bool = cell_connects(terrain, cell_at(grid, x - 1, y + 1))
	var nw: bool = cell_connects(terrain, cell_at(grid, x - 1, y - 1))
	if n and e and not ne:
		result.append(Vector2i(origin.x + 0, INNER_CORNER_ROW))
	if s and e and not se:
		result.append(Vector2i(origin.x + 1, INNER_CORNER_ROW))
	if s and w and not sw:
		result.append(Vector2i(origin.x + 2, INNER_CORNER_ROW))
	if n and w and not nw:
		result.append(Vector2i(origin.x + 3, INNER_CORNER_ROW))
	return result
