import { md, gd } from '../types';
import type { Topic } from '../topics';

const PLAYER = gd`
class_name Player
extends CharacterBody2D
## Top-down movement with acceleration, friction, a fast turn-around and facing.
## Motion Mode: Floating (set in the Inspector).

@export var max_speed := 90.0          ## px/s
@export var acceleration := 1200.0     ## px/s²: 90 / 1200 = 0.075 s to top speed
@export var friction := 1600.0         ## px/s² when there is no input
@export var turn_acceleration := 3000.0 ## px/s² while the stick opposes the motion

## "down", "up" or "side". Side sprites face right and are flipped for left.
var facing := "down"

@onready var sprite: AnimatedSprite2D = $AnimatedSprite2D


func _physics_process(delta: float) -> void:
    var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
    # dot < 0: the input points against the motion, so the player is turning around.
    var rate := friction
    if input != Vector2.ZERO:
        rate = turn_acceleration if velocity.dot(input) < 0.0 else acceleration
    velocity = velocity.move_toward(input * max_speed, rate * delta)
    move_and_slide()
    _update_facing(input)
    _update_animation()


func _update_facing(input: Vector2) -> void:
    if input == Vector2.ZERO:
        return  # keep the last direction while standing still
    if absf(input.x) > absf(input.y):
        facing = "side"
        sprite.flip_h = input.x < 0.0
    else:
        facing = "up" if input.y < 0.0 else "down"


func _update_animation() -> void:
    var anim := ("walk_" if velocity.length() > 5.0 else "idle_") + facing
    if sprite.animation != anim:
        sprite.play(anim)
    # The walk cycle runs at the body's speed, so feet do not skate while accelerating.
    sprite.speed_scale = clampf(velocity.length() / max_speed, 0.4, 1.0) if anim.begins_with("walk") else 1.0
`;

export const TOPIC: Topic = {
  id: 'movement',
  blurb: md`How Kai walks, turns, dashes and jumps decides how Shardbound feels in the first ten seconds. This card is the controller recipe from c02 and c03: velocity with acceleration and friction, a dash with i-frames, buffers and coyote time, and the small touches that make it feel responsive.`,
  keyIdeas: [
    {
      title: 'Accelerate toward a target velocity',
      md: md`Each tick, \`velocity = velocity.move_toward(input * max_speed, rate * delta)\`, with \`rate\` = acceleration while there is input and friction when there is not. Time to top speed is $v_{\max}/a$; at 90 px/s and 1200 px/s² that is 0.075 s. Aim for 0.05–0.15 s; longer feels heavy or slippery. The first visible pixel should arrive within 2 or 3 ticks of the press.`,
    },
    {
      title: 'Turn faster than you start',
      md: md`When the stick points against the motion (\`velocity.dot(input) < 0\`), use a higher turn acceleration so reversing does not feel like sliding on ice. A puff of dust on the first frame of a turn sells it. Corner correction nudges Kai 1 px per tick around a wall corner he clips by up to 4 px, found with \`test_move\`.`,
    },
    {
      title: 'Dash: fixed frames, i-frames, cooldown',
      md: md`A dash sets a fixed speed for a fixed number of ticks (240 px/s for 10 ticks = 40 px) in the input direction, or the facing when there is none. Make the first ticks invincible (\`Hurtbox.invincible\`, cleared in the Dash state's \`exit()\`), then a short cooldown. Afterimages from a \`Sprite2D\` copy and a fade tween show the path.`,
    },
    {
      title: 'Forgive the timing',
      md: md`An **input buffer** remembers a dodge or attack pressed up to about 0.12 s too early and fires it when the current action ends. **Coyote time** accepts a jump up to 0.1 s after walking off a ledge. Both are "time since" counters, reset by the event and compared with a window; consume them when used.`,
    },
    {
      title: 'Jumps and height',
      md: md`Top-down jumps keep the body on the ground and add a height \`z\`: draw the sprite at $y - z$, keep the shadow on the floor and shrink it with height. Side view uses real gravity with separate rise and fall times, a jump cut on release, an apex hang while held and a fall-speed cap. Both derive gravity from a height and a time.`,
    },
    {
      title: 'In the Character architecture',
      md: md`From c05 on, this code lives in \`Character.move_with_intent()\` and the \`Idle\`, \`Move\` and \`Dash\` states, reading \`intent.move\` instead of \`Input\`. Kai, allies and skeletons share it; only the controller differs.`,
    },
  ],
  api: [
    { name: 'Input.get_vector()', use: md`Movement input with length at most 1, so diagonals are not faster.` },
    { name: 'Vector2.move_toward(to, step)', use: md`Acceleration and friction at a constant rate, with no overshoot.` },
    { name: 'move_and_slide()', use: md`Move by \`velocity\` and slide along walls; set *Motion Mode: Floating* for top-down.` },
    { name: 'test_move(transform, motion)', use: md`Probe for corner correction without moving.` },
    { name: 'is_on_floor()', use: md`Side-view grounding for coyote time (*Grounded* mode).` },
    { name: 'AnimatedSprite2D.speed_scale', use: md`Sync the walk cycle to the body's speed.` },
    { name: 'frame_changed signal', use: md`Play footsteps on the frames where a foot lands.` },
    { name: 'CPUParticles2D.restart()', use: md`One dust puff on a turn or a landing.` },
    { name: 'AnimatableBody2D', use: md`Moving platforms that carry the player; tween in physics mode.` },
  ],
  formulas: [
    { name: 'Time and distance to top speed', tex: md`t_{\text{top}} = \frac{v_{\max}}{a}, \qquad d_{\text{top}} = \frac{v_{\max}^2}{2a}` },
    { name: 'Dash distance', tex: md`d = \frac{v_{\text{dash}}\, n}{60}`, note: md`$n$ dash ticks at 60 Hz.` },
    { name: 'Jump from height and time', tex: md`g = \frac{2h}{T^2}, \qquad v_0 = \frac{2h}{T}` },
  ],
  numbers: [
    ['Walk speed', '90 px/s (5.6 tiles/s)'],
    ['Acceleration / friction', '1200 / 1600 px/s²'],
    ['Turn acceleration', '3000 px/s²'],
    ['Dash', '240 px/s × 10 ticks = 40 px, 8 i-frames, 0.3 s cooldown'],
    ['Input buffer', '0.12 s'],
    ['Coyote time', '0.1 s'],
    ['Top-down hop', '20 px, 0.25 s to the peak'],
    ['Corner nudge', 'up to 4 px, 1 px per tick'],
  ],
  snippets: [{ title: 'Top-down player with feel', file: 'scripts/player.gd', code: PLAYER }],
  pitfalls: [
    md`\`velocity = input * speed\` with no acceleration feels twitchy on a stick and floaty nowhere: start from \`move_toward\`.`,
    md`Building the input from two axes makes diagonals 41% faster; use \`get_vector\`.`,
    md`Choosing the animation from input instead of velocity: Kai walks in place against a wall or during knockback.`,
    md`I-frames switched off at the end of the dash code path but not when the dash is interrupted: clear them in \`exit()\`.`,
    md`Coyote and buffer windows not consumed after a jump: one ledge gives two jumps.`,
  ],
  lessons: ['c02-1', 'c02-3', 'c02-2', 'c03-3', 'c03-1', 'c05-2', 'c03-2'],
  figure: { type: 'core.topdown', mode: 'accel' },
};
