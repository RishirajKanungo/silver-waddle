import { md, gd } from '../types';
import type { Topic } from '../topics';

const PANEL = gd`
extends Control
## A menu panel that slides in with a small overshoot and fades in, then slides out.
## Keep it directly under a CanvasLayer, not inside a Container (containers set position).

@export var shown_x := 16.0
@export var slide_time := 0.35

var _tween: Tween


func show_panel() -> void:
    _restart_tween()
    show()
    position.x = -size.x
    modulate.a = 0.0
    _tween.set_parallel(true)  # both properties animate at the same time
    _tween.tween_property(self, "position:x", shown_x, slide_time).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
    _tween.tween_property(self, "modulate:a", 1.0, slide_time * 0.5)


func hide_panel() -> void:
    _restart_tween()
    _tween.tween_property(self, "position:x", -size.x, 0.2).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
    _tween.tween_callback(hide)  # sequential by default: runs after the slide


func _restart_tween() -> void:
    # A new animation replaces the old one; two tweens on one property would fight.
    if _tween:
        _tween.kill()
    _tween = create_tween()
`;

const SPRING = gd`
extends Node2D
## Follows a target with a damped spring: frequency in Hz, damping ratio 0 (bounces forever)
## to 1 (no overshoot).

@export var target: Node2D
@export var frequency := 3.0
@export_range(0.0, 2.0) var damping_ratio := 0.4

var spring_velocity := Vector2.ZERO


func _physics_process(delta: float) -> void:
    if target == null:
        return
    var omega := TAU * frequency
    var accel := omega * omega * (target.global_position - global_position) - 2.0 * damping_ratio * omega * spring_velocity
    spring_velocity += accel * delta             # semi-implicit Euler: velocity first,
    global_position += spring_velocity * delta  # then position with the new velocity
`;

export const TOPIC: Topic = {
  id: 'curves',
  blurb: md`Curves shape how things move between two values: a menu that overshoots into place, a ghost HP bar that drains, a cursor that springs, shards that bob, a screen that shakes. Tweens cover fixed-length animations; springs, exponential smoothing and noise cover the rest.`,
  keyIdeas: [
    {
      title: 'A tween is lerp with an easing',
      md: md`Over a duration $D$, a tween sets \`value = lerp(a, b, f(τ/D))\`, where $f$ maps 0..1 to 0..1. *Transition* picks the shape (\`TRANS_QUAD\`, \`TRANS_CUBIC\`, \`TRANS_BACK\` overshoots, \`TRANS_ELASTIC\` wobbles) and *ease* picks the end that is slow: \`EASE_OUT\` starts fast and settles (UI arriving), \`EASE_IN\` starts slow (leaving), \`EASE_IN_OUT\` both.`,
    },
    {
      title: 'Tween housekeeping',
      md: md`\`create_tween()\` makes a tween bound to the node: it starts next frame and dies with the node. Steps run one after another; \`set_parallel(true)\` runs them together and \`chain()\` returns to sequence. Keep the tween in a variable and \`kill()\` it before starting a new one on the same property. \`await tween.finished\` waits for the end.`,
    },
    {
      title: 'Curve and Bezier paths',
      md: md`A \`Curve\` resource is a shape you draw in the Inspector and read with \`curve.sample(t)\`, for a dash's speed profile or a damage falloff. A quadratic Bezier bows a shot toward a control point: two lerps, then a lerp between them (De Casteljau). Put the control point to the side with \`(to - from).orthogonal()\`.`,
    },
    {
      title: 'Springs and smoothing for moving targets',
      md: md`When the target moves (a cursor row, a camera target), a fixed-length tween restarts awkwardly. A damped spring with frequency $f$ (Hz) and damping ratio $\zeta$ follows continuously: $\zeta < 1$ overshoots, $\zeta = 1$ settles fastest without overshoot. Without bounce, use the exponential weight $1 - e^{-k\,\Delta t}$.`,
    },
    {
      title: 'Waves, noise and trauma',
      md: md`\`A * sin(TAU * f * t + φ)\` bobs and pulses, with amplitude in px and frequency in Hz; offset the phase per object so they do not move in lockstep. \`randf()\` per frame jitters; \`FastNoiseLite\` gives smooth randomness. Screen shake adds trauma per hit, decays it per second, and offsets by $\text{trauma}^2$ times noise, so small hits barely shake.`,
    },
  ],
  api: [
    { name: 'create_tween()', use: md`A tween owned by this node; chain \`tween_property\` steps onto it.` },
    { name: 'tween_property(obj, "prop", to, sec)', use: md`Animate a property; subproperties with \`"position:x"\`, \`"modulate:a"\`.` },
    { name: '.set_trans() / .set_ease()', use: md`Shape of one step, e.g. \`TRANS_BACK\` + \`EASE_OUT\` for a pop.` },
    { name: '.from(v), .as_relative(), .set_delay(s)', use: md`Start value, relative change and delay for one step.` },
    { name: 'set_parallel(), chain(), tween_interval()', use: md`Run steps together, back in sequence, or wait.` },
    { name: 'tween_callback(callable)', use: md`Call a function at that point in the sequence, e.g. \`queue_free\`.` },
    { name: 'Tween.kill(), finished', use: md`Stop a running tween; signal emitted when all steps complete.` },
    { name: 'Curve.sample(t)', use: md`Read an Inspector-drawn curve at $t$ in 0..1.` },
    { name: 'Vector2.bezier_interpolate()', use: md`Cubic Bezier point from two control points, an end and $t$.` },
    { name: 'FastNoiseLite.get_noise_2d(x, y)', use: md`Smooth noise in $-1$..1 for shake, flicker and wind.` },
    { name: 'ease(x, c), smoothstep(a, b, x)', use: md`Easing functions for hand-written interpolation.` },
  ],
  formulas: [
    { name: 'Eased interpolation', tex: md`\text{value}(\tau) = \operatorname{lerp}\!\big(a,\ b,\ f(\tau/D)\big)` },
    { name: 'Quadratic Bezier', tex: md`\mathbf{B}(t) = (1-t)^2\mathbf{p}_0 + 2t(1-t)\,\mathbf{p}_1 + t^2\mathbf{p}_2` },
    { name: 'Damped spring', tex: md`\ddot x = \omega^2(x_t - x) - 2\zeta\omega\,\dot x, \qquad \omega = 2\pi f` },
    { name: 'Exponential smoothing weight', tex: md`w = 1 - e^{-k\,\Delta t}` },
    { name: 'Sine wave', tex: md`y(t) = A\sin(2\pi f t + \varphi)` },
    { name: 'Trauma shake', tex: md`\text{offset} = \text{max\_offset}\cdot \text{trauma}^2 \cdot \text{noise}(t)`, note: md`Trauma is capped at 1 and decays linearly, e.g. 1.5 per second.` },
  ],
  numbers: [
    ['Menu slide in', '0.35 s, TRANS_BACK, EASE_OUT'],
    ['Menu slide out', '0.2 s, TRANS_QUAD, EASE_IN'],
    ['Spring cursor', '4 Hz, damping 0.45'],
    ['Shake', 'max 8×6 px, decay 1.5/s, light hit 0.3, heavy 0.6'],
    ['Floating bob', '0.5 Hz, 3 px'],
  ],
  snippets: [
    { title: 'Slide-in panel with tweens', file: 'ui/slide_panel.gd', code: PANEL },
    { title: 'Damped spring follow', file: 'scripts/spring_follow.gd', code: SPRING },
  ],
  pitfalls: [
    md`Starting a new tween on a property without killing the old one: both run and the value jitters between them.`,
    md`\`lerp(a, b, 0.1)\` per frame for smoothing: the speed depends on the frame rate; use \`1 - exp(-k * delta)\`.`,
    md`Tweening a Control inside a Container: the container resets its position every layout pass.`,
    md`Per-frame \`randf()\` for shake reads as noise on a TV; sample smooth noise and round the offset to whole pixels.`,
    md`Tweens on paused nodes stop; a pause-menu tween needs the node on *Always* or \`set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)\` on the tween.`,
  ],
  lessons: ['m03-1', 'm03-2', 'm03-3', 'm02-3', 'k01-2', 'r05-3', 'c04-3'],
  figure: { type: 'math.easing', trans: 'back', ease: 'out' },
};
