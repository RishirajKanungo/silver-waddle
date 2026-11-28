import { md, gd } from '../types';
import type { Topic } from '../topics';

const ENEMY_DATA = gd`
class_name EnemyData
extends Resource
## Everything that is the same for every enemy of one kind. One .tres per kind in
## resources/enemies/. Run-time state (current HP, position, target) lives on the node.

@export var display_name := ""
@export_group("Stats")
@export_range(1, 9999) var max_hp := 10
@export_range(0, 999) var attack := 5
@export_range(0, 999) var defense := 0
## Walking speed in pixels per second.
@export_range(0.0, 300.0, 5.0) var speed := 40.0
@export var weakness: Element.Type = Element.Type.NONE
@export var stagger_max := 100
@export_group("Rewards")
@export var xp_reward := 0
@export var gold_reward := 0
@export var drop_item: ItemData
@export_range(0.0, 1.0, 0.05) var drop_chance := 0.0
@export_group("Look")
@export var sprite_frames: SpriteFrames
`;

const SLIME = gd`
class_name Slime
extends CharacterBody2D
## Definition in the resource, state on the node: every slime shares one EnemyData.

@export var data: EnemyData

var hp := 0


func _ready() -> void:
    assert(data != null, "%s needs an EnemyData resource" % name)
    hp = data.max_hp  # copy the starting value; never write to data at run time


func take_damage(amount: int) -> void:
    hp = maxi(hp - amount, 0)
    if hp == 0:
        Events.enemy_defeated.emit(data, global_position)
        queue_free()
`;

export const TOPIC: Topic = {
  id: 'resources',
  blurb: md`Resources are Shardbound's data: \`EnemyData\`, \`AbilityData\`, \`ItemData\`, \`EquipmentData\`, \`ShardData\` and \`CharacterStats\` are \`.tres\` files you tune in the Inspector without touching code. Autoloads (\`Events\`, \`GameState\`) hold what the whole game shares.`,
  keyIdeas: [
    {
      title: 'A Resource is typed data',
      md: md`Write \`class_name EnemyData extends Resource\` with \`@export\` fields, then right-click in *FileSystem → Create New → Resource…* and pick \`EnemyData\` to make \`slime.tres\`. The Inspector edits it, the file is readable text, and any node can take one as \`@export var data: EnemyData\`. Arrays of them (\`Array[EnemyData]\`) make tables.`,
    },
    {
      title: 'Loaded once, shared by all',
      md: md`\`preload\`, \`load\` and Inspector references to the same path all return **one cached object**. Ten slimes that use \`slime.tres\` share it, so writing \`data.hp -= 8\` damages all ten (and the file on disk never changes, so the bug vanishes on restart).`,
    },
    {
      title: 'Definitions in resources, state on nodes',
      md: md`The course's rule: a resource holds what is the same for every instance and does not change during play (\`max_hp\`, costs, prices). The node holds what changes (\`hp\`, cooldowns, target). If you must mutate a copy, use \`duplicate()\` in \`_ready\` or tick *Local to Scene*; \`duplicate()\` is shallow, \`duplicate(true)\` also copies sub-resources.`,
    },
    {
      title: 'RefCounted for short-lived data',
      md: md`\`HitData\` (amount, element, knockback, stagger, source) lives for one hit, is never saved and never edited in the Inspector, so it extends \`RefCounted\`: freed automatically when the last reference goes. Use \`Resource\` for authored, saved data; \`RefCounted\` for run-time values; \`Node\` for things in the tree.`,
    },
    {
      title: 'Autoloads for global state',
      md: md`*Project Settings → Globals → Autoload* adds a scene or script that exists before any level and survives scene changes. \`Events\` is the signal bus; \`GameState\` owns the party, inventory, gold and story flags, and is exactly what r06 saves. Keep autoloads few: each one is global state every script can touch.`,
    },
  ],
  api: [
    { name: 'extends Resource + @export', use: md`A data class the Inspector can edit and save as \`.tres\`.` },
    { name: 'preload("res://…")', use: md`Load at parse time, into a \`const\`; the path must be a literal.` },
    { name: 'load(path)', use: md`Load at run time from a computed path; returns the cached copy if already loaded.` },
    { name: 'Resource.duplicate(deep)', use: md`A private copy; \`true\` also copies sub-resources.` },
    { name: 'resource_local_to_scene', use: md`*Local to Scene*: each instanced scene gets its own copy.` },
    { name: 'ResourceSaver.save(res, path)', use: md`Write a resource to disk: editor tools, not player saves.` },
    { name: 'RefCounted', use: md`Base for small objects freed by reference counting, like \`HitData\` and \`Intent\`.` },
    { name: '@export var items: Array[ItemData]', use: md`A typed list of resources, filled by dragging \`.tres\` files.` },
    { name: 'Resource.changed / emit_changed()', use: md`Notify listeners after a resource is edited (used by editor tools and live previews).` },
    { name: 'ResourceLoader.exists(path)', use: md`Check a path before loading it.` },
  ],
  formulas: [
    { name: 'Hits to defeat', tex: md`n = \left\lceil \frac{\text{hp}}{\max(1,\ a - d)} \right\rceil`, note: md`$a$ attack, $d$ defence; the floor of 1 means every hit counts.` },
    { name: 'Stat at level L (linear growth)', tex: md`s(L) = b + g\,(L - 1)`, note: md`$b$ base at level 1, $g$ growth per level; r02 replaces it with curves.` },
  ],
  numbers: [
    ['Data classes', 'CharacterStats, AbilityData, ItemData, EquipmentData, ShardData, EnemyData'],
    ['Data folder', 'scripts/resources/ (classes), resources/ (.tres)'],
    ['HitData base', 'RefCounted'],
    ['.tres vs .res', 'text (diffable) vs binary (smaller, faster)'],
  ],
  snippets: [
    { title: 'A data class', file: 'scripts/resources/enemy_data.gd', code: ENEMY_DATA },
    { title: 'Using it: state on the node', file: 'scripts/enemies/slime.gd', code: SLIME },
  ],
  pitfalls: [
    md`Storing current HP in a shared \`.tres\`: every instance shares it; keep \`hp\` on the node or in \`HealthComponent\`.`,
    md`*Local to Scene* only applies to resources assigned in a scene; one assigned from code is still shared.`,
    md`Shallow \`duplicate()\` still shares sub-resources such as \`drop_item\`.`,
    md`Loading \`.tres\` files from players (mods, saves) can run code: save games use JSON or ConfigFile, not resources.`,
    md`Two scenes that \`preload\` each other (room A's door and room B's) fail to load: export the path with \`@export_file\` and \`load()\` it when needed.`,
  ],
  lessons: ['g04-1', 'g04-2', 'g04-3', 'r01-1', 'r01-2', 'r02-1', 'r03-1'],
  figure: { type: 'godot.sharedres', mode: 'shared' },
};
