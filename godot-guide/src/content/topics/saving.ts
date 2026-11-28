import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'saving',
  blurb: md`Everything that must survive quitting lives in the \`GameState\` autoload; \`SaveSystem\` turns it into JSON in \`user://saves/slot_N.json\` with a version number, a backup and a safe write. Settings go to a separate \`ConfigFile\`.`,
  keyIdeas: [
    {
      title: 'Save state, rebuild the rest',
      md: md`Save what cannot be rebuilt: gold, inventory (id → count), story flags, opened chests, party members (level, XP, HP, gear ids), room, position, playtime. Never save nodes, textures or resources; save ids and look them up on load. Scenes read \`GameState\` in \`_ready()\` and write it when something changes, so loading is "set GameState, then change scene".`,
    },
    {
      title: 'Stable ids for world objects',
      md: md`A chest, a herb or a breakable wall remembers its state under a persistent id: the room's scene file name plus the node's path, \`"village/Objects/Chest2"\` (\`Persist.id_for(node)\`). Renaming the node changes the id, so pin important ones with an exported \`persist_id\`.`,
    },
    {
      title: 'to_dict, from_dict, JSON',
      md: md`\`GameState.to_dict()\` returns plain types only: JSON has no \`Vector2\`, so write \`[x, y]\`. JSON has one number type, so ints come back as floats: wrap counts in \`int()\` in \`from_dict()\`. \`from_dict({})\` must give a valid new game, which makes \`new_game()\` free and old saves with missing keys safe.`,
    },
    {
      title: 'Never lose the only good copy',
      md: md`Write to \`slot.json.tmp\`, move the previous save to \`.bak\`, then rename the temp file into place. Reading tries the save, then the backup. A crash mid-write leaves either the old save or the new one, never half a file. Slot metadata (\`saved_at\`, room, playtime) goes in a \`"meta"\` key so the slot menu never touches \`GameState\`.`,
    },
    {
      title: 'Versions and migrations',
      md: md`Every save has \`"version"\`. \`SaveMigrations.migrate()\` upgrades one step at a time (\`_v1_to_v2\`, \`_v2_to_v3\`) and refuses saves newer than the build. Migrations are pure functions on Dictionaries, so tests can feed them old saves. Autosave to slot 0 on room change (at most once a minute) and at checkpoints, never during dialogue, a cutscene or a battle.`,
    },
  ],
  api: [
    { name: 'FileAccess.open(path, FileAccess.WRITE)', use: md`Open for writing; returns null on failure, read \`FileAccess.get_open_error()\`.` },
    { name: 'FileAccess.get_file_as_string()', use: md`Read a whole save file at once.` },
    { name: 'JSON.stringify(data, "\\t") / JSON.parse_string()', use: md`Readable JSON out; a \`Variant\` back, check \`is Dictionary\`.` },
    { name: 'DirAccess.make_dir_recursive_absolute()', use: md`Create \`user://saves\` before the first write.` },
    { name: 'DirAccess.rename_absolute() / remove_absolute()', use: md`The temp → save and save → backup moves.` },
    { name: 'ConfigFile', use: md`\`user://settings.cfg\`: \`set_value(section, key, v)\`, \`get_value(section, key, default)\`, \`save()\`, \`load()\`.` },
    { name: 'user://', use: md`The per-user data folder; \`res://\` is read-only in an exported game.` },
    { name: 'Dictionary.duplicate(true)', use: md`Deep copy nested party data so the save and the live state do not share arrays.` },
    { name: 'Time.get_datetime_string_from_system()', use: md`Timestamp for the slot menu.` },
    { name: 'OS.get_user_data_dir()', use: md`Where \`user://\` is on disk, to inspect save files while testing.` },
  ],
  numbers: [
    ['Save path', 'user://saves/slot_N.json'],
    ['Slots', '0 autosave, 1 to 3 manual'],
    ['Autosave interval', 'at most once per 60 s of play'],
    ['Settings file', 'user://settings.cfg'],
    ['Backup', 'slot_N.json.bak'],
    ['Playtime format', 'h:mm:ss'],
  ],
  snippets: [
    {
      title: 'A safe save and load',
      file: 'scripts/save_system.gd',
      code: gd`
class_name SaveSystem
extends RefCounted
## Writes GameState to user://saves/slot_N.json and reads it back.

const VERSION := 2
const DIR := "user://saves"


static func slot_path(slot: int) -> String:
    return "%s/slot_%d.json" % [DIR, slot]


static func save_slot(slot: int) -> Error:
    DirAccess.make_dir_recursive_absolute(DIR)
    var data := GameState.to_dict()
    data["version"] = VERSION
    data["meta"] = {"saved_at": Time.get_datetime_string_from_system(), "room": GameState.room, "playtime": GameState.playtime}
    return write_json(slot_path(slot), data)


## Temp file, keep the old save as .bak, then rename into place.
static func write_json(path: String, data: Dictionary) -> Error:
    var tmp := path + ".tmp"
    var file := FileAccess.open(tmp, FileAccess.WRITE)
    if file == null:
        return FileAccess.get_open_error()
    file.store_string(JSON.stringify(data, "\t"))
    file.close()
    if FileAccess.file_exists(path):
        var bak := path + ".bak"
        if FileAccess.file_exists(bak):
            DirAccess.remove_absolute(bak)
        DirAccess.rename_absolute(path, bak)
    return DirAccess.rename_absolute(tmp, path)


static func read_json(path: String) -> Dictionary:
    for candidate in [path, path + ".bak"]:
        if not FileAccess.file_exists(candidate):
            continue
        var parsed: Variant = JSON.parse_string(FileAccess.get_file_as_string(candidate))
        if parsed is Dictionary:
            return parsed
        push_warning("Save %s is damaged; trying the backup." % candidate)
    return {}


static func load_slot(slot: int) -> bool:
    var data := read_json(slot_path(slot))
    if data.is_empty():
        return false
    data = SaveMigrations.migrate(data)
    if data.is_empty():
        return false  # from a newer build
    GameState.from_dict(data)
    return true
`,
    },
    {
      title: 'Plain types in, real types out',
      file: 'scripts/autoload/game_state.gd',
      fragment: true,
      code: gd`
func to_dict() -> Dictionary:
    return {
        "gold": gold,
        "inventory": inventory.duplicate(),
        "flags": flags.duplicate(),
        "opened": opened.duplicate(),
        "party": party.duplicate(true),
        "room": room,
        "position": [player_position.x, player_position.y],  # JSON has no Vector2
        "playtime": playtime,
    }


func from_dict(d: Dictionary) -> void:
    gold = int(d.get("gold", 0))
    inventory = _int_values(d.get("inventory", {}))  # 3 came back as 3.0
    flags = _int_values(d.get("flags", {}))
    opened = d.get("opened", {}).duplicate()
    party = d.get("party", []).duplicate(true)
    room = d.get("room", "village")
    var p: Array = d.get("position", [160, 96])
    player_position = Vector2(p[0], p[1])
    playtime = float(d.get("playtime", 0.0))
`,
    },
  ],
  pitfalls: [
    md`\`JSON.stringify\` turns a \`Vector2\` into the string \`"(160, 96)"\`, which loads back as a String. Write \`[x, y]\` and rebuild the vector.`,
    md`A chest closes itself after loading: its id came from a node name that changed. Pin it with \`persist_id\`.`,
    md`Saving to \`res://\` works in the editor and fails in an exported game; always use \`user://\`.`,
    md`Autosave during a battle saves a half-finished fight; count busy events and save right after the last one ends.`,
    md`Loading straight into \`from_dict\` without \`migrate()\` breaks every save from an older build.`,
    md`Settings inside save slots reset volume when the player loads another slot; keep them in \`settings.cfg\`.`,
  ],
  lessons: ['r06-1', 'r06-2', 'r06-3', 'g04-3', 'r03-2'],
  figure: { type: 'rpg.save_inspector', mode: 'live' },
};
