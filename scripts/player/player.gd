class_name Player
extends CharacterBody2D
## Spielfigur mit 4 Blickrichtungen, Lauf- und Idle-Animation.
## Eingaben: Tastatur, virtueller Joystick (Controls.get_move_vector) oder Klick/Tipp-Ziel.
## Der Knotenursprung liegt zwischen den Füssen.

const SPEED: float = 64.0
const SPRITE_W: int = 16
const SPRITE_H: int = 24
const DIRECTIONS: Array[String] = ["down", "up", "left", "right"]
const DIR_ROW: Dictionary = {"down": 0, "up": 1, "left": 2, "right": 3}
const ANIM_FPS: float = 8.0
const WALK_FRAMES: Array[int] = [0, 1, 0, 2]  # idle, Schritt A, idle, Schritt B

var facing: String = "down"
var move_target: Vector2 = Vector2.INF

var _sprite: AnimatedSprite2D
var _shadow: Sprite2D
var _walking: bool = false
var _speed_scale: float = 0.0


func _ready() -> void:
	add_to_group("player")
	collision_layer = 2
	collision_mask = 1
	_build_shape()
	_build_shadow()
	_build_sprite()
	_show_idle()


func _build_shape() -> void:
	var shape: CollisionShape2D = CollisionShape2D.new()
	var rect: RectangleShape2D = RectangleShape2D.new()
	rect.size = Vector2(10.0, 8.0)
	shape.shape = rect
	shape.position = Vector2(0.0, -4.0)
	add_child(shape)


func _build_shadow() -> void:
	_shadow = Sprite2D.new()
	_shadow.texture = load("res://assets/fx/shadow.png")
	_shadow.centered = false
	_shadow.position = Vector2(-8.0, -6.0)
	_shadow.z_index = -1
	add_child(_shadow)


func _build_sprite() -> void:
	var tex: Texture2D = load("res://assets/characters/player.png")
	if tex == null:
		push_error("Spieler-Textur fehlt")
		return
	var frames: SpriteFrames = SpriteFrames.new()
	frames.remove_animation("default")
	for dir: String in DIRECTIONS:
		frames.add_animation(dir)
		frames.set_animation_speed(dir, ANIM_FPS)
		frames.set_animation_loop(dir, true)
		var row: int = int(DIR_ROW[dir])
		for col: int in WALK_FRAMES:
			var atlas: AtlasTexture = AtlasTexture.new()
			atlas.atlas = tex
			atlas.region = Rect2(float(col * SPRITE_W), float(row * SPRITE_H), float(SPRITE_W), float(SPRITE_H))
			frames.add_frame(dir, atlas)
	_sprite = AnimatedSprite2D.new()
	_sprite.sprite_frames = frames
	_sprite.centered = false
	_sprite.position = Vector2(-SPRITE_W * 0.5, -SPRITE_H)
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(_sprite)


func _show_idle() -> void:
	if _sprite == null:
		return
	_walking = false
	_sprite.stop()
	_sprite.animation = facing
	_sprite.frame = 0
	_sprite.set_frame_and_progress(0, 0.0)


func _show_walk() -> void:
	if _sprite == null:
		return
	_walking = true
	_sprite.play(facing)


func _unhandled_input(event: InputEvent) -> void:
	# Klick oder Tipp auf die Welt setzt ein Laufziel.
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		move_target = get_global_mouse_position()
	elif event is InputEventScreenTouch and event.pressed:
		move_target = get_canvas_transform().affine_inverse() * (event as InputEventScreenTouch).position


func _physics_process(delta: float) -> void:
	var move_input: Vector2 = Controls.get_move_vector()
	if move_input.length() > 0.1:
		move_target = Vector2.INF

	var direction: Vector2 = move_input
	if direction == Vector2.ZERO and move_target != Vector2.INF:
		var to_target: Vector2 = move_target - global_position
		var dist: float = to_target.length()
		if dist < 3.0:
			move_target = Vector2.INF
		else:
			direction = to_target.normalized() * clampf(dist / 10.0, 0.35, 1.0)

	if direction.length() > 0.05:
		var strength: float = clampf(direction.length(), 0.0, 1.0)
		velocity = direction.normalized() * SPEED * strength
		_update_facing(direction)
		if not _walking or _sprite.animation != facing:
			_show_walk()
	else:
		velocity = Vector2.ZERO
		if _walking:
			_show_idle()

	move_and_slide()

	# Klick-Ziel abbrechen, wenn ein Hindernis im Weg ist.
	if move_target != Vector2.INF and get_slide_collision_count() > 0:
		move_target = Vector2.INF


func _update_facing(direction: Vector2) -> void:
	var new_facing: String = facing
	if absf(direction.x) > absf(direction.y):
		new_facing = "right" if direction.x > 0.0 else "left"
	else:
		new_facing = "down" if direction.y > 0.0 else "up"
	facing = new_facing


func get_state() -> Dictionary:
	return {"x": global_position.x, "y": global_position.y, "facing": facing}


func apply_state(state: Dictionary) -> void:
	if state.has("x") and state.has("y"):
		global_position = Vector2(float(state["x"]), float(state["y"]))
	var f: String = str(state.get("facing", "down"))
	if DIRECTIONS.has(f):
		facing = f
		_show_idle()
