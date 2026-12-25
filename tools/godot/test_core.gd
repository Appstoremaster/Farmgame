extends SceneTree
## Headless-Tests für Kernlogik: Autotiler, Kamera-Mathematik, Kamera-Steuerung, SaveManager.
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
	_test_camera_math()
	_test_camera_rig()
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


# ---------------- Kamera: reine Mathematik ----------------

func _test_camera_math() -> void:
	var view: Vector2 = Vector2(480.0, 270.0)
	var world: Vector2 = Vector2(1280.0, 960.0)
	# Zoomstufen: pixelgenau (2:1, 1:1, 1:2), keine krummen Zwischenstufen
	_check(CameraMath.ZOOM_STEPS.size() == 3, "Drei Zoomstufen definiert")
	_check(is_equal_approx(CameraMath.ZOOM_STEPS[0], 0.5) and is_equal_approx(CameraMath.ZOOM_STEPS[1], 1.0) and is_equal_approx(CameraMath.ZOOM_STEPS[2], 2.0), "Zoomstufen 0.5 / 1.0 / 2.0")
	for z: float in CameraMath.ZOOM_STEPS:
		_check(CameraMath.is_pixel_perfect_zoom(z), "Zoomstufe %.1f ist pixelgenau" % z)
	_check(not CameraMath.is_pixel_perfect_zoom(1.5), "Zwischenstufe 1.5 ist nicht pixelgenau")
	_check(CameraMath.step_zoom_index(1, 1) == 2 and CameraMath.step_zoom_index(2, 1) == 2, "Hineinzoomen endet beim Maximalzoom")
	_check(CameraMath.step_zoom_index(1, -1) == 0 and CameraMath.step_zoom_index(0, -1) == 0, "Herauszoomen endet beim Mindestzoom")
	_check(CameraMath.nearest_zoom_index(0.9) == 1 and CameraMath.nearest_zoom_index(0.3) == 0 and CameraMath.nearest_zoom_index(3.0) == 2, "Ungültiger Zoomwert landet auf naechster Stufe")
	_check(CameraMath.DEFAULT_ZOOM_INDEX == 1, "Standardzoom ist 1.0")
	# Sichtbare Weltgröße je Stufe
	_check(CameraMath.visible_world_size(view, 0.5) == Vector2(960.0, 540.0), "Ueberblick zeigt 960x540 Weltpixel")
	_check(CameraMath.visible_world_size(view, 1.0) == Vector2(480.0, 270.0), "Standard zeigt 480x270 Weltpixel")
	_check(CameraMath.visible_world_size(view, 2.0) == Vector2(240.0, 135.0), "Detail zeigt 240x135 Weltpixel")
	# Grenzen je Zoomstufe
	_check(CameraMath.clamp_center(Vector2(0.0, 0.0), view, world, 1.0) == Vector2(240.0, 135.0), "Kamera bleibt oben links in der Karte (Zoom 1.0)")
	_check(CameraMath.clamp_center(Vector2(9999.0, 9999.0), view, world, 1.0) == Vector2(1040.0, 825.0), "Kamera bleibt unten rechts in der Karte (Zoom 1.0)")
	_check(CameraMath.clamp_center(Vector2(0.0, 0.0), view, world, 0.5) == Vector2(480.0, 270.0), "Grenzen passen sich Zoom 0.5 an")
	_check(CameraMath.clamp_center(Vector2(0.0, 0.0), view, world, 2.0) == Vector2(120.0, 67.5), "Grenzen passen sich Zoom 2.0 an")
	_check(CameraMath.clamp_center(Vector2(500.0, 500.0), view, Vector2(300.0, 200.0), 1.0) == Vector2(150.0, 100.0), "Kleine Karte wird mittig gehalten")
	_check(CameraMath.clamp_center(Vector2(700.0, 500.0), Vector2(660.0, 270.0), world, 0.5) == Vector2(640.0, 500.0), "Sehr breite Ansicht: Achse ohne Spielraum wird zentriert")
	# Rastung auf ganze logische Pixel
	_check(CameraMath.snap_center(Vector2(320.4, 250.6), view, 1.0) == Vector2(320.0, 251.0), "Rastung bei Zoom 1.0 auf ganze Weltpixel")
	_check(CameraMath.snap_center(Vector2(333.3, 251.7), view, 0.5) == Vector2(334.0, 252.0), "Rastung bei Zoom 0.5 auf 2-Pixel-Schritte")
	_check(CameraMath.snap_center(Vector2(500.3, 400.2), view, 2.0) == Vector2(500.5, 400.0), "Rastung bei Zoom 2.0 auf halbe Weltpixel")
	# Für jede Zoomstufe: Grenzen eingehalten UND sichtbare Weltpixel landen auf ganzen logischen Pixeln.
	# Bei Zoom 0.5 teilen sich je 2 Weltpixel ein logisches Pixel -> nur gerade Weltpixel sind Rasterpunkte.
	var probes_even: Array[Vector2i] = [Vector2i(0, 0), Vector2i(14, 6), Vector2i(640, 480), Vector2i(1278, 958)]
	var probes_odd: Array[Vector2i] = [Vector2i(0, 0), Vector2i(13, 7), Vector2i(640, 480), Vector2i(1279, 959)]
	for z: float in CameraMath.ZOOM_STEPS:
		var lo: Vector2 = CameraMath.visible_world_size(view, z) * 0.5
		var hi: Vector2 = world - lo
		var probes: Array[Vector2i] = probes_even if z < 1.0 else probes_odd
		for raw: Vector2 in [Vector2(0.0, 0.0), Vector2(333.3, 251.7), Vector2(9999.0, -5.0), Vector2(640.5, 480.25)]:
			var c: Vector2 = CameraMath.clamp_and_snap(raw, view, world, z)
			_check(c.x >= lo.x - 0.0001 and c.x <= hi.x + 0.0001 and c.y >= lo.y - 0.0001 and c.y <= hi.y + 0.0001, "Kamera in den Grenzen (Zoom %.1f, %s)" % [z, str(raw)])
			for probe: Vector2i in probes:
				var sp: Vector2 = CameraMath.world_to_screen(Vector2(probe), c, view, z)
				_check(absf(sp.x - roundf(sp.x)) < 0.0001 and absf(sp.y - roundf(sp.y)) < 0.0001, "Weltpixel auf ganzem logischen Pixel (Zoom %.1f)" % z)
	# Bildschirm <-> Welt
	var w: Vector2 = CameraMath.screen_to_world(Vector2(100.0, 80.0), Vector2(320.0, 250.0), view, 1.0)
	_check(w == Vector2(180.0, 195.0), "Bildschirm -> Welt bei Zoom 1.0")
	_check(CameraMath.world_to_screen(w, Vector2(320.0, 250.0), view, 1.0) == Vector2(100.0, 80.0), "Welt -> Bildschirm ist die Umkehrung")
	_check(CameraMath.pan_to_world_delta(Vector2(20.0, 10.0), 2.0) == Vector2(-10.0, -5.0), "Ziehen bei Zoom 2.0 bewegt die Kamera halb so weit")
	_check(CameraMath.pan_to_world_delta(Vector2(20.0, 10.0), 0.5) == Vector2(-40.0, -20.0), "Ziehen bei Zoom 0.5 bewegt die Kamera doppelt so weit")


# ---------------- Kamera: Steuerung (CameraRig) ----------------

func _sim(rig: CameraRig, seconds: float, step: float = 0.02) -> void:
	var n: int = int(seconds / step)
	for i in n:
		rig._process(step)


func _test_camera_rig() -> void:
	var world: Vector2 = Vector2(1280.0, 960.0)
	var view: Vector2 = Vector2(480.0, 270.0)
	var home: Vector2 = Vector2(320.0, 250.0)
	var rig: CameraRig = CameraRig.new()
	root.add_child(rig)
	rig.override_view_logical = view
	rig.setup(world, home)
	_check(rig.position == home, "Kamera startet auf der Startansicht")
	_check(is_equal_approx(rig.zoom.x, 1.0) and rig.zoom_index == 1, "Kamera startet bei Zoom 1.0")

	# Ziehen: Finger 100 px nach links -> Karte folgt dem Finger
	rig.apply_pan(Vector2(-100.0, 0.0), 0.016)
	_check(rig.position == Vector2(420.0, 250.0), "Ziehen verschiebt die Kamera 1:1 unter dem Finger (Zoom 1.0)")
	rig.end_pan()
	_sim(rig, 0.4)
	_check(rig.position.x > 420.0, "Sanfte Traegheit bewegt die Kamera nach dem Loslassen weiter")
	_check(rig.position.x <= 1040.0, "Traegheit bleibt in den Kartengrenzen")

	# Zoomtaste mit Ankerpunkt: Punkt unter dem Finger bleibt an seiner Position
	rig.setup(world, home)
	var anchor: Vector2 = Vector2(100.0, 80.0)
	var before: Vector2 = rig.world_at_screen(anchor)
	rig.zoom_step(1, anchor)
	_sim(rig, 1.0)
	_check(is_equal_approx(rig.zoom.x, 2.0) and rig.zoom_index == 2, "Hineinzoomen endet pixelgenau bei 2.0")
	var after: Vector2 = rig.world_at_screen(anchor)
	_check(before.distance_to(after) <= 1.0, "Punkt unter dem Finger bleibt beim Zoomen stehen (Abweichung %.2f px)" % before.distance_to(after))
	rig.zoom_step(1, anchor)
	_check(rig.zoom_index == 2, "Maximalzoom 2.0 wird nicht ueberschritten")
	rig.zoom_step(-1, anchor)
	_sim(rig, 1.0)
	_check(is_equal_approx(rig.zoom.x, 1.0), "Herauszoomen endet pixelgenau bei 1.0")

	# Pinch: Faktor 1.4 = eine Stufe hinein, 0.6 = wieder heraus
	rig.setup(world, home)
	rig.begin_pinch()
	rig.pinch_update(Vector2(240.0, 135.0), 1.4, Vector2.ZERO)
	_check(rig.zoom_index == 2, "Pinch mit Faktor 1.4 zoomt eine Stufe hinein")
	_sim(rig, 1.0)
	_check(is_equal_approx(rig.zoom.x, 2.0), "Pinch-Zoom endet pixelgenau bei 2.0")
	rig.pinch_update(Vector2(240.0, 135.0), 0.6, Vector2.ZERO)
	_check(rig.zoom_index <= 1, "Pinch mit Faktor 0.6 zoomt wieder heraus")
	rig.end_pinch()

	# Überblick (Zoom 0.5) und Grenzen
	rig.setup(world, home)
	rig.zoom_step(-1, Vector2(240.0, 135.0))
	_sim(rig, 1.0)
	_check(is_equal_approx(rig.zoom.x, 0.5) and rig.zoom_index == 0, "Ganz herausgezoomt: Ueberblick bei 0.5")
	rig.zoom_step(-1, Vector2(240.0, 135.0))
	_check(rig.zoom_index == 0, "Minimalzoom 0.5 wird nicht unterschritten")
	rig.apply_pan(Vector2(99999.0, 99999.0), 0.016)
	_check(rig.position == Vector2(480.0, 270.0), "Kamera stoppt an der oberen linken Kartengrenze (Zoom 0.5)")
	rig.end_pan()
	rig.apply_pan(Vector2(-99999.0, -99999.0), 0.016)
	_check(rig.position == Vector2(800.0, 690.0), "Kamera stoppt an der unteren rechten Kartengrenze (Zoom 0.5)")
	rig.end_pan()

	# Tastatur-Pan bleibt in den Grenzen
	rig.setup(world, home)
	for i in 200:
		rig.key_pan(Vector2(-1.0, -1.0), 0.05)
	_check(rig.position.x >= 240.0 and rig.position.y >= 135.0, "Tastatur-Pan stoppt an der Kartengrenze")

	# Zustand speichern und wiederherstellen
	rig.setup(world, home)
	rig.apply_pan(Vector2(-60.0, -40.0), 0.016)
	rig.end_pan()
	rig.zoom_step(1, Vector2(240.0, 135.0))
	_sim(rig, 1.0)
	var st: Dictionary = rig.get_state()
	var rig2: CameraRig = CameraRig.new()
	root.add_child(rig2)
	rig2.override_view_logical = view
	rig2.setup(world, home)
	rig2.apply_state(st)
	_check(rig2.zoom_index == 2 and is_equal_approx(rig2.zoom.x, 2.0), "Kamerazoom wird wiederhergestellt")
	_check(rig2.position.distance_to(rig.position) < 0.01, "Kameraposition wird wiederhergestellt")
	rig2.reset_view()
	_check(rig2.position == home and rig2.zoom_index == 1, "Ansicht zuruecksetzen fuehrt zur Startansicht")

	rig.queue_free()
	rig2.queue_free()


# ---------------- SaveManager ----------------

func _test_save_manager() -> void:
	var sm: Node = root.get_node_or_null("SaveManager")
	if sm == null:
		# SaveManager ist Autoload; im --script-Modus nicht geladen -> direkt testen
		sm = load("res://scripts/autoload/save_manager.gd").new()
		root.add_child(sm)
	sm.delete_save()
	_check(not sm.has_save(), "Kein Spielstand nach dem Loeschen")
	var payload: Dictionary = {"map": "farm", "camera": {"x": 320.0, "y": 250.0, "zoom_index": 2}}
	_check(sm.save_game(payload), "save_game liefert true")
	_check(sm.has_save(), "Spielstand existiert")
	var loaded: Dictionary = sm.load_game()
	_check(int(loaded.get("save_version", 0)) == 2, "save_version ist 2")
	var cam: Dictionary = loaded.get("camera", {}) as Dictionary
	_check(int(cam.get("zoom_index", -1)) == 2, "Zoomstufe geladen")
	_check(absf(float(cam.get("x", 0.0)) - 320.0) < 0.01 and absf(float(cam.get("y", 0.0)) - 250.0) < 0.01, "Kameraposition geladen")
	_check(not loaded.has("player"), "Spielstand enthaelt keine Spielfigur")
	sm.delete_save()

	# Alter Spielstand (Version 1 mit Spielfigur) wird auf Version 2 migriert.
	var old_file: FileAccess = FileAccess.open("user://farm_save.json", FileAccess.WRITE)
	_check(old_file != null, "Alter Spielstand kann geschrieben werden")
	if old_file != null:
		old_file.store_string(JSON.stringify({"map": "farm", "player": {"x": 123.5, "y": 456.25, "facing": "left"}, "save_version": 1}))
		old_file.close()
		var migrated: Dictionary = sm.load_game()
		_check(int(migrated.get("save_version", 0)) == 2, "v1-Spielstand wird auf Version 2 migriert")
		_check(not migrated.has("player"), "v1-Migration entfernt die Spielfigur")
		_check(str(migrated.get("map", "")) == "farm", "Karte bleibt bei der Migration erhalten")
	sm.delete_save()
	_check(not sm.has_save(), "Testdaten wieder geloescht")
