class_name Hud
extends CanvasLayer
## Benutzeroberfläche: Ortsname, Hinweis, Toast, Speichern-Knopf und Touch-Steuerung.
## Die Touch-Steuerung erscheint auf Mobilgeräten automatisch oder über den "Touch"-Knopf.

const JOY_CENTER: Vector2 = Vector2(32.0, 32.0)
const JOY_RADIUS: float = 20.0
const JOY_KNOB_HOME: Vector2 = Vector2(20.0, 20.0)
const JOY_KNOB_SIZE: float = 24.0

const COLOR_INK: Color = Color("#171326")
const COLOR_INK_SOFT: Color = Color("#2a2438")
const COLOR_WOOD: Color = Color("#a4784c")
const COLOR_WOOD_DARK: Color = Color("#5a3f28")
const COLOR_TEXT: Color = Color("#f7f1e3")
const COLOR_TEXT_DIM: Color = Color("#ccb48c")

var _player: Player
var _world: FarmWorld
var _location: Label
var _hint: Label
var _toast: Label
var _toast_time: float = 0.0
var _hint_time: float = 10.0
var _touch_root: Control
var _joy_area: Control
var _joy_knob: TextureRect
var _touch_btn: Button
var _joy_active: bool = false


func _ready() -> void:
	_build()
	Controls.touch_detected.connect(_on_touch_detected)
	if OS.has_feature("mobile") or DisplayServer.is_touchscreen_available():
		_set_touch_enabled(true)
		_hint.visible = false


func setup(player: Player, world: FarmWorld) -> void:
	_player = player
	_world = world
	if _location != null and world != null:
		_location.text = world.map_name


func toast(text: String) -> void:
	if _toast == null:
		return
	_toast.text = text
	_toast.visible = true
	_toast.modulate.a = 1.0
	_toast_time = 2.6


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


func _build() -> void:
	var root: Control = Control.new()
	root.name = "Root"
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	_location = Label.new()
	_location.name = "Location"
	_location.position = Vector2(8.0, 6.0)
	_location.text = "Farm"
	_style_label(_location, 10)
	root.add_child(_location)

	_hint = Label.new()
	_hint.name = "Hint"
	_hint.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_hint.offset_left = 8.0
	_hint.offset_top = -18.0
	_hint.offset_right = 440.0
	_hint.offset_bottom = -4.0
	_hint.text = "WASD / Pfeile: laufen · E: interagieren · Klick: laufen · F2: speichern"
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_style_label(_hint, 8, COLOR_TEXT_DIM)
	root.add_child(_hint)

	_toast = Label.new()
	_toast.name = "Toast"
	_toast.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_toast.offset_left = -130.0
	_toast.offset_right = 130.0
	_toast.offset_top = 30.0
	_toast.offset_bottom = 50.0
	_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_toast.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_toast.add_theme_stylebox_override("normal", _panel_style("#171326", "#a4784c", 0.92))
	_style_label(_toast, 9)
	_toast.visible = false
	root.add_child(_toast)

	var save_btn: Button = Button.new()
	save_btn.name = "SaveButton"
	save_btn.text = "Speichern"
	save_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	save_btn.offset_left = -74.0
	save_btn.offset_right = -6.0
	save_btn.offset_top = 5.0
	save_btn.offset_bottom = 23.0
	_style_button(save_btn)
	save_btn.pressed.connect(func() -> void: Controls.save_requested.emit())
	root.add_child(save_btn)

	_touch_btn = Button.new()
	_touch_btn.name = "TouchToggle"
	_touch_btn.text = "Touch"
	_touch_btn.toggle_mode = true
	_touch_btn.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	_touch_btn.offset_left = -118.0
	_touch_btn.offset_right = -78.0
	_touch_btn.offset_top = 5.0
	_touch_btn.offset_bottom = 23.0
	_style_button(_touch_btn)
	_touch_btn.toggled.connect(_set_touch_enabled)
	root.add_child(_touch_btn)

	_build_touch_controls(root)


func _build_touch_controls(root: Control) -> void:
	_touch_root = Control.new()
	_touch_root.name = "TouchControls"
	_touch_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_touch_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_touch_root.visible = false
	root.add_child(_touch_root)

	_joy_area = Control.new()
	_joy_area.name = "Joystick"
	_joy_area.mouse_filter = Control.MOUSE_FILTER_STOP
	_joy_area.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	_joy_area.offset_left = 8.0
	_joy_area.offset_top = -72.0
	_joy_area.offset_right = 72.0
	_joy_area.offset_bottom = -8.0
	_joy_area.gui_input.connect(_on_joy_input)
	_touch_root.add_child(_joy_area)

	var joy_base: TextureRect = TextureRect.new()
	joy_base.texture = load("res://assets/ui/joystick_base.png")
	joy_base.position = Vector2(8.0, 8.0)
	joy_base.size = Vector2(48.0, 48.0)
	joy_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_joy_area.add_child(joy_base)

	_joy_knob = TextureRect.new()
	_joy_knob.texture = load("res://assets/ui/joystick_knob.png")
	_joy_knob.position = JOY_KNOB_HOME
	_joy_knob.size = Vector2(JOY_KNOB_SIZE, JOY_KNOB_SIZE)
	_joy_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_joy_area.add_child(_joy_knob)

	var interact_btn: TextureButton = TextureButton.new()
	interact_btn.name = "InteractButton"
	interact_btn.texture_normal = load("res://assets/ui/button_interact.png")
	interact_btn.ignore_texture_size = true
	interact_btn.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	interact_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	interact_btn.offset_left = -62.0
	interact_btn.offset_top = -72.0
	interact_btn.offset_right = -18.0
	interact_btn.offset_bottom = -28.0
	interact_btn.focus_mode = Control.FOCUS_NONE
	interact_btn.pressed.connect(func() -> void: Controls.interact_requested.emit())
	_touch_root.add_child(interact_btn)


# ---------------- Touch-Steuerung ----------------

func _on_touch_detected() -> void:
	if _touch_root != null and not _touch_root.visible:
		_set_touch_enabled(true)
		_hint.visible = false


func _set_touch_enabled(enabled: bool) -> void:
	if _touch_root == null:
		return
	_touch_root.visible = enabled
	if _touch_btn != null and _touch_btn.button_pressed != enabled:
		_touch_btn.set_pressed_no_signal(enabled)
	if not enabled:
		_reset_joy()
	if enabled:
		_hint.visible = false


func _on_joy_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		var st: InputEventScreenTouch = event as InputEventScreenTouch
		_joy_active = st.pressed
		if _joy_active:
			_update_joy(st.position)
		else:
			_reset_joy()
	elif event is InputEventScreenDrag:
		_joy_active = true
		_update_joy((event as InputEventScreenDrag).position)
	elif event is InputEventMouseButton:
		var mb: InputEventMouseButton = event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT:
			_joy_active = mb.pressed
			if _joy_active:
				_update_joy(mb.position)
			else:
				_reset_joy()
	elif event is InputEventMouseMotion and _joy_active:
		_update_joy((event as InputEventMouseMotion).position)


func _update_joy(local_pos: Vector2) -> void:
	var v: Vector2 = local_pos - JOY_CENTER
	if v.length() > JOY_RADIUS:
		v = v.normalized() * JOY_RADIUS
	Controls.joy_vector = v / JOY_RADIUS
	_joy_knob.position = JOY_CENTER + v - Vector2(JOY_KNOB_SIZE, JOY_KNOB_SIZE) * 0.5


func _reset_joy() -> void:
	_joy_active = false
	Controls.joy_vector = Vector2.ZERO
	if _joy_knob != null:
		_joy_knob.position = JOY_KNOB_HOME
