import { md, gd } from '../types';
import type { Topic } from '../topics';

const JUMPER = gd`
extends CharacterBody2D
## Kai's side-view jump from designer parameters: a height and a time to the apex.

@export var run_speed := 90.0
@export var jump_height := 40.0      ## px: clears a 32 px wall with 8 px to spare
@export var time_to_apex := 0.35     ## s from takeoff to the top
@export var fall_multiplier := 2.0   ## stronger gravity on the way down
@export var jump_cut := 0.5          ## upward speed kept on early release
@export var max_fall_speed := 300.0  ## px/s


func _physics_process(delta: float) -> void:
    # Derived every tick so Inspector edits apply while the game runs.
    var gravity := 2.0 * jump_height / (time_to_apex * time_to_apex)
    var jump_velocity := -2.0 * jump_height / time_to_apex  # negative: up is -y

    # Semi-implicit Euler: change the velocity first; move_and_slide() then moves with it.
    var g := gravity * fall_multiplier if velocity.y > 0.0 else gravity
    velocity.y = minf(velocity.y + g * delta, max_fall_speed)

    if is_on_floor() and Input.is_action_just_pressed("jump"):
        velocity.y = jump_velocity
    if Input.is_action_just_released("jump") and velocity.y < 0.0:
        velocity.y *= jump_cut

    velocity.x = Input.get_axis("move_left", "move_right") * run_speed
    move_and_slide()  # multiplies by delta itself
`;

const DECAY = gd`
# Frame-rate independent smoothing and decay (any tick rate gives the same motion).
var weight := 1.0 - exp(-sharpness * delta)          # instead of lerp(a, b, 0.1) per frame
global_position = global_position.lerp(target, weight)

# Knockback that slides out at a constant deceleration: v²/2f px in v/f seconds.
knockback = knockback.move_toward(Vector2.ZERO, knockback_decay * delta)

# A lob that lands on "to" after exactly flight_time seconds.
var launch := (to - from) / flight_time - 0.5 * Vector2(0.0, gravity) * flight_time
`;

export const TOPIC: Topic = {
  id: 'motion',
  blurb: md`Kai's walk, jumps, knockback and Lyra's lobbed shards all step a position and a velocity forward one physics tick at a time. These are the integration rules and the handful of formulas that turn designer numbers (a height, a time) into physics constants.`,
  keyIdeas: [
    {
      title: 'Units and one tick',
      md: md`Position in px, velocity in px/s, acceleration in px/s². Physics runs at 60 ticks per second, so \`delta\` in \`_physics_process\` is $1/60$ s. Multiply a rate by \`delta\` to get this tick's change: \`velocity += gravity * delta\`, and the body moves \`velocity * delta\`.`,
    },
    {
      title: 'Semi-implicit Euler',
      md: md`Update the velocity first, then move with the **new** velocity. It is the order every \`CharacterBody2D\` script uses, it is stable for springs and orbits, and its jump apex is off by only $v_0\,\Delta t/2$ (about 2 px for Kai's jump at 60 Hz). Explicit Euler (move with the old velocity) gains energy on springs and orbits.`,
    },
    {
      title: 'move_and_slide owns delta',
      md: md`Set \`velocity\` in px/s, then call \`move_and_slide()\` with no arguments: it multiplies by the physics delta, slides along walls, updates \`is_on_floor()\`, and zeroes the part of \`velocity\` that hit something. Multiplying \`velocity\` by \`delta\` yourself moves the body 60 times too slowly. Top-down bodies use *Motion Mode: Floating*; side-view bodies use *Grounded*.`,
    },
    {
      title: 'Jumps from height and time',
      md: md`Designers think in "40 px high, 0.35 s to the apex". Constant gravity gives $g = 2h/t^2$ and takeoff speed $v_0 = 2h/t$. A fall multiplier $m$ makes falls snappier ($t_{\text{fall}} = t/\sqrt m$); releasing early multiplies the rising speed by $c$, so the smallest hop is $c^2 h$. Derive the constants every tick so tuning in the Inspector works live.`,
    },
    {
      title: 'Smoothing and decay per second',
      md: md`\`lerp(a, b, 0.1)\` every frame converges twice as fast at 120 fps as at 60. Use the weight $1 - e^{-k\,\Delta t}$ instead: the gap shrinks by $e^{-kt}$ however time is sliced, with half-life $\ln 2 / k$. Knockback is a velocity decayed with \`move_toward\` at $f$ px/s²: it stops after $v/f$ s and $v^2/2f$ px.`,
    },
  ],
  api: [
    { name: 'CharacterBody2D.velocity', use: md`The body's velocity in px/s, read by \`move_and_slide()\`.` },
    { name: 'move_and_slide()', use: md`Move by \`velocity * delta\`, slide along surfaces; no arguments in Godot 4.` },
    { name: 'is_on_floor(), is_on_wall()', use: md`Contact results of the last \`move_and_slide()\` (Grounded mode for floors).` },
    { name: 'motion_mode', use: md`*Floating* for top-down, *Grounded* (with \`up_direction\`) for side view.` },
    { name: 'move_and_collide(motion)', use: md`Move by an explicit displacement and stop at the first hit; for bounces.` },
    { name: 'get_real_velocity()', use: md`The velocity the body actually moved with after sliding.` },
    { name: 'Vector2.move_toward(), move_toward()', use: md`Constant-rate approach: acceleration, friction, knockback decay.` },
    { name: 'exp(-k * delta)', use: md`Frame-rate independent damping and smoothing weights.` },
    { name: 'RigidBody2D.apply_central_impulse()', use: md`Kick a physics-simulated prop such as a crate or barrel.` },
    { name: 'Engine.physics_ticks_per_second', use: md`The fixed tick rate, 60 by default (*Physics → Common*).` },
  ],
  formulas: [
    { name: 'Semi-implicit Euler', tex: md`\mathbf{v} \leftarrow \mathbf{v} + \mathbf{a}\,\Delta t, \qquad \mathbf{p} \leftarrow \mathbf{p} + \mathbf{v}\,\Delta t` },
    { name: 'Jump from height h and time to apex t', tex: md`g = \frac{2h}{t^2}, \qquad v_0 = \frac{2h}{t}` },
    { name: 'Fall time with gravity multiplier m', tex: md`t_{\text{fall}} = \frac{t}{\sqrt{m}}` },
    { name: 'Smallest hop with jump cut c', tex: md`h_{\min} = c^2 h` },
    { name: 'Frame-rate independent smoothing', tex: md`w = 1 - e^{-k\,\Delta t}, \qquad t_{1/2} = \frac{\ln 2}{k}` },
    { name: 'Stopping distance at deceleration f', tex: md`d = \frac{v^2}{2f}, \qquad t = \frac{v}{f}` },
    { name: 'Launch velocity to land in time T', tex: md`\mathbf{v}_0 = \frac{\mathbf{d}}{T} - \tfrac12\,\mathbf{g}\,T` },
  ],
  numbers: [
    ['Physics ticks', '60 per second, 16.7 ms each'],
    ['Kai side jump', '40 px, 0.35 s: g ≈ 653 px/s², v₀ ≈ 229 px/s'],
    ['Top-down hop (fake z)', '20 px, 0.25 s: g = 640 px/s², v₀ = 160 px/s'],
    ['Knockback', '180 px/s at 900 px/s²: 0.2 s, 18 px'],
    ['Jump cut 0.5', 'smallest hop = 25% of full height'],
  ],
  snippets: [
    { title: 'A jump tuned from height and time', file: 'scripts/platformer_jump.gd', code: JUMPER },
    { title: 'Smoothing, knockback and lobs', code: DECAY, fragment: true },
  ],
  pitfalls: [
    md`\`velocity = input * speed * delta\` before \`move_and_slide()\`: the body crawls; \`move_and_slide\` applies \`delta\` itself.`,
    md`Moving physics bodies in \`_process\`: the motion follows the render rate; use \`_physics_process\`.`,
    md`Reading \`velocity.y\` after \`move_and_slide()\` to bounce: it has been zeroed on landing; store it first.`,
    md`Forgetting that up is $-y$: a jump velocity is negative, gravity is positive.`,
    md`A top-down \`CharacterBody2D\` left in *Grounded* mode treats upward-facing wall edges as floors; set *Motion Mode* to *Floating*.`,
  ],
  lessons: ['m02-1', 'm02-2', 'm02-3', 'c03-1', 'c03-3', 'g01-3', 'k01-2'],
  figure: { type: 'math.jumplab', height: 48, timeToApex: 0.4, fallMultiplier: 1 },
};
