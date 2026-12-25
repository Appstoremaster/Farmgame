extends Node
## Übersetzt Roh-Eingaben (Touch, Maus, Tastatur) in klare Absichten für Kamera und Auswahl.
## Alle Plattformen (Browser, Android, Desktop) nutzen dieselben Regeln:
## - 1 Finger / linke Maustaste ziehen  -> pan_gesture (Kamera verschieben)
## - 2 Finger (Pinch)                   -> pinch_started / pinch_gesture / pinch_ended (Zoom)
## - Mausrad, +/-, HUD-Zoomknöpfe       -> zoom_requested
## - kurzes Tippen / Klicken ohne Ziehen -> tap_gesture (Objekt auswählen)
## - WASD / Pfeiltasten                 -> key_pan, R/Pos1 -> reset_view_requested, F2 -> speichern
## Eine Geste ist entweder Ziehen ODER Tippen: wer den Finger über TAP_SLOP bewegt, löst kein Tippen aus.
## Eingaben auf HUD-Knöpfen verbraucht Godot vorher; sie erreichen diese Klasse nicht.

signal pan_gesture(delta_screen: Vector2)
signal pan_ended
signal pinch_started
signal pinch_gesture(mid_screen: Vector2, factor: float, mid_delta: Vector2)
signal pinch_ended
signal tap_gesture(screen_pos: Vector2)
signal zoom_requested(direction: int, anchor_screen: Vector2)
signal zoom_button(direction: int)
signal key_pan(direction: Vector2, delta: float)
signal reset_view_requested
signal save_requested

enum Gesture { NONE, UNDECIDED, PAN, PINCH }

## Ab dieser Bewegung (logische Pixel) gilt ein Tippen als Ziehen.
const TAP_SLOP: float = 8.0
## Länger als das darf ein Tippen/Klicken nicht dauern.
const TAP_MAX_TIME: float = 0.5

var _gesture: int = Gesture.NONE
var _touches: Dictionary = {}       # Finger-ID -> aktuelle Position (logische Pixel)
var _prev_pos: Dictionary = {}      # Finger-ID -> letzte Position
var _press_pos: Vector2 = Vector2.ZERO
var _press_time: float = 0.0
var _pinch_prev_dist: float = 0.0
var _pinch_prev_mid: Vector2 = Vector2.ZERO

var _mouse_down: bool = false
var _mouse_dragging: bool = false
var _mouse_press_pos: Vector2 = Vector2.ZERO
var _mouse_prev_pos: Vector2 = Vector2.ZERO
var _mouse_press_time: float = 0.0


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		_on_touch(event as InputEventScreenTouch)
	elif event is InputEventScreenDrag:
		_on_touch_drag(event as InputEventScreenDrag)
	elif event is InputEventMouseButton:
		_on_mouse_button(event as InputEventMouseButton)
	elif event is InputEventMouseMotion:
		_on_mouse_motion(event as InputEventMouseMotion)
	elif event is InputEventKey:
		_on_key(event as InputEventKey)


func _process(delta: float) -> void:
	# Sicherheitsnetz: Maustaste wurde außerhalb des Fensters losgelassen.
	if _mouse_down and not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_finish_mouse()
	# Tastatur: Kamera mit WASD oder Pfeiltasten verschieben.
	var v: Vector2 = Vector2.ZERO
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		v.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		v.x += 1.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		v.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		v.y += 1.0
	if v != Vector2.ZERO:
		key_pan.emit(v, delta)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_WINDOW_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		_cancel_all()


# ---------------- Touch ----------------

func _on_touch(e: InputEventScreenTouch) -> void:
	if e.pressed:
		_touches[e.index] = e.position
		_prev_pos[e.index] = e.position
		if _touches.size() == 1:
			_gesture = Gesture.UNDECIDED
			_press_pos = e.position
			_press_time = _now()
		elif _touches.size() == 2:
			_gesture = Gesture.PINCH
			_begin_pinch()
		# 3. und weitere Finger werden ignoriert.
		return

	_touches.erase(e.index)
	_prev_pos.erase(e.index)
	match _gesture:
		Gesture.UNDECIDED:
			if _touches.is_empty():
				if e.position.distance_to(_press_pos) <= TAP_SLOP and (_now() - _press_time) <= TAP_MAX_TIME:
					tap_gesture.emit(e.position)
				_gesture = Gesture.NONE
		Gesture.PAN:
			if _touches.is_empty():
				_gesture = Gesture.NONE
				pan_ended.emit()
		Gesture.PINCH:
			if _touches.size() < 2:
				_gesture = Gesture.NONE
				pinch_ended.emit()


func _on_touch_drag(e: InputEventScreenDrag) -> void:
	if not _touches.has(e.index):
		return
	var prev: Vector2 = _prev_pos.get(e.index, e.position)
	_touches[e.index] = e.position
	_prev_pos[e.index] = e.position
	match _gesture:
		Gesture.UNDECIDED:
			if e.position.distance_to(_press_pos) > TAP_SLOP:
				_gesture = Gesture.PAN
				pan_gesture.emit(e.position - _press_pos)
		Gesture.PAN:
			pan_gesture.emit(e.position - prev)
		Gesture.PINCH:
			_update_pinch()


func _begin_pinch() -> void:
	var ids: Array = _touches.keys()
	var a: Vector2 = _touches[ids[0]]
	var b: Vector2 = _touches[ids[1]]
	_pinch_prev_dist = maxf(a.distance_to(b), 0.001)
	_pinch_prev_mid = (a + b) * 0.5
	pinch_started.emit()


func _update_pinch() -> void:
	var ids: Array = _touches.keys()
	if ids.size() < 2:
		return
	var a: Vector2 = _touches[ids[0]]
	var b: Vector2 = _touches[ids[1]]
	var dist: float = maxf(a.distance_to(b), 0.001)
	var mid: Vector2 = (a + b) * 0.5
	var factor: float = dist / _pinch_prev_dist
	var mid_delta: Vector2 = mid - _pinch_prev_mid
	_pinch_prev_dist = dist
	_pinch_prev_mid = mid
	pinch_gesture.emit(mid, factor, mid_delta)


# ---------------- Maus ----------------

func _on_mouse_button(e: InputEventMouseButton) -> void:
	if e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed:
			_mouse_down = true
			_mouse_dragging = false
			_mouse_press_pos = e.position
			_mouse_prev_pos = e.position
			_mouse_press_time = _now()
		else:
			_finish_mouse(e.position)
	elif e.pressed and (e.button_index == MOUSE_BUTTON_WHEEL_UP or e.button_index == MOUSE_BUTTON_WHEEL_DOWN):
		var dir: int = 1 if e.button_index == MOUSE_BUTTON_WHEEL_UP else -1
		zoom_requested.emit(dir, e.position)


func _on_mouse_motion(e: InputEventMouseMotion) -> void:
	if not _mouse_down:
		return
	if not _mouse_dragging:
		if e.position.distance_to(_mouse_press_pos) > TAP_SLOP:
			_mouse_dragging = true
			_mouse_prev_pos = _mouse_press_pos
			pan_gesture.emit(e.position - _mouse_press_pos)
			_mouse_prev_pos = e.position
		return
	pan_gesture.emit(e.position - _mouse_prev_pos)
	_mouse_prev_pos = e.position


func _finish_mouse(release_pos: Vector2 = Vector2.INF) -> void:
	if _mouse_dragging:
		pan_ended.emit()
	elif _mouse_down:
		var pos: Vector2 = release_pos if release_pos != Vector2.INF else _mouse_prev_pos
		if pos.distance_to(_mouse_press_pos) <= TAP_SLOP and (_now() - _mouse_press_time) <= TAP_MAX_TIME:
			tap_gesture.emit(pos)
	_mouse_down = false
	_mouse_dragging = false


# ---------------- Tastatur ----------------

func _on_key(e: InputEventKey) -> void:
	if not e.pressed or e.echo:
		return
	match e.keycode:
		KEY_F2:
			save_requested.emit()
		KEY_EQUAL, KEY_PLUS, KEY_KP_ADD:
			zoom_requested.emit(1, _screen_center())
		KEY_MINUS, KEY_KP_SUBTRACT:
			zoom_requested.emit(-1, _screen_center())
		KEY_HOME, KEY_R:
			reset_view_requested.emit()


func _screen_center() -> Vector2:
	var vp: Viewport = get_viewport()
	if vp == null:
		return Vector2(240.0, 135.0)
	return vp.get_visible_rect().size * 0.5


func _cancel_all() -> void:
	if _gesture == Gesture.PINCH:
		pinch_ended.emit()
	elif _gesture == Gesture.PAN:
		pan_ended.emit()
	_gesture = Gesture.NONE
	_touches.clear()
	_prev_pos.clear()
	_mouse_down = false
	_mouse_dragging = false


func _now() -> float:
	return Time.get_ticks_msec() / 1000.0
