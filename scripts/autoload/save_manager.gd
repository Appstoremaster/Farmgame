extends Node
## Versioniertes Speichersystem.
## Schreibt atomar (Temp-Datei + Umbenennen) als JSON unter user://.
## Auf Web liegt user:// in IndexedDB, auf Android im App-Datenordner.

const SAVE_VERSION: int = 2
const SAVE_PATH: String = "user://farm_save.json"
const TEMP_PATH: String = "user://farm_save.tmp"


func has_save() -> bool:
	return FileAccess.file_exists(SAVE_PATH)


func save_game(payload: Dictionary) -> bool:
	var data: Dictionary = payload.duplicate(true)
	data["save_version"] = SAVE_VERSION
	data["saved_at"] = Time.get_unix_time_from_system()
	var file: FileAccess = FileAccess.open(TEMP_PATH, FileAccess.WRITE)
	if file == null:
		push_error("Speichern fehlgeschlagen: %s" % error_string(FileAccess.get_open_error()))
		return false
	file.store_string(JSON.stringify(data, "\t"))
	file.close()
	var dir: DirAccess = DirAccess.open("user://")
	if dir == null:
		push_error("Speichern fehlgeschlagen: user:// nicht erreichbar")
		return false
	var err: int = dir.rename(TEMP_PATH.get_file(), SAVE_PATH.get_file())
	if err != OK:
		push_error("Speichern fehlgeschlagen: %s" % error_string(err))
		return false
	return true


func load_game() -> Dictionary:
	if not has_save():
		return {}
	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		return {}
	var text: String = file.get_as_text()
	file.close()
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("Spielstand ist beschädigt und wird ignoriert.")
		return {}
	return _migrate(parsed as Dictionary)


func delete_save() -> void:
	if has_save():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(SAVE_PATH))


## Migration alter Spielstände.
## v0 -> v1: erstes Schema.
## v1 -> v2: Die steuerbare Spielfigur entfällt. Alte Spielstände verlieren nur ihre Figurdaten;
## die Kamera startet mit der Standardansicht, sofern kein Kamerastand gespeichert ist.
func _migrate(data: Dictionary) -> Dictionary:
	var version: int = int(data.get("save_version", 0))
	if version < 1:
		data["version_migrated_from_0"] = true
		version = 1
	if version < 2:
		data.erase("player")
		data["version_migrated_from"] = version
		version = 2
	data["save_version"] = version
	return data
