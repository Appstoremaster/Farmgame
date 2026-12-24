extends Node
## Gemeinsame Steuerungslogik für Tastatur, Maus/Touch und virtuellen Joystick.
## Alle Plattformen (Browser, Android, Desktop) nutzen dieselben Eingaben.

signal interact_requested
signal save_requested
signal touch_detected

## Wird vom virtuellen Joystick gesetzt (Länge 0..1).
var joy_vector: Vector2 = Vector2.ZERO


func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		touch_detected.emit()
	elif event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_E or event.keycode == KEY_SPACE or event.keycode == KEY_ENTER:
			interact_requested.emit()
		elif event.keycode == KEY_F2:
			save_requested.emit()


func get_move_vector() -> Vector2:
	var v: Vector2 = joy_vector
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		v.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		v.x += 1.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		v.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		v.y += 1.0
	if v.length() > 1.0:
		v = v.normalized()
	return v
