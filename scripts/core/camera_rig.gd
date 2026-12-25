class_name CameraRig
extends Camera2D
## Eigenständige Kameralösung ohne Spielfigur.
## - Ziehen (Touch/Maus): Kamera verschieben, 1:1 unter dem Finger, mit sanfter Trägheit.
## - Pinch (2 Finger) / Mausrad / Zoomtasten: diskrete, pixelgenaue Zoomstufen [0.5, 1.0, 2.0].
## - Der Punkt unter den Fingern (bzw. der Mauszeiger) bleibt beim Zoomen stehen.
## - Grenzen passen sich dynamisch an Zoom und Ansichtsgröße an; die Kamera verlässt die Karte nie.
## - Der Mittelpunkt wird auf ganze logische Pixel gerastet (kein Pixel-Flimmern).

const ZOOM_SPEED: float = 18.0
const INERTIA_DAMPING: float = 6.0
const INERTIA_MAX_SPEED: float = 900.0
const INERTIA_MIN_SPEED: float = 14.0
const INERTIA_DELAY: float = 0.06
const KEY_PAN_SPEED: float = 260.0
const PINCH_STEP_UP: float = 1.3
const PINCH_STEP_DOWN: float = 1.0 / 1.3

var world_size: Vector2 = Vector2(1280.0, 960.0)
var home_center: Vector2 = Vector2(320.0, 250.0)
var zoom_index: int = CameraMath.DEFAULT_ZOOM_INDEX
var target_zoom: float = 1.0
## Nur für Tests: erlaubt eine feste Ansichtsgröße statt der echten Viewport-Größe.
var override_view_logical: Vector2 = Vector2.ZERO

var _velocity: Vector2 = Vector2.ZERO
var _idle_time: float = 999.0
var _dragging: bool = false
var _zoom_anchor_active: bool = false
var _anchor_world: Vector2 = Vector2.ZERO
var _anchor_screen: Vector2 = Vector2.ZERO
var _pinching: bool = false
var _pinch_base_index: int = CameraMath.DEFAULT_ZOOM_INDEX
var _pinch_accum: float = 1.0


func _ready() -> void:
	position_smoothing_enabled = false
	anchor_mode = Camera2D.ANCHOR_MODE_DRAG_CENTER


func setup(p_world_size: Vector2, p_home_center: Vector2) -> void:
	world_size = p_world_size
	home_center = p_home_center
	zoom_index = CameraMath.DEFAULT_ZOOM_INDEX
	target_zoom = CameraMath.ZOOM_STEPS[zoom_index]
	zoom = Vector2(target_zoom, target_zoom)
	position = CameraMath.clamp_and_snap(home_center, view_logical_size(), world_size, target_zoom)
	_velocity = Vector2.ZERO
	_zoom_anchor_active = false


func view_logical_size() -> Vector2:
	if override_view_logical != Vector2.ZERO:
		return override_view_logical
	var vp: Viewport = get_viewport()
	if vp == null:
		return Vector2(480.0, 270.0)
	return vp.get_visible_rect().size


# ---------------- Eingaben ----------------

## Drag um screen_delta (logische Pixel). Die Karte folgt dem Finger.
func apply_pan(screen_delta: Vector2, delta: float = 0.016) -> void:
	var world_delta: Vector2 = CameraMath.pan_to_world_delta(screen_delta, zoom.x)
	position += world_delta
	_clamp_now()
	if _zoom_anchor_active:
		_anchor_world = world_at_screen(_anchor_screen)
	var instant: Vector2 = world_delta / maxf(delta, 0.001)
	_velocity = _velocity.lerp(instant, 0.55).limit_length(INERTIA_MAX_SPEED)
	_idle_time = 0.0
	_dragging = true


func end_pan() -> void:
	_dragging = false
	_idle_time = 0.0


func begin_pinch() -> void:
	_pinching = true
	_pinch_base_index = zoom_index
	_pinch_accum = 1.0
	_dragging = false
	_velocity = Vector2.ZERO


func pinch_update(mid_screen: Vector2, factor: float, mid_delta: Vector2) -> void:
	if not _pinching:
		begin_pinch()
	if mid_delta != Vector2.ZERO:
		position += CameraMath.pan_to_world_delta(mid_delta, zoom.x)
	_pinch_accum *= maxf(factor, 0.01)
	var steps: int = 0
	if _pinch_accum > PINCH_STEP_UP * PINCH_STEP_UP:
		steps = 2
	elif _pinch_accum > PINCH_STEP_UP:
		steps = 1
	elif _pinch_accum < PINCH_STEP_DOWN * PINCH_STEP_DOWN:
		steps = -2
	elif _pinch_accum < PINCH_STEP_DOWN:
		steps = -1
	var new_index: int = clampi(_pinch_base_index + steps, 0, CameraMath.ZOOM_STEPS.size() - 1)
	if new_index != zoom_index:
		_set_zoom_index(new_index, mid_screen)
	_clamp_now()


func end_pinch() -> void:
	_pinching = false


## Mausrad oder Zoomtaste: eine Stufe hinein (+1) oder heraus (-1), Ankerpunkt bleibt stehen.
func zoom_step(direction: int, anchor_screen: Vector2) -> void:
	var new_index: int = CameraMath.step_zoom_index(zoom_index, direction)
	if new_index == zoom_index:
		return
	_set_zoom_index(new_index, anchor_screen)
	_velocity = Vector2.ZERO


func key_pan(direction: Vector2, delta: float) -> void:
	if direction == Vector2.ZERO:
		return
	position += direction.limit_length(1.0) * KEY_PAN_SPEED * delta / zoom.x
	_velocity = Vector2.ZERO
	_idle_time = 0.0
	_clamp_now()


func reset_view() -> void:
	zoom_index = CameraMath.DEFAULT_ZOOM_INDEX
	target_zoom = CameraMath.ZOOM_STEPS[zoom_index]
	zoom = Vector2(target_zoom, target_zoom)
	position = CameraMath.clamp_and_snap(home_center, view_logical_size(), world_size, target_zoom)
	_velocity = Vector2.ZERO
	_zoom_anchor_active = false


# ---------------- Abfragen ----------------

func world_at_screen(screen_pos: Vector2) -> Vector2:
	return CameraMath.screen_to_world(screen_pos, position, view_logical_size(), zoom.x)


func screen_of_world(world_pos: Vector2) -> Vector2:
	return CameraMath.world_to_screen(world_pos, position, view_logical_size(), zoom.x)


func screen_center() -> Vector2:
	return view_logical_size() * 0.5


func get_state() -> Dictionary:
	return {"x": position.x, "y": position.y, "zoom_index": zoom_index}


func apply_state(state: Dictionary) -> void:
	var idx: int = int(state.get("zoom_index", CameraMath.DEFAULT_ZOOM_INDEX))
	zoom_index = clampi(idx, 0, CameraMath.ZOOM_STEPS.size() - 1)
	target_zoom = CameraMath.ZOOM_STEPS[zoom_index]
	zoom = Vector2(target_zoom, target_zoom)
	var cx: float = float(state.get("x", home_center.x))
	var cy: float = float(state.get("y", home_center.y))
	position = CameraMath.clamp_and_snap(Vector2(cx, cy), view_logical_size(), world_size, target_zoom)
	_velocity = Vector2.ZERO
	_zoom_anchor_active = false


# ---------------- Intern ----------------

func _set_zoom_index(new_index: int, anchor_screen: Vector2) -> void:
	_anchor_screen = anchor_screen
	_anchor_world = world_at_screen(anchor_screen)
	_zoom_anchor_active = true
	zoom_index = clampi(new_index, 0, CameraMath.ZOOM_STEPS.size() - 1)
	target_zoom = CameraMath.ZOOM_STEPS[zoom_index]


func _clamp_now() -> void:
	var view: Vector2 = view_logical_size()
	position = CameraMath.clamp_and_snap(position, view, world_size, zoom.x)


func _process(delta: float) -> void:
	var view: Vector2 = view_logical_size()

	# Sanfte Trägheit nach dem Loslassen (nur wenn nicht gezogen/gepincht wird).
	_idle_time += delta
	if not _dragging and not _pinching and _idle_time > INERTIA_DELAY and _idle_time < 0.9:
		if _velocity.length() > INERTIA_MIN_SPEED:
			position += _velocity * delta
			_velocity *= exp(-INERTIA_DAMPING * delta)
		else:
			_velocity = Vector2.ZERO

	# Weicher Übergang zwischen den Zoomstufen; Ankerpunkt bleibt stehen, Ende exakt gerastet.
	if not is_equal_approx(zoom.x, target_zoom):
		var t: float = 1.0 - exp(-ZOOM_SPEED * delta)
		var new_zoom: float = lerpf(zoom.x, target_zoom, t)
		if absf(new_zoom - target_zoom) < 0.02:
			new_zoom = target_zoom
		zoom = Vector2(new_zoom, new_zoom)
		if _zoom_anchor_active:
			position = _anchor_world - (_anchor_screen - view * 0.5) / new_zoom
		if is_equal_approx(new_zoom, target_zoom):
			_zoom_anchor_active = false

	position = CameraMath.clamp_and_snap(position, view, world_size, zoom.x)
