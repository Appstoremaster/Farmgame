class_name SelectionMarker
extends Node2D
## Zeichnet vier pixelgenaue Auswahl-Ecken um das ausgewählte Objekt.
## Liegt im Objekt-Layer, wird aber über alle Y-sortierten Objekte gezeichnet (z_index 60).

const CORNER: int = 8
const TEX_PATH: String = "res://assets/fx/select_corner.png"

var _tex: Texture2D
var _rect: Rect2 = Rect2()
var _active: bool = false


func _ready() -> void:
	_tex = load(TEX_PATH)
	z_index = 60
	visible = false
	set_process(false)


## Rahmen um das Objekt (Weltkoordinaten), 3 Pixel Abstand.
func show_for(prop: Prop) -> void:
	if prop == null:
		clear()
		return
	_rect = prop.get_bounds_rect().grow(3.0)
	_active = true
	visible = true
	queue_redraw()


func clear() -> void:
	_active = false
	visible = false


func _draw() -> void:
	if not _active or _tex == null:
		return
	var s: float = float(CORNER)
	# Spritesheet 32x8: Frame 0 = oben-links, 1 = oben-rechts, 2 = unten-links, 3 = unten-rechts.
	draw_texture_rect_region(_tex, Rect2(_rect.position, Vector2(s, s)), Rect2(0.0, 0.0, s, s))
	draw_texture_rect_region(_tex, Rect2(Vector2(_rect.end.x - s, _rect.position.y), Vector2(s, s)), Rect2(s, 0.0, s, s))
	draw_texture_rect_region(_tex, Rect2(Vector2(_rect.position.x, _rect.end.y - s), Vector2(s, s)), Rect2(s * 2.0, 0.0, s, s))
	draw_texture_rect_region(_tex, Rect2(Vector2(_rect.end.x - s, _rect.end.y - s), Vector2(s, s)), Rect2(s * 3.0, 0.0, s, s))
