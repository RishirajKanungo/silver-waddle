import { md, gd } from '../types';
import type { Topic } from '../topics';

const SPAWNER = gd`
extends Node2D
## Spawns a slime every interval seconds, up to max_slimes, and announces each one.

const SLIME_SCENE := preload("res://scenes/enemies/slime.tscn")

signal slime_spawned(slime: Node2D)

@export var interval := 2.0
@export var max_slimes := 5
@export var area := Rect2(32, 32, 256, 116)

var _time_left := 0.0


func _process(delta: float) -> void:
    _time_left -= delta
    if _time_left > 0.0:
        return
    _time_left = interval
    if get_tree().get_nodes_in_group("enemies").size() >= max_slimes:
        return
    var slime := SLIME_SCENE.instantiate() as Node2D
    # Set properties before add_child, so the slime's _ready already sees them.
    slime.position = Vector2(randf_range(area.position.x, area.end.x), randf_range(area.position.y, area.end.y))
    slime.add_to_group("enemies")
    add_child(slime)
    slime_spawned.emit(slime)


func _unhandled_input(event: InputEvent) -> void:
    if event.is_action_pressed("attack"):
        get_tree().call_group("enemies", "queue_free")
`;

const CONNECT = gd`
# Four ways to connect, from the most to the least common.
hurtbox.hurt.connect(_on_hurt)                                   # a method
countdown.finished.connect(func() -> void: label.text = "Go")    # a lambda
button.pressed.connect(_on_slot_pressed.bind(slot_index))        # extra argument appended
health.died.connect(_on_died, CONNECT_ONE_SHOT)                   # disconnects after one call

# Global events go through the Events autoload instead of a reference.
Events.coin_collected.emit(value)
Events.coin_collected.connect(_on_coin_collected)
`;

export const TOPIC: Topic = {
  id: 'nodes',
  blurb: md`Everything in Shardbound is a tree of nodes: Kai is a \`CharacterBody2D\` with a sprite, a collision shape, a state machine and components as children. Scenes package those trees for reuse, and signals let them react to each other without holding references.`,
  keyIdeas: [
    {
      title: 'A scene is a reusable tree',
      md: md`A \`.tscn\` file saves a tree of nodes with its properties and scripts. Instancing it (in the editor, or with \`instantiate()\` and \`add_child()\`) makes a live copy. Scenes nest: \`room.tscn\` contains \`player.tscn\`, which contains \`hurtbox.tscn\`. Compose behaviour from child nodes (components) rather than deep inheritance.`,
    },
    {
      title: 'Ready order: children first',
      md: md`\`_enter_tree\` runs parent first, top to bottom. \`_ready\` runs **children first**, so a parent's \`_ready\` can rely on every child being ready, but a child's \`_ready\` cannot rely on its parent. This is why \`Character._ready\` calls \`state_machine.start(self)\`. \`@onready\` vars are assigned just before \`_ready\`.`,
    },
    {
      title: 'Call down, signal up',
      md: md`A parent may hold references to its children and call their methods. A child never reaches up with \`get_parent()\` to drive its owner: it emits a signal (\`Hurtbox.hurt\`, \`HealthComponent.died\`) and whoever cares connects. Siblings talk through their common parent, which connects one's signal to the other's method.`,
    },
    {
      title: 'The Events bus for global news',
      md: md`When unrelated scenes care about the same event (a coin, an enemy defeated, gold changed), emit it on the \`Events\` autoload. The coin does not know the HUD exists; the HUD does not know coins exist. Keep the bus for game-wide news: a sword hitting a slime is a local signal, not a bus event.`,
    },
    {
      title: 'Processing order and pausing',
      md: md`Each frame runs the due physics ticks (\`_physics_process\` on every node), then \`_process\` once, in tree order (top to bottom, parent before children). \`process_priority\` reorders, lower first. \`get_tree().paused = true\` stops every node whose \`process_mode\` resolves to *Pausable*; menus that must keep running use *Always*.`,
    },
  ],
  api: [
    { name: 'PackedScene.instantiate()', use: md`Make a live node tree from a preloaded scene; follow with \`add_child()\`.` },
    { name: 'Node.add_child() / queue_free()', use: md`Put a node in the tree; remove it (and its children) safely at the end of the frame.` },
    { name: '$Path, %Unique, get_node_or_null()', use: md`Find nodes by relative path, by scene-unique name, or without an error when missing.` },
    { name: '@onready var', use: md`Assign a child reference just before \`_ready\`, when the children exist.` },
    { name: 'signal hurt(hit: HitData)', use: md`Declare a typed signal; fire it with \`hurt.emit(hit)\`.` },
    { name: 'Signal.connect(callable, flags)', use: md`Run a method or lambda when the signal fires; \`CONNECT_ONE_SHOT\` disconnects after one call.` },
    { name: 'add_to_group() / get_nodes_in_group()', use: md`Tag nodes (\`"enemies"\`, \`"player"\`) and find or call them all with \`call_group\`.` },
    { name: 'get_tree().paused, process_mode', use: md`Pause the game; choose per node whether it runs paused (*Always*, *When Paused*, *Disabled*…).` },
    { name: 'is_instance_valid(node)', use: md`Check a stored reference before use: the target may have been freed.` },
    { name: 'change_scene_to_file()', use: md`Swap the current scene; the course wraps it in \`Transitions.change_room()\` with a fade.` },
  ],
  numbers: [
    ['_enter_tree order', 'parent, then children'],
    ['_ready order', 'children, then parent'],
    ['process_priority', 'default 0, lower runs first'],
    ['queue_free takes effect', 'end of the current frame'],
    ['Autoloads', 'Events, GameState, Audio, Transitions'],
  ],
  snippets: [
    { title: 'Instance scenes from code', file: 'scripts/slime_spawner.gd', code: SPAWNER },
    { title: 'Connecting signals', code: CONNECT, fragment: true },
  ],
  pitfalls: [
    md`Reading a child in \`_init()\` or in a field initialiser: children do not exist yet; use \`@onready\` or \`_ready\`.`,
    md`\`get_parent().get_parent()\` chains: one scene change breaks them; emit a signal or export a reference instead.`,
    md`Adding a node with collision shapes from inside a physics callback errors: use \`add_child.call_deferred(node)\`.`,
    md`Two bodies entering on one tick both run \`body_entered\` before \`queue_free\` lands: guard with a \`_collected\` flag.`,
    md`A pause menu on *Inherit* or *Pausable* never sees the unpause key: set its \`process_mode\` to *Always*.`,
  ],
  lessons: ['g03-1', 'g03-2', 'g03-3', 'g02-3', 'g02-2', 'c05-3', 'c04-2'],
  figure: { type: 'godot.signalflow', scenario: 'updown' },
};
