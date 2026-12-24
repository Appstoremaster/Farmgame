extends SceneTree
## Headless-Tests für Kernlogik: Autotiler und SaveManager.
## Aufruf: godot --headless --path . --script tools/godot/test_core.gd

var _failures: int = 0
var _checks: int = 0


func _check(cond: bool, label: String) -> void:
	_checks += 1
	if not cond:
		_failures += 1
		printerr("FEHLGESCHLAGEN: %s" % label)


func _init() -> void:
	_test_autotiler()
	_test_save_manager()
	print("Core-Tests: %d Prüfungen, %d Fehler" % [_checks, _failures])
	quit(0 if _failures == 0 else 1)


func _test_autotiler() -> void:
	# Plus-foermige Erde: Mitte hat 4 orthogonale Erdenachbarn und 4 Gras-Diagonalen
	var grid: PackedStringArray = PackedStringArray([
		"ggggg",
		"ggdgg",
		"gdddg",
		"ggdgg",
		"ggggg",
	])
	# Mitte: alle vier Nachbarn Erde -> Maske 15
	_check(Autotiler.neighbors_mask(grid, 2, 2, "dirt") == 15, "Erde in der Mitte hat Maske 15")
	# Oberer Arm: nur der Sued-Nachbar ist Erde -> Bit S
	_check(Autotiler.neighbors_mask(grid, 2, 1, "dirt") == Autotiler.BIT_S, "Erde mit Sued-Nachbar -> Maske S")
	# Linker Arm: nur der Ost-Nachbar ist Erde -> Bit O
	_check(Autotiler.neighbors_mask(grid, 1, 2, "dirt") == Autotiler.BIT_E, "Erde mit Ost-Nachbar -> Maske O")
	# Gras ist kein Autotile-Terrain
	_check(Autotiler.terrain_for_char("g") == "", "Gras ist Basisboden")
	_check(Autotiler.terrain_for_char("d") == "dirt" and Autotiler.terrain_for_char("w") == "water", "Zeichen -> Terrain")
	# Kachelkoordinaten bleiben im 4x4-Block
	for mask in 16:
		var c: Vector2i = Autotiler.tile_coords("path", mask)
		_check(c.x >= 4 and c.x <= 7 and c.y >= 1 and c.y <= 4, "Weg-Kachel %d liegt im Block" % mask)
	_check(Autotiler.tile_coords("water", 15) == Vector2i(15, 4), "Wasser-Mitte = (15,4)")
	# Innen-Ecke: Erde+Tal in der Mitte hat vier Innenecken
	var corners: Array[Vector2i] = Autotiler.inner_corner_overlays(grid, 2, 2, "dirt")
	_check(corners.size() == 4, "Einzelkachel in der Mitte hat 4 Innenecken")
	for corner: Vector2i in corners:
		_check(corner.y == Autotiler.INNER_CORNER_ROW and corner.x >= 0 and corner.x <= 3, "Innenecke liegt in Reihe 5")
	# Wasser verbindet sich nur mit Wasser
	_check(Autotiler.connects("water", "water") and not Autotiler.connects("water", "dirt"), "Wasser verbindet nur mit Wasser")
	# Grasvarianten bleiben im gueltigen Bereich
	for y in 20:
		for x in 20:
			var v: Vector2i = Autotiler.grass_variant(x, y)
			_check(v.y == 0 and v.x >= 0 and v.x < Autotiler.GRASS_VARIANT_COUNT, "Grasvariante in Reihe 0")
	# Karte: Zeichen nur aus bekanntem Satz
	var text: String = FileAccess.get_file_as_string("res://data/maps/farm.json")
	var parsed: Variant = JSON.parse_string(text)
	_check(typeof(parsed) == TYPE_DICTIONARY, "farm.json ist gueltiges JSON")
	if typeof(parsed) == TYPE_DICTIONARY:
		var map: Dictionary = parsed as Dictionary
		var rows: Array = map.get("ground", [])
		_check(rows.size() == int(map.get("height", -1)), "Kartenzeilen = height")
		var bad: int = 0
		for row: Variant in rows:
			var s: String = str(row)
			_check(s.length() == int(map.get("width", -1)), "Zeile hat width Zeichen")
			for i in s.length():
				if "gdpwt".find(s[i]) == -1:
					bad += 1
		_check(bad == 0, "Karte enthaelt nur bekannte Bodenzaeichen")


func _test_save_manager() -> void:
	var sm: Node = root.get_node_or_null("SaveManager")
	if sm == null:
		# SaveManager ist Autoload; im --script-Modus nicht geladen -> direkt testen
		sm = load("res://scripts/autoload/save_manager.gd").new()
		root.add_child(sm)
	sm.delete_save()
	_check(not sm.has_save(), "Kein Spielstand nach dem Loeschen")
	var payload: Dictionary = {"map": "farm", "player": {"x": 123.5, "y": 456.25, "facing": "left"}}
	_check(sm.save_game(payload), "save_game liefert true")
	_check(sm.has_save(), "Spielstand existiert")
	var loaded: Dictionary = sm.load_game()
	_check(int(loaded.get("save_version", 0)) == 1, "save_version ist 1")
	_check(str((loaded.get("player", {}) as Dictionary).get("facing", "")) == "left", "Blickrichtung geladen")
	_check(absf(float((loaded.get("player", {}) as Dictionary).get("x", 0.0)) - 123.5) < 0.01, "Position geladen")
	sm.delete_save()
