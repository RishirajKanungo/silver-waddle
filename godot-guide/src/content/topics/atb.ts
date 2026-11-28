import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'atb',
  blurb: md`The tactical layer on top of real-time fighting: an \`AtbGauge\` of 2 segments that basic hits fill, a tactical mode that slows time to 10% while the player picks a command, abilities that spend segments through an \`AbilityRunner\`, and a \`StaggerComponent\` that turns pressure into a damage multiplier.`,
  keyIdeas: [
    {
      title: 'ATB is earned by fighting',
      md: md`\`AtbGauge\` stores one float \`value\` from 0 to \`segment_size × max_segments\` (100 × 2). Landing a basic hit adds \`atb_per_hit\`, a blocked hit adds \`atb_per_block\`, and a small passive rate trickles in. \`segments()\` is derived with \`floori(value / segment_size)\`, never stored. Hits from abilities (\`hit.from_ability\`) give no ATB, or an ability would pay for itself.`,
    },
    {
      title: 'Tactical mode is a time scale',
      md: md`\`TacticalMode.open()\` sets \`Engine.time_scale = 0.1\`, disables the \`PlayerController\`, clears the intent and shows the command menu. The node and menu run with \`PROCESS_MODE_ALWAYS\`. The WAIT style pauses the tree instead, as an accessibility option. Always reset \`time_scale\` to 1 on close and in \`_exit_tree()\`.`,
    },
    {
      title: 'Pay on confirm, act when free',
      md: md`\`AbilityRunner.enqueue()\` spends ATB and MP the moment the player confirms, then queues a \`BattleCommand\`. It runs the command only when the character is in Idle or Move, never cutting a dodge or swing. The effect lands after \`cast_time\` (game time, so it slows in tactical mode) and is delivered through the target's \`Hurtbox\` like a sword hit.`,
    },
    {
      title: 'Pressure, then stagger',
      md: md`Each hit adds \`HitData.stagger\` to the enemy's meter. A weakness, a pressuring ability or a hit during a telegraph puts the enemy in **pressured** (×2 gain for 4 s). A full meter **staggers** it for 6 s: helpless, taking ×1.6 damage, raised up to ×3.0 by abilities like Focus Strike. The meter drains while staggered, so the bar doubles as a countdown.`,
    },
    {
      title: 'Super armour',
      md: md`While a character is in Guard, Ability or Staggered, \`_on_hurt\` still applies damage but skips knockback and the Hurt state. Guard also takes 30% damage and feeds ATB. Read the state again after \`stagger.take_hit()\`, because that call may have just switched the enemy to Staggered.`,
    },
  ],
  api: [
    { name: 'Engine.time_scale', use: md`Global speed of \`delta\`, timers and physics steps. 0.1 for tactical mode.` },
    { name: 'Node.PROCESS_MODE_ALWAYS', use: md`Keeps the tactical menu and \`TacticalMode\` running in the WAIT style while the tree is paused.` },
    { name: 'SceneTree.create_timer(t, false)', use: md`Cast time: stops while paused and slows with \`time_scale\`, as game time should.` },
    { name: 'TextureProgressBar', use: md`One per ATB segment; \`value = clampf(v - i * size, 0, size)\` fills segment \`i\`.` },
    { name: 'CanvasItem.modulate', use: md`\`Color(2, 2, 2)\` brightens a just-filled segment; tween back to white in 0.25 s.` },
    { name: 'Viewport.set_input_as_handled()', use: md`Stop the \`tactical\` press from also reaching gameplay input.` },
    { name: 'SceneTree.get_nodes_in_group()', use: md`Target lists: \`"enemies"\` for ALL_ENEMIES, \`"party"\` for ALL_ALLIES.` },
    { name: 'AtbGauge.spend(count)', use: md`Course API: subtract whole segments, keep partial progress; returns false if short.` },
    { name: 'StaggerComponent.take_hit(hit)', use: md`Course API: meter, pressure and stagger state; read \`damage_multiplier\` before calling it.` },
    { name: 'AbilityData (.tres)', use: md`Course resource: \`atb_cost\`, \`mp_cost\`, \`target\`, \`power\`, \`element\`, \`stagger\`, \`pressures\`, \`cast_time\`.` },
  ],
  formulas: [
    { name: 'Seconds per ATB segment', tex: md`t_{\text{seg}} = \frac{S}{a\,h\,u + p}`, note: md`$S$ segment size, $a$ ATB per hit, $h$ hits per second, $u$ uptime, $p$ passive rate. Kai: $100 / (11 \cdot 3 \cdot 0.5 + 2) \approx 5.4$ s.` },
    { name: 'Damage while staggered', tex: md`\text{dmg} = \text{round}(\text{amount} \times m), \quad 1.6 \le m \le 3.0` },
    { name: 'Real seconds in tactical mode', tex: md`t_{\text{real}} = \frac{t_{\text{game}}}{\text{time\_scale}}`, note: md`A 0.4 s cast seen through a 0.1 time scale takes 4 real seconds.` },
  ],
  numbers: [
    ['ATB segments × size', '2 × 100'],
    ['ATB per hit (Kai / Lyra / Bram)', '11 / 10 / 9'],
    ['ATB per blocked hit (Bram)', '25 (others 8)'],
    ['Passive ATB', '2 per second'],
    ['Tactical time scale', '0.1'],
    ['Guard damage factor', '0.3'],
    ['Pressured gain / window', '×2 / 4 s'],
    ['Stagger duration', '6 s'],
    ['Stagger multiplier', '1.6 start, 3.0 cap'],
    ['Target: segment fill', '3 to 5 s of play'],
  ],
  snippets: [
    {
      title: 'The ATB gauge',
      file: 'scripts/components/atb_gauge.gd',
      code: gd`
class_name AtbGauge
extends Node
## Segments of ATB. Basic hits fill it, it trickles over time, abilities spend whole segments.

signal changed(value: float, maximum: float)
signal segment_filled(segments: int)

@export var segment_size := 100.0
@export var max_segments := 2
@export var passive_rate := 2.0
@export var atb_per_hit := 11.0
@export var atb_per_block := 8.0
var gain_scale := 1.0  ## PartyManager lowers it for AI-controlled members
var value := 0.0

@onready var _character: Node = get_parent()


func _ready() -> void:
    Events.hit_landed.connect(_on_hit_landed)


func _physics_process(delta: float) -> void:
    add(passive_rate * delta)  # delta already shrinks with Engine.time_scale


func maximum() -> float:
    return segment_size * max_segments


func segments() -> int:
    return floori(value / segment_size)


func add(amount: float) -> void:
    if amount <= 0.0 or value >= maximum():
        return
    var before := segments()
    value = minf(value + amount, maximum())
    changed.emit(value, maximum())
    if segments() > before:
        segment_filled.emit(segments())


func spend(count: int) -> bool:
    if segments() < count:
        return false
    value -= count * segment_size
    changed.emit(value, maximum())
    return true


func _on_hit_landed(hit: HitData, _target: Node2D) -> void:
    if hit.source == _character and not hit.from_ability:
        add(atb_per_hit * gain_scale)
`,
    },
    {
      title: 'Opening and closing tactical mode',
      file: 'scripts/battle/tactical_mode.gd',
      fragment: true,
      code: gd`
func open() -> void:
    is_open = true
    player_controller.process_mode = Node.PROCESS_MODE_DISABLED
    player_controller.character.intent.clear()
    Engine.time_scale = tactical_time_scale  # 0.1
    menu.show()
    Events.tactical_opened.emit()


func close() -> void:
    is_open = false
    Engine.time_scale = 1.0
    get_tree().paused = false
    player_controller.process_mode = Node.PROCESS_MODE_INHERIT
    menu.hide()
    Events.tactical_closed.emit()
`,
    },
  ],
  pitfalls: [
    md`The next scene runs in slow motion: \`Engine.time_scale\` is global. Reset it in \`close()\`, in \`_exit_tree()\` and before showing a defeat screen.`,
    md`The same ATB is spent twice: paying when the ability *runs* lets the menu queue two commands against one segment. Pay in \`enqueue()\`.`,
    md`Abilities refill the gauge: set \`hit.from_ability = true\` and skip those hits in \`AtbGauge\`.`,
    md`Menu navigation also walks the character: disable the \`PlayerController\` and \`intent.clear()\` on open.`,
    md`Staggered enemies get knocked back out of combos: check for Staggered after \`take_hit()\`, then skip knockback.`,
    md`\`Staggered.enter()\` connects \`recovered\` but never disconnects: leaving early (into Dead) leaves the connection behind. Disconnect in \`exit()\`.`,
  ],
  lessons: ['k04-1', 'k04-2', 'k03-3', 'k05-2', 'k03-1', 'k04-3', 'k05-3'],
  figure: { type: 'combat.battle', mode: 'atb' },
};
