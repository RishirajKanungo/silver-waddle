import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'combat',
  blurb: md`How a swing becomes a hit that feels heavy: frame data, \`Hitbox\` → \`Hurtbox\` → \`HitData\`, then hitstop, shake, knockback, flash, sparks, numbers and sound. Every attack in Shardbound, from Kai's slash to the golem's slam, goes through this one path.`,
  keyIdeas: [
    {
      title: 'Startup, active, recovery',
      md: md`An attack is three frame counts at 60 Hz. **Startup** (no hitbox, the telegraph), **active** (hitbox on), **recovery** (locked out). Short startup reads as responsive, long recovery makes a miss costly. One frame is 16.7 ms. Key the hitbox in the attack's \`AnimationPlayer\` at $\text{startup}/60$ s and off at $(\text{startup}+\text{active})/60$ s; \`AttackData.cancel_frame\` sets when the next hit of the string may start.`,
    },
    {
      title: 'One hit path',
      md: md`A \`Hitbox\` (Area2D, layer \`player_hitbox\` 5 or \`enemy_hitbox\` 6, no mask) carries a fresh \`HitData\` made by \`prepare()\` at the start of each swing. A \`Hurtbox\` (no layer, mask = the opposing hitbox layer) emits \`hurt(hit)\`. \`Character._on_hurt\` applies damage, flash and knockback, then emits \`Events.hit_landed\`. Abilities send their hits through the same \`Hurtbox\`.`,
    },
    {
      title: 'Hitstop freezes both sides',
      md: md`On contact, freeze attacker and target for 4 frames (light) or 7 (heavy) with \`process_mode = PROCESS_MODE_DISABLED\`, and wake them with a timer that ignores time scale. Everyone else keeps moving, which is what makes the impact read. Use an id counter so an older hitstop cannot end a newer one.`,
    },
    {
      title: 'Trauma-based shake',
      md: md`Hits add trauma (0.2 light, 0.45 heavy, capped at 1). Trauma decays linearly (1.5 per second); the camera offset is noise × \`max_offset\` × trauma². Squaring keeps small hits subtle and stacks big ones. Round the offset to whole pixels.`,
    },
    {
      title: 'Feedback is a listener',
      md: md`One \`HitFeedback\` node per level connects to \`Events.hit_landed\` and spawns everything else: spark at the contact point, rising damage number, \`sfx_hit\` with ±6% pitch, \`sfx_crit\` layered on heavy hits. Attackers and targets know nothing about feedback, so tuning it never touches combat code.`,
    },
  ],
  api: [
    { name: 'Area2D.area_entered', use: md`How a \`Hurtbox\` detects a \`Hitbox\`. Fires once per overlap start.` },
    { name: 'CollisionShape2D.set_deferred("disabled", …)', use: md`Turn a hitbox on or off safely from inside physics callbacks.` },
    { name: 'AnimationPlayer', use: md`Keys sprite frame, hitbox \`disabled\`, swing sound and Call Method tracks on exact frames.` },
    { name: 'Node.process_mode', use: md`\`PROCESS_MODE_DISABLED\` freezes one character for hitstop; \`PROCESS_MODE_INHERIT\` resumes.` },
    { name: 'SceneTree.create_timer(t, true, false, true)', use: md`A timer that runs while paused and ignores \`Engine.time_scale\` (last argument): ends hitstop in real time.` },
    { name: 'Camera2D.offset', use: md`Where shake goes: moves the view without moving the camera's follow position.` },
    { name: 'FastNoiseLite.get_noise_2d()', use: md`Smooth noise in about −1..1 for shake; two rows give independent x and y.` },
    { name: 'create_tween()', use: md`Hit flash (\`shader_parameter/flash\` 1 → 0 over 0.12 s) and damage-number rise.` },
    { name: 'Vector2.move_toward()', use: md`Knockback slide: velocity toward zero at a fixed friction per second.` },
    { name: 'Events.hit_landed(hit, target)', use: md`The course's signal for a connected hit; feedback, ATB and limit gauges listen to it.` },
  ],
  formulas: [
    { name: 'Frames to time', tex: md`t_{\text{ms}} = \text{frames} \times \frac{1000}{60} \approx \text{frames} \times 16.67`, note: md`Kai's first slash: 5 + 3 + 14 = 22 frames ≈ 367 ms, about 2.7 slashes per second.` },
    { name: 'Shake offset', tex: md`\text{offset} = \text{noise}(t f) \cdot \text{max\_offset} \cdot \text{trauma}^2` },
    { name: 'Knockback slide distance', tex: md`d = \frac{v_0^2}{2\,a}`, note: md`180 px/s against 900 px/s² of friction slides 18 px.` },
  ],
  numbers: [
    ['One frame at 60 Hz', '16.7 ms'],
    ['Hitstop, light / heavy', '4 / 7 frames'],
    ['Trauma, light / heavy hit', '0.2 / 0.45'],
    ['Trauma decay', '1.5 per second'],
    ['Max shake offset', '(6, 4) px'],
    ['Hit flash', '0.12 s'],
    ['Hurt state', '0.25 s, friction 900 px/s²'],
    ['Damage number', 'rises 14 px in 0.45 s'],
  ],
  snippets: [
    {
      title: 'Hitstop and flash on Character',
      file: 'scripts/character.gd',
      fragment: true,
      code: gd`
var _hitstop_id := 0
var _flash_tween: Tween


## Freeze this character for duration seconds of real time.
func hitstop(duration: float) -> void:
    _hitstop_id += 1
    var id := _hitstop_id
    process_mode = Node.PROCESS_MODE_DISABLED
    await get_tree().create_timer(duration, true, false, true).timeout
    if id == _hitstop_id:  # a newer hitstop started meanwhile: let it end the freeze
        process_mode = Node.PROCESS_MODE_INHERIT


func flash(duration := 0.12) -> void:
    var mat := sprite.material as ShaderMaterial
    if mat == null:
        return
    if _flash_tween:
        _flash_tween.kill()
    mat.set_shader_parameter("flash", 1.0)
    _flash_tween = create_tween()
    _flash_tween.tween_property(mat, "shader_parameter/flash", 0.0, duration)
`,
    },
    {
      title: 'A shaking camera',
      file: 'scripts/shake_camera.gd',
      code: gd`
class_name ShakeCamera
extends Camera2D
## Hits add trauma, trauma decays, and the offset grows with trauma squared.

@export var max_offset := Vector2(6.0, 4.0)
@export var decay := 1.5
@export var frequency := 30.0

var trauma := 0.0
var _noise := FastNoiseLite.new()
var _time := 0.0


func _ready() -> void:
    _noise.frequency = 1.0


func add_trauma(amount: float) -> void:
    trauma = minf(trauma + amount, 1.0)


func _process(delta: float) -> void:
    _time += delta
    trauma = maxf(trauma - decay * delta, 0.0)
    var shake := trauma * trauma
    var wobble := Vector2(_noise.get_noise_2d(_time * frequency, 0.0), _noise.get_noise_2d(_time * frequency, 100.0))
    offset = (wobble * max_offset * shake).round()  # whole pixels
`,
    },
  ],
  pitfalls: [
    md`The same swing hits twice: the \`Hitbox\` stayed on past its active frames, or \`exit()\` of the attack state did not call \`hitbox.set_active(false)\`.`,
    md`Hitstop lasts ten times too long in tactical mode: the wake-up timer was created without \`ignore_time_scale\`, so \`Engine.time_scale = 0.1\` stretched it.`,
    md`Hitstop waits in \`_process\` on the frozen character: a disabled node does not process, so it never wakes. Wait on a \`SceneTree\` timer instead.`,
    md`Layers and masks swapped: a \`Hitbox\` needs a layer and no mask; a \`Hurtbox\` needs a mask and no layer.`,
    md`Spark or number added as a child of the target: it is frozen by hitstop and freed when the enemy dies. Add it to \`get_tree().current_scene\`.`,
    md`Knockback fights walking friction: leaving Hurt while still sliding hands the velocity to Idle's friction. Wait until velocity reaches zero.`,
    md`Reusing one \`HitData\` across swings: call \`hitbox.prepare()\` at the start of every swing so knockback follows the new facing.`,
  ],
  lessons: ['k01-2', 'k01-1', 'k01-3', 'c05-3', 'm03-3', 'm02-3', 'c02-2'],
  figure: { type: 'combat.hit', mode: 'feel' },
};
