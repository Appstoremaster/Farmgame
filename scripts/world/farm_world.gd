class_name FarmWorld
extends Node2D
## Baut die Farm aus data/maps/farm.json auf:
## Boden-Autotile, Overlay (Innen-Ecken, Deko), Objekte (Y-Sortierung) und Auswahl-Ebene.
## Es gibt keine Spielfigur: Die Farm wird direkt über die Kamera verwaltet.
## Neue Gebiete folgen demselben Muster: eigene Kartendatei, gleiches Tileset-System.

const MAP_PATH: String = "res://data/maps/farm.json"
const OBJECTS_PATH: String = "res://data/objects.json"
const TILESET_PATH: String = "res://resources/tilesets/farm_tileset.tres"
const TILE: int = 16

var map_id: String = ""
var map_name: String = ""
var width: int = 0
var height: int = 0
var ground: PackedStringArray = PackedStringArray()
var map_data: Dictionary = {}
var object_defs: Dictionary = {}
var ground_layer: TileMapLayer
var overlay_layer: TileMapLayer
var objects_root: Node2D
var selection: SelectionMarker
var props: Array[Prop] = []


func _ready() -> void:
	_load_data()
	_build_layers()
	_fill_ground()
	_spawn_objects()
	_build_selection()


func _load_data() -> void:
	var map_text: String = FileAccess.get_file_as_string(MAP_PATH)
	var map_parsed: Variant = JSON.parse_string(map_text)
	if typeof(map_parsed) != TYPE_DICTIONARY:
		push_error("Karte konnte nicht geladen werden: %s" % MAP_PATH)
		return
	map_data = map_parsed as Dictionary
	map_id = str(map_data.get("id", "farm"))
	map_name = str(map_data.get("name", "Farm"))
	width = int(map_data.get("width", 0))
	height = int(map_data.get("height", 0))
	ground = PackedStringArray()
	var raw_ground: Array = map_data.get("ground", [])
	for row: Variant in raw_ground:
		ground.append(str(row))
	if ground.size() != height:
		push_error("Kartenhöhe (%d) passt nicht zu %d Zeilen" % [height, ground.size()])

	var objects_text: String = FileAccess.get_file_as_string(OBJECTS_PATH)
	var objects_parsed: Variant = JSON.parse_string(objects_text)
	if typeof(objects_parsed) == TYPE_DICTIONARY:
		var root: Dictionary = objects_parsed as Dictionary
		var objs: Variant = root.get("objects", {})
		if typeof(objs) == TYPE_DICTIONARY:
			object_defs = objs as Dictionary


func _build_layers() -> void:
	var tileset: TileSet = load(TILESET_PATH)
	if tileset == null:
		push_error("Tileset fehlt: %s (tools/godot/build_tileset.gd ausführen)" % TILESET_PATH)

	ground_layer = TileMapLayer.new()
	ground_layer.name = "Ground"
	ground_layer.tile_set = tileset
	ground_layer.collision_enabled = true
	add_child(ground_layer)

	overlay_layer = TileMapLayer.new()
	overlay_layer.name = "Overlay"
	overlay_layer.tile_set = tileset
	overlay_layer.collision_enabled = false
	add_child(overlay_layer)

	objects_root = Node2D.new()
	objects_root.name = "Objects"
	objects_root.y_sort_enabled = true
	add_child(objects_root)


func _build_selection() -> void:
	selection = SelectionMarker.new()
	selection.name = "Selection"
	add_child(selection)


func _fill_ground() -> void:
	if ground.is_empty() or ground_layer == null:
		return
	for y in height:
		var row: String = ground[y]
		for x in mini(width, row.length()):
			var ch: String = row[x]
			var coords: Vector2i = Vector2i(x, y)
			if ch == "g":
				ground_layer.set_cell(coords, 0, Autotiler.grass_variant(x, y))
				continue
			var terrain: String = Autotiler.terrain_for_char(ch)
			if terrain == "":
				ground_layer.set_cell(coords, 0, Autotiler.grass_variant(x, y))
				continue
			var mask: int = Autotiler.neighbors_mask(ground, x, y, terrain)
			ground_layer.set_cell(coords, 0, Autotiler.tile_coords(terrain, mask))
			for ov: Vector2i in Autotiler.inner_corner_overlays(ground, x, y, terrain):
				overlay_layer.set_cell(coords, 0, ov)

	# Deko-Kacheln (Blumen, hohes Gras, Kiesel) liegen im Overlay-Layer über dem Gras.
	for d: Variant in map_data.get("deco", []):
		if typeof(d) != TYPE_DICTIONARY:
			continue
		var dd: Dictionary = d as Dictionary
		var tile_index: int = int(dd.get("tile", 0))
		if tile_index < 0 or tile_index >= Autotiler.DECO_COUNT:
			continue
		overlay_layer.set_cell(Vector2i(int(dd["x"]), int(dd["y"])), 0, Vector2i(tile_index, Autotiler.DECO_ROW))


func _spawn_objects() -> void:
	for o: Variant in map_data.get("objects", []):
		if typeof(o) != TYPE_DICTIONARY:
			continue
		var od: Dictionary = o as Dictionary
		var type_name: String = str(od.get("type", ""))
		if not object_defs.has(type_name):
			push_warning("Unbekannter Objekttyp in Karte: %s" % type_name)
			continue
		var def: Dictionary = (object_defs[type_name] as Dictionary).duplicate()
		def["type"] = type_name
		var prop: Prop = Prop.new()
		prop.name = "%s_%d_%d" % [type_name, int(od["x"]), int(od["y"])]
		prop.setup(def)
		# Ursprung = Fussmitte der Kachel (wichtig für Y-Sortierung).
		prop.position = Vector2((float(od["x"]) + 0.5) * TILE, (float(od["y"]) + 1.0) * TILE)
		if bool(od.get("flip", false)):
			prop.set_flipped(true)
		objects_root.add_child(prop)
		props.append(prop)


## Objekt an einer Weltposition finden (für Tippen/Klicken).
## Es zählt nur ein Treffer auf einem sichtbaren Pixel; bei Überlappung gewinnt das vordere Objekt (größeres y).
func pick_prop(world_pos: Vector2) -> Prop:
	var best: Prop = null
	for prop: Prop in props:
		if not is_instance_valid(prop) or not prop.contains_point(world_pos):
			continue
		if best == null:
			best = prop
		elif prop.global_position.y > best.global_position.y + 0.001:
			best = prop
		elif absf(prop.global_position.y - best.global_position.y) <= 0.001 and prop.interact_text != "" and best.interact_text == "":
			best = prop
	return best


func select_prop(prop: Prop) -> void:
	if selection != null:
		selection.show_for(prop)


func clear_selection() -> void:
	if selection != null:
		selection.clear()


func get_world_rect() -> Rect2:
	return Rect2(0.0, 0.0, width * TILE, height * TILE)


func world_size_px() -> Vector2:
	return Vector2(width * TILE, height * TILE)
