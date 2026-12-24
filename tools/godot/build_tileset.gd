extends SceneTree
## Erzeugt resources/tilesets/farm_tileset.tres aus assets/terrain/terrain_atlas.png.
## Aufruf: godot --headless --path . --script tools/godot/build_tileset.gd

const ATLAS_PATH: String = "res://assets/terrain/terrain_atlas.png"
const OUT_PATH: String = "res://resources/tilesets/farm_tileset.tres"
const TILE: int = 16
const COLS: int = 16
const ROWS: int = 8
const WATER_ORIGIN: Vector2i = Vector2i(12, 1)


func _init() -> void:
	var tex: Texture2D = load(ATLAS_PATH)
	if tex == null:
		push_error("Atlas nicht gefunden: %s" % ATLAS_PATH)
		quit(1)
		return

	var ts: TileSet = TileSet.new()
	ts.tile_size = Vector2i(TILE, TILE)
	ts.add_physics_layer(0)
	ts.set_physics_layer_collision_layer(0, 1)
	ts.set_physics_layer_collision_mask(0, 0)

	var src: TileSetAtlasSource = TileSetAtlasSource.new()
	src.texture = tex
	src.texture_region_size = Vector2i(TILE, TILE)
	ts.add_source(src, 0)

	var half: float = float(TILE) * 0.5
	for y in ROWS:
		for x in COLS:
			var coords: Vector2i = Vector2i(x, y)
			src.create_tile(coords)
			var is_water_block: bool = x >= WATER_ORIGIN.x and x < WATER_ORIGIN.x + 4 and y >= WATER_ORIGIN.y and y < WATER_ORIGIN.y + 4
			if is_water_block:
				var td: TileData = src.get_tile_data(coords, 0)
				td.add_collision_polygon(0)
				td.set_collision_polygon_points(0, 0, PackedVector2Array([
					Vector2(-half, -half),
					Vector2(half, -half),
					Vector2(half, half),
					Vector2(-half, half),
				]))

	var dir: DirAccess = DirAccess.open("res://resources")
	if dir == null:
		DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("res://resources/tilesets"))
	var err: int = ResourceSaver.save(ts, OUT_PATH)
	print("Tileset gespeichert: %s (err=%d)" % [OUT_PATH, err])
	quit(0 if err == OK else 1)
