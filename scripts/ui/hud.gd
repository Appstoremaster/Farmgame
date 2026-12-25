class_name Hud
extends CanvasLayer
## Benutzeroberfläche: Ortsname, Hinweis, Toast (Objektinfo), Speichern und Zoomknöpfe.
## Die gesamte Bedienung läuft direkt auf der Farm (Ziehen, Pinch, Tippen).
## Alle Elemente liegen innerhalb der sicheren Bildschirmränder (Safe Area, z. B. Notch).

const COLOR_INK: Color = Color("#171326")
const COLOR_TEXT: Color = Color("#f7f1e3")
const COLOR_TEXT_DIM: Color = Color("#ccb48c")

const HINT_MOUSE: String = "Ziehen: Karte bewegen · Mausrad: Zoom · Klicken: auswählen · WASD: bewegen · R: zurück"
const HINT_TOUCH: String = "Mit einem Finger ziehen: Karte bewegen · Mit zwei Fingern: zoomen · Tippen: auswählen"

var _root: Control
var _location: Label
var _hint: Label
var _toast: Label
var _save_btn: Button
var _zoom_in_btn: Button
var _zoom_out_btn: Button
var _toast_time: float = 0.0
var _hint_time: float = 16.0
var _touch_device: bool = false


func _ready() -> void:
	_touch_device = OS.has_feature("mobile") or OS.has_feature("android") or OS.has_feature("ios") or DisplayServer.is_touchscreen_available()
	_build()
	_apply_safe_area()
	var vp: Viewport = get_viewport()
	if vp != null and not vp.size_changed.is_connected(_apply_safe_area):
		vp.size_changed.connect(_apply_safe_area)


func setup(world: FarmWorld) -> void:
	if _location != null and world != null:
		_location.text = world.map_name


func toast(text: String) -> void:
	if _toast == null:
		return
	_toast.text = text
	_toast.visible = true
	_toast.modulate.a = 1.0
	_toast_time = 3.2


func _process(delta: float) -> void:
	if _toast != null and _toast.visible:
		_toast_time -= delta
		if _toast_time < 0.4:
			_toast.modulate.a = clampf(_toast_time / 0.4, 0.0, 1.0)
		if _toast_time <= 0.0:
			_toast.visible = false
	if _hint != null and _hint.visible:
		_hint_time -= delta
		if _hint_time <= 0.0:
			_hint.visible = false


# ---------------- Sichere Bildschirmränder ----------------

## Rückt alle HUD-Elemente um die Safe-Area-Ränder ein (nur auf Mobilgeräten mit Notch/Statusleiste).
func _apply_safe_area() -> void:
	if _root == null:
		return
	var left: float = 0.0
	var top: float = 0.0
	var right: float = 0.0
	var bottom: float = 0.0
	if _touch_device and not OS.has_feature("web"):
		var view: Vector2 = get_viewport().get_visible_rect().size
		var win: Vector2i = DisplayServer.window_get_size()
		var safe: Rect2i = DisplayServer.get_display_safe_area()
		var pos: Vector2i = DisplayServer.window_get_position()
		if win.x > 0 and win.y > 0 and safe.size.x > 0 and safe.size.y > 0:
			var sx: float = view.x / float(win.x)
			var sy: float = view.y / float(win.y)
			left = maxf(0.0, float(safe.position.x - pos.x)) * sx
			top = maxf(0.0, float(safe.position.y - pos.y)) * sy
			right = maxf(0.0, float(pos.x + win.x - safe.end.x)) * sx
			bottom = maxf(0.0, float(pos.y + win.y - safe.end.y)) * sy
			# Nie mehr als ein Drittel des Bildes verdecken lassen.
			left = minf(left, view.x / 3.0)
			right = minf(right, view.x / 3.0)
			top = minf(top, view.y / 3.0)
			bottom = minf(bottom, view.y / 3.0)
	_root.offset_left = left
	_root.offset_top = top
	_root.offset_right = -right
	_root.offset_bottom = -bottom


# ---------------- Aufbau ----------------

func _panel_style(bg: String, border: String, alpha: float = 0.94) -> StyleBoxFlat:
	var s: StyleBoxFlat = StyleBoxFlat.new()
	s.bg_color = Color(bg)
	s.bg_color.a = alpha
	s.border_color = Color(border)
	s.set_border_width_all(1)
	s.set_corner_radius_all(3)
	s.content_margin_left = 6.0
	s.content_margin_right = 6.0
	s.content_margin_top = 2.0
	s.content_margin_bottom = 2.0
	return s


func _style_button(btn: Button) -> void:
	btn.focus_mode = Control.FOCUS_NONE
	btn.add_theme_font_size_override("font_size", 9)
	btn.add_theme_color_override("font_color", COLOR_TEXT)
	btn.add_theme_color_override("font_hover_color", COLOR_TEXT)
	btn.add_theme_color_override("font_pressed_color", COLOR_TEXT)
	btn.add_theme_color_override("font_focus_color", COLOR_TEXT)
	btn.add_theme_stylebox_override("normal", _panel_style("#2a2438", "#5a3f28"))
	btn.add_theme_stylebox_override("hover", _panel_style("#3b3350", "#a4784c"))
	btn.add_theme_stylebox_override("pressed", _panel_style("#171326", "#d97845"))
	btn.add_theme_stylebox_override("focus", _panel_style("#2a2438", "#5a3f28"))


func _style_label(label: Label, font_size: int, color: Color = COLOR_TEXT) -> void:
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", color)
	label.add_theme_color_override("font_outline_color", COLOR_INK)
	label.add_theme_constant_override("outline_size", 4)


func _make_button(node_name: String, text: String, parent: Control) -> Button:
	var btn: Button = Button.new()
	btn.name = node_name
	btn.text = text
	_style_button(btn)
	parent.add_child(btn)
	return btn


func _build() -> void:
	# Root liegt innerhalb der Safe Area; alle Elemente ankern darin.
	_root = Control.new()
	_root.name = "Root"
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)

	_location = Label.new()
	_location.name = "Location"
	_location.position = Vector2(7.0, 4.0)
	_location.text = "Farm"
	_style_label(_location, 10)
	_root.add_child(_location)

	_hint = Label.new()
	_hint.name = "Hint"
	_hint.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_hint.offset_left = 8.0
	_hint.offset_top = -18.0
	_hint.offset_right = 470.0
	_hint.offset_bottom = -4.0
	_hint.text = HINT_TOUCH if _touch_device else HINT_MOUSE
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_style_label(_hint, 8, COLOR_TEXT_DIM)
	_root.add_child(_hint)

	_toast = Label.new()
	_toast.name = "Toast"
	_toast.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_toast.offset_left = -165.0
	_toast.offset_right = 165.0
	_toast.offset_top = 26.0
	_toast.offset_bottom = 46.0
	_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_toast.clip_text = false
	_toast.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_toast.add_theme_stylebox_override("normal", _panel_style("#171326", "#a4784c", 0.92))
	_style_label(_toast, 9)
	_toast.visible = false
	_root.add_child(_toast)

	_save_btn = _make_button("SaveButton", "Speichern", _root)
	_save_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_save_btn.offset_left = -74.0
	_save_btn.offset_right = -6.0
	_save_btn.offset_top = 4.0
	_save_btn.offset_bottom = 22.0
	_save_btn.pressed.connect(func() -> void: Controls.save_requested.emit())

	# Zoomknöpfe (unten rechts): dieselben Stufen wie Mausrad/Pinch, auch mit Maus/Tastatur nutzbar.
	_zoom_out_btn = _make_button("ZoomOutButton", "−", _root)
	_zoom_out_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_zoom_out_btn.offset_left = -58.0
	_zoom_out_btn.offset_right = -34.0
	_zoom_out_btn.offset_top = -28.0
	_zoom_out_btn.offset_bottom = -4.0
	_zoom_out_btn.add_theme_font_size_override("font_size", 11)
	_zoom_out_btn.pressed.connect(func() -> void: Controls.zoom_button.emit(-1))

	_zoom_in_btn = _make_button("ZoomInButton", "+", _root)
	_zoom_in_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_zoom_in_btn.offset_left = -32.0
	_zoom_in_btn.offset_right = -8.0
	_zoom_in_btn.offset_top = -28.0
	_zoom_in_btn.offset_bottom = -4.0
	_zoom_in_btn.add_theme_font_size_override("font_size", 11)
	_zoom_in_btn.pressed.connect(func() -> void: Controls.zoom_button.emit(1))
