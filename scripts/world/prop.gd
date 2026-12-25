class_name Prop
extends Node2D
## Datengetriebenes Weltobjekt: Sprite + optionale Kollision + Auswahl + Animation.
## Der Knotenursprung liegt an der Fussmitte des Objekts (wichtig für die Tiefensortierung).
## Auswahl: Ein Tipp zählt nur, wenn der getippte Punkt auf einem sichtbaren Pixel des Sprites liegt.

static var _image_cache: Dictionary = {}

var def: Dictionary = {}
var interact_text: String = ""
var label: String = ""
var selectable: bool = true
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
	selectable = bool(def.get("selectable", true))
	interact_text = str(def.get("interact", ""))
	label = str(def.get("label", prop_type))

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


## Rechteck des Sprites in Weltkoordinaten (für Auswahlrahmen).
func get_bounds_rect() -> Rect2:
	return Rect2(global_position + Vector2(-_frame_size.x * 0.5, -_frame_size.y), _frame_size)


## Trifft ein Tipp bei world_pos dieses Objekt? Prüft die sichtbaren Pixel (Alpha > 0).
func contains_point(world_pos: Vector2) -> bool:
	if not selectable or _sprite == null:
		return false
	var local: Vector2 = world_pos - global_position
	var half_w: float = _frame_size.x * 0.5
	if local.x < -half_w or local.x >= half_w or local.y < -_frame_size.y or local.y >= 0.0:
		return false
	var px: int = int(floor(local.x + half_w))
	var py: int = int(floor(local.y + _frame_size.y))
	if _sprite.flip_h:
		px = int(_frame_size.x) - 1 - px
	var img: Image = _frame_image()
	if img == null:
		return true
	var fx: int = int(_sprite.region_rect.position.x) if _sprite.region_enabled else 0
	var fy: int = int(_sprite.region_rect.position.y) if _sprite.region_enabled else 0
	var tx: int = fx + px
	var ty: int = fy + py
	if tx < 0 or ty < 0 or tx >= img.get_width() or ty >= img.get_height():
		return false
	return img.get_pixel(tx, ty).a > 0.0


func _frame_image() -> Image:
	if _sprite == null or _sprite.texture == null:
		return null
	var key: String = str(def.get("texture", ""))
	if not _image_cache.has(key):
		_image_cache[key] = _sprite.texture.get_image()
	return _image_cache[key] as Image


func _process(delta: float) -> void:
	if _frames > 1 and _fps > 0.0 and _sprite != null:
		_anim_time += delta
		var frame: int = int(_anim_time * _fps) % _frames
		if frame != _frame:
			_frame = frame
			_sprite.region_rect = Rect2(float(_base_frame + frame) * _frame_size.x, 0.0, _frame_size.x, _frame_size.y)
