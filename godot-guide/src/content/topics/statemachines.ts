import { md, gd } from '../types';
import type { Topic } from '../topics';

const STATE_MACHINE = gd`
class_name StateMachine
extends Node
## Runs exactly one child State at a time and switches between them by node name.

## Emitted after every switch. Debug labels, AI and the HUD listen to it.
signal state_changed(previous: StringName, current: StringName)

## The state to enter when start() runs. Pick one of the children in the Inspector.
@export var initial_state: State

var current: State
var _states: Dictionary[StringName, State] = {}


## Called by the owning Character from its _ready(). By then every child node is ready too.
func start(character: Character) -> void:
    for child in get_children():
        var state := child as State
        if state == null:
            continue
        state.character = character
        state.state_machine = self
        _states[state.name] = state
    current = initial_state
    current.enter()


func transition_to(state_name: StringName) -> void:
    var next: State = _states.get(state_name)
    if next == null:
        push_error("StateMachine has no state named '%s'" % state_name)
        return
    var previous := current
    current.exit()
    current = next
    current.enter()
    state_changed.emit(previous.name, current.name)


func _process(delta: float) -> void:
    if current:
        current.update(delta)


func _physics_process(delta: float) -> void:
    if current:
        current.physics_update(delta)
`;

const DASH = gd`
extends State
## A dash with invincibility frames. exit() always runs, so the i-frames can never get stuck on.

@export var dash_speed := 260.0
@export var duration := 0.15

var _time := 0.0


func enter() -> void:
    _time = 0.0
    character.intent.wants_dodge = false  # consume the request so it does not fire twice
    character.face(character.intent.move)
    character.velocity = character.facing_vector * dash_speed
    character.hurtbox.invincible = true
    character.play_anim("dash")


func exit() -> void:
    character.hurtbox.invincible = false


func physics_update(delta: float) -> void:
    _time += delta
    character.move_and_slide()
    if _time >= duration:
        state_machine.transition_to("Idle")
`;

export const TOPIC: Topic = {
  id: 'statemachines',
  blurb: md`Every \`Character\` in Shardbound (Kai, allies, skeletons, the golem) is a \`CharacterBody2D\` driven by a node-based \`StateMachine\` that reads an \`Intent\`, with health, hitboxes and hurtboxes as separate component nodes.`,
  keyIdeas: [
    {
      title: 'Flags stop scaling',
      md: md`\`is_dashing\`, \`is_attacking\`, \`is_hurt\`: $n$ booleans describe $2^n$ combinations, most of which nobody designed (dashing *and* hurt?), and behaviour depends on the order of the if-blocks. A state machine says the character is in exactly one state. Draw the diagram (states, and the condition on each arrow) before writing code.`,
    },
    {
      title: 'Enum first, nodes when it grows',
      md: md`A small machine is an \`enum State\`, a \`match\` in \`_physics_process\`, one \`_change_state()\` that runs entry actions and resets \`_time_in_state\`. When states grow their own variables and exports, make each a child \`State\` node with \`enter()\`, \`exit()\`, \`update(delta)\` and \`physics_update(delta)\`, run by a \`StateMachine\` node.`,
    },
    {
      title: 'enter and exit pair up',
      md: md`\`enter()\` runs once on arrival: play the animation, set the dash velocity, turn on i-frames. \`exit()\` runs once on leaving, **however** the state is left, so it is where to undo: i-frames off, hitbox off. A Hurt that interrupts an Attack still runs \`Attack.exit()\`, so the sword box can never stay live.`,
    },
    {
      title: 'Intent separates who decides from what happens',
      md: md`States read \`character.intent\` (\`move\`, \`wants_attack\`, \`wants_dodge\`, \`wants_guard\`), never \`Input\`. A \`PlayerController\` writes it from the pad, an \`AIController\` from perception, a \`ReplayController\` from a recording. One-shot wants are consumed by the state that acts on them (\`wants_attack = false\` in \`enter()\`).`,
    },
    {
      title: 'Components by composition',
      md: md`\`HealthComponent\` (signals \`health_changed(current, maximum)\`, \`died\`), \`Hitbox\` (carries a \`HitData\`) and \`Hurtbox\` (emits \`hurt(hit)\`) are child nodes that know nothing about their owner. The \`Character\` wires them: \`hurt\` → damage → \`Hurt\` state, \`died\` → \`Dead\` state. A pot, a slime and Kai reuse the same pieces.`,
    },
  ],
  api: [
    { name: 'StateMachine.transition_to("Dash")', use: md`Leave the current state, enter the named child; emits \`state_changed\`.` },
    { name: 'State.enter() / exit()', use: md`One-time entry actions and cleanup.` },
    { name: 'State.physics_update(delta)', use: md`Movement and decisions, 60 per second.` },
    { name: 'State.update(delta)', use: md`Per-frame visuals only.` },
    { name: 'Character.intent', use: md`The \`Intent\` a controller writes and states read.` },
    { name: 'move_with_intent(), face(), play_anim()', use: md`Shared \`Character\` helpers the Idle and Move states call.` },
    { name: 'HealthComponent.damage() / heal()', use: md`Change HP; emits \`health_changed\` and \`died\` once.` },
    { name: 'Hitbox.prepare() / set_active()', use: md`Fill a fresh \`HitData\` for the swing; turn the shape on deferred.` },
    { name: 'Hurtbox.hurt, invincible', use: md`The defender's signal and its i-frame flag.` },
    { name: 'enum + match', use: md`The simple machine, before it outgrows one script.` },
  ],
  formulas: [{ name: 'Combinations of n flags', tex: md`2^n`, note: md`4 flags give 16 combinations for a design with perhaps 5 states.` }],
  numbers: [
    ['Character states', 'Idle, Move, Dash, Attack, Hurt, Dead (+ Guard, Cast later)'],
    ['Scene order', 'controller above StateMachine'],
    ['Ready order', 'states ready before Character; start() from Character._ready'],
    ['AI brain (enum)', 'IDLE, PATROL, CHASE, ATTACK, RECOVER'],
  ],
  snippets: [
    { title: 'StateMachine', file: 'scripts/state_machine.gd', code: STATE_MACHINE },
    { title: 'A state with enter and exit', file: 'scripts/states/dash.gd', code: DASH },
  ],
  pitfalls: [
    md`Changing state from several places with direct assignment: route every change through \`transition_to\` (or \`_change_state\`) so entry and exit always run.`,
    md`Starting the machine from its own \`_ready\`: the \`Character\` is not ready yet; call \`start(self)\` from \`Character._ready\`.`,
    md`Not consuming a one-shot want: the dash fires again the tick it ends.`,
    md`Putting the controller below the StateMachine in the tree: states read last tick's intent, one frame late.`,
    md`Transitioning and then continuing the same \`physics_update\`: \`return\` right after \`transition_to\`.`,
  ],
  lessons: ['c05-1', 'c05-2', 'c05-3', 'k02-1', 'k01-1', 'k04-2'],
  figure: { type: 'core.fsm', mode: 'nodes' },
};
