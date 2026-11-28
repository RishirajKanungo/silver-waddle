import { md, gd } from '../types';
import type { Topic } from '../topics';

const TOUR = gd`
class_name TrainingDummy
extends Node2D
## A target with typed fields, exports, a setter, a signal, await and an inner class.

signal hp_changed(current: int, maximum: int)

enum Stuffing { STRAW, WOOD, IRON }

const TILE_SIZE := 16

@export_group("Stats")
@export_range(1, 999) var max_hp := 30
@export_range(0, 20) var armor := 0
@export var stuffing: Stuffing = Stuffing.STRAW

## A typed array and a typed dictionary (Godot 4.4).
var damage_log: Array[int] = []
var resist: Dictionary[StringName, float] = {&"fire": 0.5, &"ice": 1.5}

## The setter keeps hp in range and tells listeners.
var hp := 0:
    set(value):
        hp = clampi(value, 0, max_hp)
        hp_changed.emit(hp, max_hp)

@onready var hp_label: Label = %HpLabel


func _ready() -> void:
    hp_changed.connect(func(current: int, maximum: int) -> void: hp_label.text = "HP %d/%d" % [current, maximum])
    hp = max_hp


func take_hit(hit: HitRecord) -> void:
    var amount := maxi(1, hit.amount - armor)
    damage_log.append(amount)
    hp -= amount
    if hp == 0:
        await get_tree().create_timer(0.5).timeout  # the caller does not wait for this
        queue_free()


func describe() -> String:
    match stuffing:
        Stuffing.STRAW:
            return "soft"
        Stuffing.WOOD, Stuffing.IRON:
            return "hard"
        _:
            return "?"


## Call without an instance: TrainingDummy.tile_of(position)
static func tile_of(pos: Vector2) -> Vector2i:
    return Vector2i(floori(pos.x / TILE_SIZE), floori(pos.y / TILE_SIZE))


## An inner class: a small type only this script uses.
class HitRecord:
    var amount: int
    var source: String

    func _init(p_amount: int, p_source: String) -> void:
        amount = p_amount
        source = p_source
`;

export const TOPIC: Topic = {
  id: 'gdscript',
  blurb: md`GDScript is Python-shaped, statically typed where you ask it to be, and every script is a class that extends a node or resource. This card is the syntax you reach for most while writing Shardbound's scripts.`,
  keyIdeas: [
    {
      title: 'Type it',
      md: md`\`var gold := 120\` infers \`int\` forever; \`var target: Character\` declares a type with no value; \`func f(x: float) -> void\` types parameters and returns. Types catch typos in the editor, enable autocompletion and run faster. Use typed arrays \`Array[int]\` and, since 4.4, typed dictionaries \`Dictionary[StringName, int]\`.`,
    },
    {
      title: 'A script is a class',
      md: md`\`extends CharacterBody2D\` picks the base; \`class_name Character\` makes it a global type you can use in type hints, \`is\` checks and \`Character.new()\`. A script without \`class_name\` is still a class, reachable by \`preload\`. Inner classes (\`class HitRecord:\`) hold small helper types; \`static func\` needs no instance.`,
    },
    {
      title: 'Exports and setters',
      md: md`\`@export\` shows a field in the Inspector; \`@export_range\`, \`@export_enum\`, \`@export_group\` and \`##\` doc comments make it readable. A property can carry a setter, \`var hp := 0: set(value): ...\`, which is the place to clamp and emit \`hp_changed\`. Inside the setter, assigning \`hp\` writes the field without recursion.`,
    },
    {
      title: 'Signals, await and Callables',
      md: md`\`await signal\` suspends the function and returns control to the caller at once; the rest runs when the signal fires. \`await get_tree().create_timer(0.5).timeout\` waits half a second. Functions are values: \`_on_hurt\`, a lambda \`func(x): ...\`, or \`f.bind(3)\` with an extra argument. After an \`await\`, the world may have changed: check \`is_instance_valid\`.`,
    },
    {
      title: 'Numbers bite',
      md: md`\`7 / 2\` is \`3\` (int division truncates toward zero) and \`-5 / 16\` is \`0\`, so tile coordinates use \`floori(x / 16.0)\` or \`posmod\`. Floats are inexact: \`0.1 + 0.2 == 0.3\` is false; use \`is_equal_approx\`. Typed helpers avoid Variant surprises: \`maxi\`, \`clampf\`, \`absf\`, \`roundi\`.`,
    },
  ],
  api: [
    { name: '@export, @export_range, @export_group', use: md`Expose a field in the Inspector, with limits and grouping.` },
    { name: '@onready, $Node, %Unique', use: md`Grab child nodes just before \`_ready\`; \`%\` finds a scene-unique name anywhere in the scene.` },
    { name: 'class_name, extends', use: md`Name a global type and choose its base class.` },
    { name: 'enum, match', use: md`Named integer sets (\`enum State { IDLE, MOVE }\`) and pattern dispatch with \`_\` as the default.` },
    { name: 'await', use: md`Suspend until a signal fires, e.g. \`await tween.finished\`.` },
    { name: 'Callable.bind(), lambdas', use: md`Pass behaviour around; \`bind\` appends arguments to the call.` },
    { name: 'StringName (&"attack")', use: md`Interned string for names: actions, animations, ids. Compared by identity.` },
    { name: '"%d / %s" % [a, b]', use: md`String formatting; \`%.2f\` for two decimals, \`%-10s\` to pad.` },
    { name: 'assert(), push_warning(), push_error()', use: md`Check assumptions during development and report problems in the Debugger.` },
    { name: 'is_equal_approx(), floori(), posmod()', use: md`Compare floats; floor and wrap integers correctly for negatives.` },
    { name: 'is_instance_valid()', use: md`Check that a stored object has not been freed.` },
  ],
  formulas: [
    { name: 'Tile of a pixel position', tex: md`\text{tile} = \left\lfloor \frac{x}{16} \right\rfloor`, note: md`\`floori(-5 / 16.0)\` is $-1$; integer \`-5 / 16\` is $0$, the wrong tile.` },
  ],
  numbers: [
    ['7 / 2', '3 (int division)'],
    ['-7 / 2', '-3 (truncates toward zero)'],
    ['posmod(-1, 4)', '3'],
    ['7 % 2', '1; use fmod() for floats'],
    ['Indentation', 'tabs (Godot editor default)'],
  ],
  snippets: [{ title: 'Typed class tour', file: 'scripts/sandbox/training_dummy.gd', code: TOUR }],
  pitfalls: [
    md`\`var x = 5\` (no colon) makes a Variant; write \`var x := 5\` to keep the type.`,
    md`Mixing spaces and tabs in one file is a parse error; the Godot editor indents with tabs.`,
    md`Python habits that differ: \`len(x)\` is \`x.size()\`, \`None\` is \`null\`, and there are no list comprehensions (use \`filter\` and \`map\` with lambdas).`,
    md`Assuming \`await\` blocks the caller: the caller continues immediately with the function's remaining work pending.`,
    md`An \`@onready\` variable is \`null\` in \`_init\` and in setters that run before \`_ready\`; guard with \`is_node_ready()\`.`,
  ],
  lessons: ['g02-1', 'g02-2', 'g02-3', 'g01-3'],
  figure: { type: 'godot.lifecycle', scenario: 'startup' },
};
