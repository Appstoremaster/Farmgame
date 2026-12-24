class_name Prop
extends Node2D
## Datengetriebenes Weltobjekt: Sprite + optionale Kollision + Interaktion + Animation.
## Der Knotenursprung liegt an der Fussmitte des Objekts (wichtig für die Tiefensortierung).

var def: Dictionary = {}
var interact_text: String = ""
var interact_radius: float = 16.0
var solid: bool = true
var prop_type: String = ""

var _sprite: Sprite2D
var _frame_size: Vector2 = Vector2.ZERO
var _frames: int = 1
var _base_frame: int = 0
var _fps: float = 0.0
var _anim_time: float = 0.0
var _frame: int = 0


func setup(object_def: Dictionary) -> void:
	def = object_def
	prop_type = str(def.get("type", ""))
	solid = bool(def.get("solid", true))
	interact_text = str(def.get("interact", ""))
	interact_radius = float(def.get("interact_radius", 16.0))

	var tex: Texture2D = load(str(def["texture"]))
	if tex == null:
		push_error("Textur fehlt: %s" % str(def.get("texture", "?")))
		return
	_frame_size = Vector2(float(def["size"][0]), float(def["size"][1]))
	_frames = int(def.get("frames", 1))
	_base_frame = int(def.get("frame", 0))
	_fps = float(def.get("fps", 0.0))

	_sprite = Sprite2D.new()
	_sprite.texture = tex
	_sprite.centered = false
	_sprite.position = Vector2(-_frame_size.x * 0.5, -_frame_size.y)
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	if _frames > 1 or _base_frame > 0:
		_sprite.region_enabled = true
		_sprite.region_rect = Rect2(float(_base_frame) * _frame_size.x, 0.0, _frame_size.x, _frame_size.y)
	add_child(_sprite)

	if solid:
		var body: StaticBody2D = StaticBody2D.new()
		body.collision_layer = 1
		body.collision_mask = 0
		var shape: CollisionShape2D = CollisionShape2D.new()
		var rect: RectangleShape2D = RectangleShape2D.new()
		var c: Dictionary = def.get("collision", {"x": -6.0, "y": -8.0, "w": 12.0, "h": 10.0})
		var w: float = float(c["w"])
		var h: float = float(c["h"])
		rect.size = Vector2(w, h)
		shape.shape = rect
		shape.position = Vector2(float(c["x"]) + w * 0.5, float(c["y"]) + h * 0.5)
		body.add_child(shape)
		add_child(body)


func set_flipped(flip: bool) -> void:
	if _sprite != null:
		_sprite.flip_h = flip


func _process(delta: float) -> void:
	if _frames > 1 and _fps > 0.0 and _sprite != null:
		_anim_time += delta
		var frame: int = int(_anim_time * _fps) % _frames
		if frame != _frame:
			_frame = frame
			_sprite.region_rect = Rect2(float(_base_frame + frame) * _frame_size.x, 0.0, _frame_size.x, _frame_size.y)
