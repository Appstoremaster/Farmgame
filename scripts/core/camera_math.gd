class_name CameraMath
extends RefCounted
## Reine Rechenlogik der Kamera (ohne Knoten, headless testbar).
## Pixelgenaue Zoomstufen: 0.5 (Überblick), 1.0 (Standard), 2.0 (Detail).
## In allen Stufen ist das Verhältnis zwischen Weltpixeln und logischen Pixeln ganzzahlig
## (2:1, 1:1, 1:2) – dadurch bleibt die Pixel-Art bei jedem Zoom scharf und flimmerfrei.

const ZOOM_STEPS: Array[float] = [0.5, 1.0, 2.0]
const DEFAULT_ZOOM_INDEX: int = 1


## Sichtbare Weltgröße in Weltpixeln bei gegebener logischer Ansichtsgröße und Zoomstufe.
static func visible_world_size(view_logical: Vector2, zoom: float) -> Vector2:
	return view_logical / zoom


## Begrenzt den Kameramittelpunkt so, dass die Karte nie über den Rand hinaus sichtbar wird.
## Ist die Karte in einer Achse kleiner als das Sichtfeld, bleibt die Kamera mittig.
static func clamp_center(center: Vector2, view_logical: Vector2, world_size: Vector2, zoom: float) -> Vector2:
	var half: Vector2 = visible_world_size(view_logical, zoom) * 0.5
	var result: Vector2 = center
	for axis: int in [0, 1]:
		var lo: float = half[axis]
		var hi: float = world_size[axis] - half[axis]
		if hi < lo:
			result[axis] = world_size[axis] * 0.5
		else:
			result[axis] = clampf(center[axis], lo, hi)
	return result


## Richtet den Kameramittelpunkt so aus, dass Weltpixel auf ganzen logischen Pixeln landen.
## Bedingung: (Weltpixel - Zentrum) * Zoom + Ansicht/2 ist ganzzahlig.
static func snap_center(center: Vector2, view_logical: Vector2, zoom: float) -> Vector2:
	var half_view: Vector2 = view_logical * 0.5
	var snapped: Vector2 = center
	snapped.x = (roundf(center.x * zoom - half_view.x) + half_view.x) / zoom
	snapped.y = (roundf(center.y * zoom - half_view.y) + half_view.y) / zoom
	return snapped


static func clamp_and_snap(center: Vector2, view_logical: Vector2, world_size: Vector2, zoom: float) -> Vector2:
	return snap_center(clamp_center(center, view_logical, world_size, zoom), view_logical, zoom)


## Bildschirmposition (logische Pixel) -> Weltposition.
static func screen_to_world(screen_pos: Vector2, center: Vector2, view_logical: Vector2, zoom: float) -> Vector2:
	return center + (screen_pos - view_logical * 0.5) / zoom


## Weltposition -> Bildschirmposition (logische Pixel).
static func world_to_screen(world_pos: Vector2, center: Vector2, view_logical: Vector2, zoom: float) -> Vector2:
	return (world_pos - center) * zoom + view_logical * 0.5


## Zieht man den Finger um screen_delta, bewegt sich die Karte mit: Kamera gegenläufig um delta / zoom.
static func pan_to_world_delta(screen_delta: Vector2, zoom: float) -> Vector2:
	return -screen_delta / zoom


## Nächster Zoomstufen-Index (direction: -1 hineinzoomen? nein: -1 = heraus, +1 = hinein).
static func step_zoom_index(current_index: int, direction: int) -> int:
	return clampi(current_index + direction, 0, ZOOM_STEPS.size() - 1)


## Ordnet einen (evtl. alten oder ungültigen) Zoomwert der nächsten erlaubten Stufe zu.
static func nearest_zoom_index(zoom_value: float) -> int:
	var best: int = DEFAULT_ZOOM_INDEX
	var best_dist: float = INF
	for i in ZOOM_STEPS.size():
		var d: float = absf(ZOOM_STEPS[i] - zoom_value)
		if d < best_dist:
			best_dist = d
			best = i
	return best


## Pixelgenaue Skalierung prüfen: 2 Weltpixel pro logischem Pixel (0.5), 1:1 (1.0) oder 2 logische pro Weltpixel (2.0).
static func is_pixel_perfect_zoom(zoom_value: float) -> bool:
	for step: float in ZOOM_STEPS:
		if absf(step - zoom_value) < 0.0001:
			return true
	return false
