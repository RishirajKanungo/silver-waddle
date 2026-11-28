import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'particles',
  blurb: md`Dust at Kai's feet, sparks on a hit, shards when ice shatters: \`GPUParticles2D\` with a \`ParticleProcessMaterial\` for clouds of small sprites, and hand-drawn one-shot \`AnimatedSprite2D\` effects (\`fx_hit\`, \`fx_slash\`) for the frames that need to read exactly.`,
  keyIdeas: [
    {
      title: 'amount and lifetime set the rate',
      md: md`A particle node owns \`amount\` slots and emits them over a cycle of \`lifetime\` seconds, reusing each slot when its particle dies. The emission rate is $\text{amount}/\text{lifetime}$ per second and at most \`amount\` are alive at once. Want 24 puffs per second living 0.75 s? \`amount\` = 18.`,
    },
    {
      title: 'Burst or stream',
      md: md`\`explosiveness\` 0 spreads emissions evenly over the cycle (a stream); 1 releases them all at once (a burst). \`one_shot\` plays one cycle and stops; \`restart()\` plays it again; the \`finished\` signal fires when the last particle dies, so a spawned burst can \`queue_free()\` itself. Setting \`emitting = false\` lets live particles finish instead of vanishing.`,
    },
    {
      title: 'The process material is kinematics',
      md: md`\`direction\` and \`spread\` (degrees either side), \`initial_velocity_min/max\` (px/s), \`gravity\` (px/s², a \`Vector3\`), \`damping\` (px/s² of slowdown), scale and colour over the lifetime through a \`color_ramp\` gradient that fades to transparent. The default gravity $(0, -9.8, 0)$ is for 3D; in 2D, $+y$ is down, so falling sparks use $(0, 300, 0)$.`,
    },
    {
      title: 'Local coords decide who owns the cloud',
      md: md`With *Drawing → Local Coords* on, live particles move with the node: right for an aura, wrong for dust, which then sticks to Kai as a cloud. Turn it off for trails and dust so particles stay where they were emitted.`,
    },
    {
      title: 'Spawn effects into the level',
      md: md`Add a burst to \`get_tree().current_scene\`, not to the enemy: an enemy that dies on this hit would free its sparks too, and hitstop would freeze them. \`GPUParticles2D\` is the default; \`CPUParticles2D\` uses the same settings on the node, suits a few dozen particles and any renderer, and the editor converts between them.`,
    },
  ],
  api: [
    { name: 'GPUParticles2D', use: md`Default emitter; settings in its \`process_material\`.` },
    { name: 'CPUParticles2D', use: md`CPU emitter with settings on the node; \`restart()\` for a one-shot puff.` },
    { name: 'ParticleProcessMaterial', use: md`Direction, spread, velocity, gravity, damping, scale and colour curves.` },
    { name: 'amount / lifetime / explosiveness', use: md`Slots, seconds each lives, burst (1) or stream (0).` },
    { name: 'one_shot / emitting / restart()', use: md`Play once; start or stop emitting; replay from the start.` },
    { name: 'finished (signal)', use: md`All particles of a one-shot are dead: free the node.` },
    { name: 'local_coords', use: md`Off for dust and trails, on for effects that follow the node.` },
    { name: 'color_ramp (GradientTexture1D)', use: md`Colour and alpha over life; end at transparent.` },
    { name: 'AnimatedSprite2D + animation_finished', use: md`Hand-drawn one-shot effects (\`fx_hit\`, \`fx_explosion\`); untick Loop.` },
    { name: 'PointLight2D', use: md`A short flash of light with a burst; tween \`energy\` to 0.` },
  ],
  formulas: [
    { name: 'Emission rate', tex: md`r = \frac{\text{amount}}{\text{lifetime}}` },
    { name: 'Rise height with gravity and damping', tex: md`h = \frac{v_0^2}{2\,(g + d)}`, note: md`A spark at 120 px/s against $g = 300$ and $d = 120$ rises about 17 px.` },
  ],
  numbers: [
    ['Dust', 'amount 8, lifetime 0.5, spread 60, velocity 8–16, damping 20'],
    ['Dust gravity', '(0, −10, 0): drifts up'],
    ['Turn puff (CPU)', 'amount 6, lifetime 0.35, one shot, explosiveness 1'],
    ['Sparks', 'amount 14, lifetime 0.35, explosiveness 1, spread 180'],
    ['Spark motion', 'velocity 60–130, gravity (0, 300, 0), damping 120'],
    ['Dust threshold', 'emit above 30 px/s'],
  ],
  snippets: [
    {
      title: 'A self-freeing burst',
      file: 'scripts/fx/spark_burst.gd',
      code: gd`
extends GPUParticles2D
## scenes/fx/spark_burst.tscn: spawn it, it plays once, then frees itself.


func _ready() -> void:
    one_shot = true
    emitting = true
    finished.connect(queue_free)
`,
    },
    {
      title: 'Sparks on every hit',
      file: 'scripts/hit_sparks.gd',
      code: gd`
extends Node
## Child of an enemy: spawns sparks where its Hurtbox is hit.

const SPARKS := preload("res://scenes/fx/spark_burst.tscn")

@export var hurtbox: Hurtbox


func _ready() -> void:
    hurtbox.hurt.connect(_on_hurt)


func _on_hurt(_hit: HitData) -> void:
    var fx := SPARKS.instantiate() as GPUParticles2D
    # into the level, so the sparks outlive an enemy that dies on this hit
    get_tree().current_scene.add_child(fx)
    fx.global_position = hurtbox.global_position
`,
    },
  ],
  pitfalls: [
    md`Sparks fly upward: the default gravity is \`(0, -9.8, 0)\` for 3D. Use a positive y.`,
    md`Dust is a cloud glued to Kai: *Local Coords* is on. Turn it off.`,
    md`A one-shot never appears: with *One Shot* on, *Emitting* must start off and \`restart()\` plays it.`,
    md`A burst comes out as a short stream: \`explosiveness\` is 0. Set it to 1.`,
    md`Particles vanish when the character stops: setting \`visible = false\` hides live ones; set \`emitting = false\` instead.`,
    md`Sparks pop out of a dying enemy and disappear with it: spawn them into \`current_scene\`.`,
  ],
  lessons: ['p01-3', 'k01-3', 'c02-3'],
  figure: { type: 'ship.particles' },
};
