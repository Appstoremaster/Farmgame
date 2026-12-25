extends Node2D
## Einstiegspunkt: baut die Welt, verbindet Kamera, HUD, Auswahl und Speichern.
## Es gibt keine steuerbare Spielfigur: Die Farm wird direkt über die Kamera verwaltet
## (Hay-Day-Prinzip: ziehen, zoomen, tippen). NPCs sind später Teil der Welt, aber nicht steuerbar.

const AUTOSAVE_INTERVAL: float = 8.0
const AUTOSAVE_MIN_MOVE: float = 12.0
## Startansicht: Bauernhaus, Hof, Wege und die linke Ackerfläche im Blick.
const HOME_CENTER: Vector2 = Vector2(320.0, 250.0)

@onready var camera: CameraRig = $Camera
@onready var hud: Hud = $HUD

var world: FarmWorld
var selected: Prop = null
var _autosave_timer: float = 0.0
var _last_saved_camera: Dictionary = {}


func _ready() -> void:
	world = FarmWorld.new()
	world.name = "FarmWorld"
	add_child(world)
	move_child(world, 0)

	camera.setup(world.world_size_px(), HOME_CENTER)
	camera.make_current()
	hud.setup(world)

	Controls.pan_gesture.connect(camera.apply_pan)
	Controls.pan_ended.connect(camera.end_pan)
	Controls.pinch_started.connect(camera.begin_pinch)
	Controls.pinch_gesture.connect(camera.pinch_update)
	Controls.pinch_ended.connect(camera.end_pinch)
	Controls.zoom_requested.connect(_on_zoom_requested)
	Controls.zoom_button.connect(_on_zoom_button)
	Controls.key_pan.connect(camera.key_pan)
	Controls.reset_view_requested.connect(_on_reset_view)
	Controls.tap_gesture.connect(_on_tap)
	Controls.save_requested.connect(_on_save)

	_restore_saved_state()
	_last_saved_camera = camera.get_state()


func _process(delta: float) -> void:
	_autosave_timer += delta
	if _autosave_timer >= AUTOSAVE_INTERVAL:
		_autosave_timer = 0.0
		if _camera_changed_enough():
			_save(false)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED:
		if world != null:
			_save(false)


# ---------------- Auswahl ----------------

func _on_tap(screen_pos: Vector2) -> void:
	var world_pos: Vector2 = camera.world_at_screen(screen_pos)
	var prop: Prop = world.pick_prop(world_pos)
	if prop == null:
		selected = null
		world.clear_selection()
		return
	selected = prop
	world.select_prop(prop)
	var info: String = prop.label
	if prop.interact_text != "":
		info += ": " + prop.interact_text
	hud.toast(info)


# ---------------- Kamera ----------------

func _on_zoom_requested(direction: int, anchor_screen: Vector2) -> void:
	camera.zoom_step(direction, anchor_screen)


func _on_zoom_button(direction: int) -> void:
	camera.zoom_step(direction, camera.screen_center())


func _on_reset_view() -> void:
	camera.reset_view()


# ---------------- Speichern ----------------

func _on_save() -> void:
	_save(true)


func _camera_changed_enough() -> bool:
	var st: Dictionary = camera.get_state()
	if int(st["zoom_index"]) != int(_last_saved_camera.get("zoom_index", -1)):
		return true
	var a: Vector2 = Vector2(float(st["x"]), float(st["y"]))
	var b: Vector2 = Vector2(float(_last_saved_camera.get("x", 0.0)), float(_last_saved_camera.get("y", 0.0)))
	return a.distance_to(b) >= AUTOSAVE_MIN_MOVE


func _save(show_toast: bool) -> void:
	var payload: Dictionary = {"map": world.map_id, "camera": camera.get_state()}
	var ok: bool = SaveManager.save_game(payload)
	if ok:
		_last_saved_camera = camera.get_state()
	if show_toast:
		hud.toast("Spielstand gespeichert." if ok else "Speichern fehlgeschlagen.")


func _restore_saved_state() -> void:
	var data: Dictionary = SaveManager.load_game()
	if data.is_empty():
		return
	if str(data.get("map", world.map_id)) != world.map_id:
		return
	var cdata: Variant = data.get("camera", null)
	if typeof(cdata) == TYPE_DICTIONARY:
		camera.apply_state(cdata as Dictionary)
		hud.toast("Willkommen zurück!")
