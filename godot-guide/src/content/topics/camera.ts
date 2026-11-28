import { md, gd } from '../types';
import type { Topic } from '../topics';

const GAME_CAMERA = gd`
class_name GameCamera
extends Camera2D
## Follows a target with smoothing and a look-ahead, limited to the room's tiles,
## with trauma-based shake on the offset.

@export var target: Node2D
## How far ahead of the target the camera aims at full walking speed, px.
@export var look_ahead := 24.0
## How quickly the look-ahead follows a change of direction, 1/s.
@export var look_ahead_rate := 3.0
@export var walk_speed := 90.0
@export var max_shake := Vector2(8, 6)
@export var shake_decay := 1.5
@export_range(0.0, 1.0) var shake_scale := 1.0  ## 0 turns shake off (options menu)

var trauma := 0.0
var _look := Vector2.ZERO
var _time := 0.0
var _noise := FastNoiseLite.new()


func _ready() -> void:
    # Same clock as the player, so the two never drift apart by a frame.
    process_callback = Camera2D.CAMERA2D_PROCESS_PHYSICS
    position_smoothing_enabled = true
    position_smoothing_speed = 5.0
    _noise.noise_type = FastNoiseLite.TYPE_PERLIN
    _noise.frequency = 1.0


func add_trauma(amount: float) -> void:
    trauma = minf(trauma + amount, 1.0)


func _physics_process(delta: float) -> void:
    if target == null:
        return
    var body := target as CharacterBody2D
    var velocity := body.velocity if body else Vector2.ZERO
    var wanted := (velocity / walk_speed).limit_length(1.0) * look_ahead
    _look = _look.lerp(wanted, 1.0 - exp(-look_ahead_rate * delta))
    global_position = target.global_position + _look

    _time += delta
    trauma = maxf(trauma - shake_decay * delta, 0.0)
    var shake := trauma * trauma * shake_scale
    offset = Vector2(
        max_shake.x * shake * _noise.get_noise_2d(_time * 20.0, 0.0),
        max_shake.y * shake * _noise.get_noise_2d(_time * 20.0, 100.0)
    ).round()  # whole pixels, so the 320x180 image does not shimmer


## Limit the view to the used rectangle of a tile layer.
func fit_to(map: TileMapLayer) -> void:
    var used := map.get_used_rect()
    var tile := map.tile_set.tile_size
    var origin := map.global_position
    limit_left = int(origin.x) + used.position.x * tile.x
    limit_top = int(origin.y) + used.position.y * tile.y
    limit_right = int(origin.x) + used.end.x * tile.x
    limit_bottom = int(origin.y) + used.end.y * tile.y


## Jump to the target without smoothing: call after placing the player in a new room.
func snap_to_target() -> void:
    if target:
        _look = Vector2.ZERO
        global_position = target.global_position
        reset_smoothing()
`;

export const TOPIC: Topic = {
  id: 'camera',
  blurb: md`The \`GameCamera\` decides which 320×180 slice of a room the player sees: it follows Kai with smoothing and a look-ahead, stays inside the room's limits, snaps to whole pixels, and shakes on heavy hits.`,
  keyIdeas: [
    {
      title: 'What the camera shows',
      md: md`The current \`Camera2D\` centres the view on its position; at zoom 1 with the 320×180 viewport the view is 320×180 world pixels. **Limits** (\`limit_left\`…\`limit_bottom\`) keep the view inside the room; set them from \`Ground.get_used_rect()\` times the tile size so a resized room updates its own camera.`,
    },
    {
      title: 'Smoothing, drag and look-ahead',
      md: md`**Smoothing** eases the view toward the camera's position (higher speed is tighter). **Drag margins** leave the view still until the position leaves a box around the centre; margins are fractions of half the screen, so 0.2 on a 320 px view gives 32 px each side. **Look-ahead** moves the position ahead of the player by velocity, eased with $1 - e^{-k\,\Delta t}$.`,
    },
    {
      title: 'Stay on the pixel grid',
      md: md`Smoothing puts the camera at positions like x = 103.4, and sprites round differently against the background, shimmering by a pixel. Turn on *Rendering → 2D → Snap → Snap 2D Transforms to Pixel* (Advanced Settings), update the camera in physics with \`process_callback\`, and round the shake offset.`,
    },
    {
      title: 'Follow zones or screen by screen',
      md: md`Following, limited to the current zone, suits the overworld: exploration feels continuous. Screen by screen snaps the position to the centre of the 320×180 cell containing the player, \`(pos / screen).floor() * screen + screen / 2\`, and smoothing turns the cut into a pan: right for puzzle rooms where every screen is composed.`,
    },
    {
      title: 'Shake with trauma',
      md: md`Hits add trauma (light 0.3, heavy 0.6, capped at 1), trauma decays per second, and the \`offset\` is max offset times trauma squared times smooth noise. Squaring keeps small hits subtle. Use \`offset\`, not \`position\`, so shake never fights the follow logic, and expose a shake scale in the options menu.`,
    },
  ],
  api: [
    { name: 'Camera2D.limit_left / top / right / bottom', use: md`Pixel bounds the view never crosses.` },
    { name: 'position_smoothing_enabled / _speed', use: md`Built-in easing toward the camera's position.` },
    { name: 'drag_horizontal_enabled, drag_left_margin…', use: md`A dead zone around the view centre, in fractions of half the screen.` },
    { name: 'process_callback', use: md`\`CAMERA2D_PROCESS_PHYSICS\` when following a \`CharacterBody2D\`.` },
    { name: 'reset_smoothing()', use: md`Jump the view to the current position: room arrivals, respawns.` },
    { name: 'offset', use: md`Shift the view without moving the camera: shake, cutscene nudges.` },
    { name: 'zoom', use: md`Keep at (1, 1) for pixel art; whole-number zooms only.` },
    { name: 'make_current(), enabled', use: md`Choose which camera is active in a scene with several.` },
    { name: 'get_screen_center_position()', use: md`Where the view is centred after smoothing and limits.` },
    { name: 'limit_smoothed', use: md`Ease into limits instead of stopping hard at them.` },
  ],
  formulas: [
    { name: 'Drag box half-size', tex: md`\Delta x = m_x \cdot \tfrac{W}{2}, \qquad \Delta y = m_y \cdot \tfrac{H}{2}` },
    { name: 'Look-ahead', tex: md`\mathbf{l}_{\text{target}} = \operatorname{limit}\!\left(\frac{\mathbf{v}}{v_{\text{walk}}},\ 1\right) L, \qquad w = 1 - e^{-k\,\Delta t}` },
    { name: 'Screen-by-screen centre', tex: md`\mathbf{c} = \left\lfloor \frac{\mathbf{p}}{\mathbf{s}} \right\rfloor \mathbf{s} + \frac{\mathbf{s}}{2}` },
    { name: 'Shake offset', tex: md`\mathbf{o} = \mathbf{o}_{\max}\cdot \text{trauma}^2 \cdot \text{noise}(t)` },
  ],
  numbers: [
    ['View', '320×180 at zoom 1'],
    ['Smoothing speed', '5 (follow), 8 (screen pans)'],
    ['Drag margins', '0.15 (24 px × 13.5 px)'],
    ['Look-ahead', '24 px at walking speed, rate 3/s'],
    ['Shake', 'max 8×6 px, decay 1.5/s'],
  ],
  snippets: [{ title: 'GameCamera: follow, look-ahead, limits, shake', file: 'scripts/game_camera.gd', code: GAME_CAMERA }],
  pitfalls: [
    md`Sprites jitter by a pixel while the camera moves: the camera updates in idle frames while the player moves in physics, or pixel snapping is off.`,
    md`The camera glides in from its editor position on room entry: call \`reset_smoothing()\` after placing the player.`,
    md`Shake written to \`position\` fights smoothing and limits; write it to \`offset\`.`,
    md`Fractional zoom on pixel art distorts pixels; change the room size, not the zoom.`,
    md`A plain \`lerp(a, b, 0.1)\` look-ahead eases twice as fast at 120 Hz as at 60 Hz.`,
  ],
  lessons: ['c04-3', 'c01-3', 'm03-3', 'k01-2', 'm02-3'],
  figure: { type: 'core.camera', mode: 'follow' },
};
