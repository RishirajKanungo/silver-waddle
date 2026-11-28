import { md, gd } from '../types';
import type { Topic } from '../topics';

const PLAYER_CONTROLLER = gd`
class_name PlayerController
extends Node
## Fills the parent Character's intent from the keyboard or a gamepad.
## Keep this node ABOVE the StateMachine in the Scene dock, so the intent is written
## before the states read it in the same physics tick.

## How long a press stays valid while the character is busy (the input buffer).
@export var buffer_time := 0.15

## Seconds since each action was last pressed.
var _age: Dictionary[StringName, float] = {}

@onready var character: Character = get_parent()


func _physics_process(delta: float) -> void:
    var intent := character.intent
    intent.move = Input.get_vector("move_left", "move_right", "move_up", "move_down")
    intent.wants_guard = Input.is_action_pressed("guard")
    intent.wants_attack = _buffered(&"attack", intent.wants_attack, delta)
    intent.wants_dodge = _buffered(&"dodge", intent.wants_dodge, delta)
    intent.wants_jump = _buffered(&"jump", intent.wants_jump, delta)


## True on the tick the action is pressed. Afterwards it keeps the current value (a state may
## have consumed it) until buffer_time has passed, then it is false.
func _buffered(action: StringName, current: bool, delta: float) -> bool:
    if Input.is_action_just_pressed(action):
        _age[action] = 0.0
        return true
    _age[action] = _age.get(action, INF) + delta
    return current and _age[action] <= buffer_time
`;

const EVENTS = gd`
## One-off presses that are not gameplay (pause, menus, debug keys) arrive as events.
func _unhandled_input(event: InputEvent) -> void:
    if event.is_action_pressed("pause"):
        get_tree().paused = not get_tree().paused
        get_viewport().set_input_as_handled()  # nothing below sees this press


## Rebinding: replace the keyboard events of an action with the key just pressed.
func rebind(action: StringName, key_event: InputEventKey) -> void:
    for old in InputMap.action_get_events(action):
        if old is InputEventKey:
            InputMap.action_erase_event(action, old)
    InputMap.action_add_event(action, key_event)
`;

export const TOPIC: Topic = {
  id: 'input',
  blurb: md`Shardbound is played on keyboard, Xbox and PlayStation pads and the Steam Deck. Game code asks about named actions (\`attack\`, \`dodge\`); the Input Map decides which keys and buttons mean them, and the \`PlayerController\` turns them into the \`Intent\` a \`Character\` reads.`,
  keyIdeas: [
    {
      title: 'Actions, not keys',
      md: md`Define actions once in *Project → Project Settings → Input Map*, each with keys (as *Physical Keycode*), gamepad buttons and stick directions. Code only ever names the action, so remapping and new devices need no code changes. \`Input.is_key_pressed(KEY_J)\` bypasses all of this; avoid it outside debug tools.`,
    },
    {
      title: 'Held, pressed, released',
      md: md`\`is_action_pressed\` is true while held: guard, running. \`is_action_just_pressed\` is true on the one tick the press happens: attack, dodge, jump. \`is_action_just_released\` fires on release: the jump cut. Starting an attack with \`is_action_pressed\` starts it 60 times a second.`,
    },
    {
      title: 'Movement as one vector',
      md: md`\`Input.get_vector("move_left", "move_right", "move_up", "move_down")\` returns a \`Vector2\` of length at most 1, with analog values from a stick and the deadzone applied. Building it from two \`get_axis\` calls gives diagonals of length 1.41, so diagonal walking is 41% faster. One axis: \`Input.get_axis("move_left", "move_right")\`.`,
    },
    {
      title: 'Poll in physics, events for UI',
      md: md`Gameplay polls \`Input\` in \`_physics_process\`, on the same 60 Hz clock as movement. One-off commands that are not gameplay (pause, debug keys) use \`_unhandled_input(event)\` with \`event.is_action_pressed()\`, which runs only if the GUI did not consume the event; call \`set_input_as_handled()\` to stop it there. Menus use focus and the built-in \`ui_*\` actions.`,
    },
    {
      title: 'Buffer and Intent',
      md: md`A press that arrives while Kai is busy (mid-swing, mid-dash) should not be lost: remember it for about 0.12 to 0.15 s and act when the state allows. In the course this lives in \`PlayerController\`, which writes \`intent.wants_attack\`; the state that acts on it sets it back to \`false\`. An \`AIController\` writes the same \`Intent\`, so states never read \`Input\`.`,
    },
  ],
  api: [
    { name: 'Input.get_vector(l, r, u, d)', use: md`Movement direction, length 0 to 1, deadzone applied.` },
    { name: 'Input.get_axis(neg, pos)', use: md`One axis from $-1$ to $1$, for side-view running.` },
    { name: 'Input.is_action_pressed()', use: md`Held right now: guard, charge, apex hang while jump is held.` },
    { name: 'Input.is_action_just_pressed()', use: md`The tick of the press: attacks, dodges, jumps, menu confirms.` },
    { name: 'Input.is_action_just_released()', use: md`The tick of the release: cut the jump short.` },
    { name: '_unhandled_input(event)', use: md`Event callback for input the UI did not use; test with \`event.is_action_pressed("pause")\`.` },
    { name: 'get_viewport().set_input_as_handled()', use: md`Stop an event reaching other nodes after this one.` },
    { name: 'InputMap.action_add_event()', use: md`Rebind at run time, with \`action_get_events\` and \`action_erase_event\`.` },
    { name: 'Input.start_joy_vibration()', use: md`Rumble a pad: device, weak and strong motor strength, duration in seconds.` },
    { name: 'Control.grab_focus()', use: md`Give a menu button focus so \`ui_up\`, \`ui_down\` and \`ui_accept\` drive it.` },
  ],
  numbers: [
    ['Move action deadzone', '0.2'],
    ['Input buffer', '0.12–0.15 s (7–9 ticks)'],
    ['Coyote time', '0.1 s'],
    ['Jump buffer', '0.12 s'],
    ['Diagonal from two axes', 'length 1.41, 41% too fast'],
    ['Course actions', 'move_*, attack, dodge, jump, guard, tactical, switch_character, interact, pause'],
  ],
  snippets: [
    { title: 'PlayerController: input to Intent, with a buffer', file: 'scripts/player_controller.gd', code: PLAYER_CONTROLLER },
    { title: 'Events and rebinding', code: EVENTS, fragment: true },
  ],
  pitfalls: [
    md`Action names are case sensitive and must match the Input Map exactly: \`switch_character\`, not \`switch\`.`,
    md`Binding keys by *Keycode* instead of *Physical Keycode* moves WASD on AZERTY and Dvorak keyboards.`,
    md`A gamepad that does nothing: the event's device is not *All Devices*, or Steam Input is capturing the pad.`,
    md`Reading \`Input\` inside states or enemies: route it through the controller and \`Intent\` so AI and replays work.`,
    md`Using \`_input\` for gameplay keys fires them even when a menu button has focus; prefer \`_unhandled_input\`.`,
  ],
  lessons: ['g01-2', 'c02-1', 'c05-2', 'c02-2', 'c03-3', 'r05-2', 'g03-3'],
  figure: { type: 'core.dash' },
};
