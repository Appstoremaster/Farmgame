extends Node2D
## Einstiegspunkt: baut die Welt, verbindet Kamera, HUD, Interaktion und Speichern.

const AUTOSAVE_INTERVAL: float = 8.0
const AUTOSAVE_MIN_MOVE: float = 24.0

@onready var camera: Camera2D = $Camera
@onready var hud: Hud = $HUD

var world: FarmWorld
var player: Player
var _autosave_timer: float = 0.0
var _last_saved_pos: Vector2 = Vector2.ZERO


func _ready() -> void:
	world = FarmWorld.new()
	world.name = "FarmWorld"
	add_child(world)
	move_child(world, 0)
	player = world.player

	var limits: Rect2i = world.get_camera_limits()
	camera.limit_left = limits.position.x
	camera.limit_top = limits.position.y
	camera.limit_right = limits.end.x
	camera.limit_bottom = limits.end.y
	camera.position = player.position
	camera.make_current()
	camera.reset_smoothing()

	hud.setup(player, world)
	Controls.interact_requested.connect(_on_interact)
	Controls.save_requested.connect(_on_save)
	_restore_saved_position()
	_last_saved_pos = player.position


func _process(delta: float) -> void:
	if player != null:
		camera.position = player.position + Vector2(0.0, -6.0)
	_autosave_timer += delta
	if _autosave_timer >= AUTOSAVE_INTERVAL:
		_autosave_timer = 0.0
		if player != null and player.position.distance_to(_last_saved_pos) >= AUTOSAVE_MIN_MOVE:
			_save(false)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED:
		if player != null:
			_save(false)


func _restore_saved_position() -> void:
	var data: Dictionary = SaveManager.load_game()
	if data.is_empty():
		return
	if str(data.get("map", world.map_id)) != world.map_id:
		return
	var pdata: Variant = data.get("player", null)
	if typeof(pdata) == TYPE_DICTIONARY:
		player.apply_state(pdata as Dictionary)
		hud.toast("Willkommen zurück!")


func _on_interact() -> void:
	if world == null or player == null:
		return
	var text: String = world.find_interactable(player.position)
	if text != "":
		hud.toast(text)


func _on_save() -> void:
	_save(true)


func _save(show_toast: bool) -> void:
	if player == null:
		return
	var payload: Dictionary = {"map": world.map_id, "player": player.get_state()}
	var ok: bool = SaveManager.save_game(payload)
	if ok:
		_last_saved_pos = player.position
	if show_toast:
		hud.toast("Spielstand gespeichert." if ok else "Speichern fehlgeschlagen.")
