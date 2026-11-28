import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'lighting',
  blurb: md`A dark dungeon lit by torches and the party's own glow, a day/night tint over the town, and the \`Transitions\` autoload that covers the screen with a fade or a circle wipe while the room changes behind it.`,
  keyIdeas: [
    {
      title: 'Darken, then add light back',
      md: md`A \`CanvasModulate\` multiplies everything on its canvas layer (\`#2e3448\` makes a dungeon dark). \`PointLight2D\` nodes add light with a \`texture\` (a radial \`GradientTexture2D\`, white centre to black edge), \`color\`, \`energy\` and \`texture_scale\`. Final colour ≈ albedo × (modulate + lights), so a torch only shows where the modulate is dark.`,
    },
    {
      title: 'Layers keep the HUD bright',
      md: md`\`CanvasModulate\` affects only its own canvas layer, Controls included. The HUD, dialogue and pause menu live on separate \`CanvasLayer\`s and stay at full brightness in a dark room. For shadows, add \`LightOccluder2D\` nodes or occlusion shapes on TileSet tiles and enable *Shadow* on the light.`,
    },
    {
      title: 'Flicker and time of day',
      md: md`Torch flicker: \`energy = base + flicker × noise(t × speed)\` with \`FastNoiseLite.get_noise_1d\`, smooth where \`randf()\` would strobe. Day/night: a \`Gradient\` sampled by the hour (offset 0 midnight, 0.5 noon) drives the \`CanvasModulate.color\`; 24 game hours in 12 real minutes.`,
    },
    {
      title: 'Cover, swap, uncover',
      md: md`\`Transitions\` is a \`CanvasLayer\` autoload at layer 100 with \`PROCESS_MODE_ALWAYS\` and a full-screen black \`ColorRect\`. \`go_to_scene()\` pauses the tree, tweens the cover in (alpha or a circle-wipe uniform, 0.4 s), calls \`change_scene_to_file()\`, waits one \`process_frame\` for the new scene, unpauses and uncovers. An \`is_busy\` flag ignores a second door.`,
    },
    {
      title: 'Arrive at the right door',
      md: md`Before changing scene, store the target spawn name on the autoload (\`Transitions.spawn_name\`). The new room's \`_ready()\` finds the \`Marker2D\` with that name under its \`Spawns\` node and puts the player there, warning if it is missing. The door that sends you must not overlap the spawn point, or you bounce back.`,
    },
  ],
  api: [
    { name: 'CanvasModulate', use: md`Tint an entire canvas layer: darkness, dusk, a red alarm.` },
    { name: 'PointLight2D', use: md`\`texture\`, \`color\`, \`energy\`, \`texture_scale\`, \`blend_mode\`, *Shadow → Enabled*.` },
    { name: 'DirectionalLight2D', use: md`One light from a direction across the whole canvas, for sun-cast shadows.` },
    { name: 'LightOccluder2D + OccluderPolygon2D', use: md`Cast shadows from walls and pillars.` },
    { name: 'GradientTexture2D (Fill: Radial)', use: md`The usual light texture; 128×128 with fill from (0.5, 0.5) to (1, 0.5).` },
    { name: 'Gradient.sample(offset)', use: md`Colour at a point in 0..1, for the day/night tint.` },
    { name: 'FastNoiseLite.get_noise_1d()', use: md`Smooth flicker in about −1..1.` },
    { name: 'SceneTree.change_scene_to_file()', use: md`Swap rooms; the new scene enters the tree at the end of the frame.` },
    { name: 'await get_tree().process_frame', use: md`Wait until the new scene exists before uncovering.` },
    { name: 'CanvasItem.get_global_transform_with_canvas()', use: md`A body's screen position, for the circle-wipe centre.` },
  ],
  formulas: [
    { name: 'Lit colour (Add blend)', tex: md`c_{\text{out}} \approx c_{\text{albedo}} \cdot \left(m + \textstyle\sum_i e_i\, \ell_i\right)`, note: md`$m$ the modulate colour, $e_i$ each light's energy, $\ell_i$ its texture value at the pixel.` },
    { name: 'Torch energy', tex: md`E(t) = E_0 + f \cdot \text{noise}(s\,t)` },
    { name: 'Circle wipe radius', tex: md`r = (1 - p)\,\sqrt{a^2 + 1}`, note: md`In screen heights, with $a$ the aspect ratio: at $p = 1$ the circle has closed.` },
  ],
  numbers: [
    ['Dungeon modulate', '#2e3448'],
    ['Light texture', '128×128 radial gradient'],
    ['Party light', 'energy about 0.6, slightly blue'],
    ['Torch flicker', 'base 1.0 ± 0.25, speed 8'],
    ['Day length', '12 real minutes'],
    ['Transition', '0.4 s, sine in-out'],
    ['Transitions layer', '100'],
  ],
  snippets: [
    {
      title: 'Torch flicker',
      file: 'scripts/torch_light.gd',
      code: gd`
extends PointLight2D
## Energy wanders around base_energy, driven by smooth noise.

@export var base_energy := 1.0
@export var flicker := 0.25
@export var speed := 8.0

var _noise := FastNoiseLite.new()
var _time := 0.0


func _ready() -> void:
    _noise.seed = randi()  # torches side by side should not pulse together
    _noise.frequency = 1.0


func _process(delta: float) -> void:
    _time += delta
    energy = base_energy + flicker * _noise.get_noise_1d(_time * speed)
`,
    },
    {
      title: 'Cover, change scene, uncover',
      file: 'scripts/autoload/transitions.gd',
      fragment: true,
      code: gd`
func go_to_scene(path: String, style := "circle", center := Vector2(0.5, 0.5), duration := 0.4) -> void:
    if is_busy:
        return  # a second door touched mid-transition
    is_busy = true
    get_tree().paused = true  # gameplay stops; this autoload keeps running
    await _play(style, center, duration, true)
    get_tree().change_scene_to_file(path)
    await get_tree().process_frame  # the new scene enters the tree at the end of the frame
    get_tree().paused = false
    await _play(style, center, duration, false)
    is_busy = false
`,
    },
    {
      title: 'Circle wipe',
      file: 'assets/shaders/circle_wipe.gdshader',
      lang: 'shader',
      code: gd`
shader_type canvas_item;

uniform float progress : hint_range(0.0, 1.0) = 0.0; // 0 = clear, 1 = covered
uniform vec2 center = vec2(0.5, 0.5);
uniform float aspect = 1.7778;

void fragment() {
    vec2 d = (UV - center) * vec2(aspect, 1.0);
    float radius = (1.0 - progress) * length(vec2(aspect, 1.0));
    COLOR = vec4(0.0, 0.0, 0.0, step(radius, length(d)));
}
`,
    },
  ],
  pitfalls: [
    md`The HUD goes dark in the dungeon: it is on the same canvas layer as the \`CanvasModulate\`. Move it under a \`CanvasLayer\`.`,
    md`A torch shows nothing in the town at noon: the modulate is white, so added light barely changes the picture. Lights matter in dark scenes.`,
    md`The transition freezes half-way: the autoload inherited the pause it set. Give it \`PROCESS_MODE_ALWAYS\`.`,
    md`Flicker from \`randf()\` every frame strobes; sample noise over time.`,
    md`The player spawns on the door and is sent straight back: put the spawn marker a tile away from the trigger.`,
    md`A bare \`change_scene_to_file()\` shows the frame or two the new room takes to load as a hitch; cover the screen first and uncover after \`process_frame\`.`,
  ],
  lessons: ['p01-3', 'c04-2', 'm03-3', 'p01-2'],
  figure: { type: 'ship.lighting', mode: 'lighting' },
};
