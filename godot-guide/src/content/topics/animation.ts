import { md, gd } from '../types';
import type { Topic } from '../topics';

const BUILD_FRAMES = gd`
@tool
extends EditorScript
## Builds a SpriteFrames resource from a character sheet: one animation per row, 32x32 frames.
## Attack frames are timed in physics ticks: the animation runs at 60 FPS and each frame's
## duration is its hold. Run with File > Run in the script editor.

const SHEET_PATH := "res://assets/characters/kai.png"
const OUT_PATH := "res://resources/kai_frames.tres"
const FRAME := Vector2i(32, 32)

## [name, row, frame count, frames per second, loops]
const ANIMS := [
    ["idle_down", 0, 2, 3.0, true], ["walk_down", 3, 4, 8.0, true],
    ["walk_side", 5, 4, 8.0, true], ["attack_side", 8, 4, 14.0, false],
]
## Holds in ticks: anticipation 6, swing 2, impact 4, recovery 8 = 20 ticks = 333 ms.
const HOLDS := {"attack_side": [6, 2, 4, 8]}


func _run() -> void:
    var sheet: Texture2D = load(SHEET_PATH)
    var frames := SpriteFrames.new()
    frames.remove_animation(&"default")
    for a in ANIMS:
        var anim := StringName(a[0])
        var row: int = a[1]
        var count: int = a[2]
        var in_ticks: bool = HOLDS.has(a[0])
        frames.add_animation(anim)
        frames.set_animation_speed(anim, 60.0 if in_ticks else a[3])
        frames.set_animation_loop(anim, a[4])
        for col in count:
            var atlas := AtlasTexture.new()
            atlas.atlas = sheet
            atlas.region = Rect2(Vector2(col * FRAME.x, row * FRAME.y), Vector2(FRAME))
            var duration: float = HOLDS[a[0]][col] if in_ticks else 1.0
            frames.add_frame(anim, atlas, duration)
    print("saved %s: %s" % [OUT_PATH, error_string(ResourceSaver.save(frames, OUT_PATH))])
`;

const PLAY = gd`
# Character.play_anim("walk") plays walk_side, walk_up or walk_down, falling back to the
# plain name (hurt, ko, enemy animations), and never restarts an animation already playing.
func play_anim(base: String) -> void:
    var anim := base + "_" + facing
    if not sprite.sprite_frames.has_animation(anim):
        anim = base
    if sprite.animation != anim or not sprite.is_playing():
        sprite.play(anim)
`;

export const TOPIC: Topic = {
  id: 'animation',
  blurb: md`Shardbound's characters are 32×32 frames on sheets with one animation per row. \`AnimatedSprite2D\` plays locomotion; an \`AnimationPlayer\` keys attacks so the frame, the hitbox and the sound share one timeline. Everything is timed in 60 Hz ticks.`,
  keyIdeas: [
    {
      title: 'Import pixel art cleanly',
      md: md`Set the project's default texture filter to *Nearest*, and in the Import dock use *Compress → Mode: Lossless* with mipmaps off. Frame $(\text{col}, \text{row})$ of a sheet with $c$ columns is index $\text{row}\cdot c + \text{col}$. \`Sprite2D\` shows one frame (\`hframes\`, \`vframes\`, \`frame\`); \`AnimatedSprite2D\` plays named animations from a \`SpriteFrames\`.`,
    },
    {
      title: 'Anchor at the feet',
      md: md`A character's position is where it stands: collisions and Y-sorting compare feet. With *Centered* on, a 32×32 frame draws pixel (16, 16) at the origin; Kai's feet are at (16, 30), so set *Offset* to (0, −14). Side frames face right; set \`flip_h\` for left.`,
    },
    {
      title: 'Time in ticks',
      md: md`One tick is $1000/60 \approx 16.7$ ms. At $f$ FPS a frame holds $60/f$ ticks. For hand-timed actions, set the animation speed to 60 FPS: each frame's *duration* is then its hold in ticks. A readable attack holds the anticipation, flashes the swing for 2 ticks, holds the contact and spends longest on follow-through: 6, 2, 4, 8 = 333 ms.`,
    },
    {
      title: 'AnimatedSprite2D or AnimationPlayer',
      md: md`\`AnimatedSprite2D\` + \`SpriteFrames\`: drawings only, quick to set up; idle, walk, effects. \`AnimationPlayer\`: keys any property and method on one timeline; attacks and abilities, where \`CollisionShape2D:disabled\` must flip on frame 5 and a sound must play on contact. Set its *Callback Mode → Process* to *Physics* so keys land on exact ticks.`,
    },
    {
      title: 'React to the animation',
      md: md`\`animation_finished\` fires when a non-looping animation ends: return to Idle after a hurt. \`frame_changed\` fires on every new frame: footsteps on contact frames. Do not restart the current animation each tick (\`play\` on the same name is a no-op, but \`stop()\` + \`play()\` is not). Sync walk speed with \`speed_scale\`.`,
    },
  ],
  api: [
    { name: 'AnimatedSprite2D.play(name)', use: md`Play a named animation from its \`sprite_frames\`.` },
    { name: 'animation, frame, is_playing()', use: md`What is showing now; compare before calling \`play\`.` },
    { name: 'animation_finished, frame_changed', use: md`Signals for "the swing ended" and "a foot landed".` },
    { name: 'speed_scale, flip_h, offset', use: md`Playback rate, mirroring for left, and the feet anchor.` },
    { name: 'SpriteFrames.add_frame(anim, tex, duration)', use: md`Build animations in code; \`duration\` is relative hold length.` },
    { name: 'set_animation_speed(), has_animation()', use: md`FPS per animation; check before playing a directional variant.` },
    { name: 'AtlasTexture', use: md`One region of a sheet as its own texture, for \`SpriteFrames\`.` },
    { name: 'Sprite2D.hframes / vframes / frame_coords', use: md`Slice a sheet and pick a cell; animate \`frame\` from an AnimationPlayer.` },
    { name: 'AnimationPlayer.play(), current_animation_length', use: md`Run a keyed timeline; length in seconds.` },
    { name: 'callback_mode_process', use: md`\`ANIMATION_CALLBACK_MODE_PROCESS_PHYSICS\` so keys follow physics ticks.` },
  ],
  formulas: [
    { name: 'Frame index on a sheet', tex: md`i = \text{row}\cdot c + \text{col}, \qquad \text{col} = i \bmod c, \quad \text{row} = \lfloor i / c \rfloor` },
    { name: 'Length of an animation', tex: md`t_{\text{ms}} = \frac{1000}{60}\sum_i h_i`, note: md`$h_i$ are the holds in ticks.` },
    { name: 'Feet offset (Centered on)', tex: md`\text{offset}_y = \frac{H}{2} - y_{\text{feet}}` },
  ],
  numbers: [
    ['Character frame', '32×32, 4 columns, 18 rows'],
    ['Feet pixel', '(16, 30) → Offset (0, −14)'],
    ['Idle / walk / attack', '3 / 8 / 14 FPS'],
    ['Attack holds', '6, 2, 4, 8 ticks = 333 ms'],
    ['One tick', '16.7 ms'],
    ['Animations', 'idle, walk, attack, dash (×3 dirs), jump_down/side, cast, hurt, ko, guard'],
  ],
  snippets: [
    { title: 'Build SpriteFrames from a sheet', file: 'scripts/tools/build_frames.gd', code: BUILD_FRAMES },
    { title: 'Directional animation helper', code: PLAY, fragment: true },
  ],
  pitfalls: [
    md`Blurry sprites: the texture filter is *Linear*, or the sheet was imported lossy with mipmaps.`,
    md`Feet floating or sinking: the sprite offset does not put the feet pixel on the origin, so Y-sorting and collisions look wrong.`,
    md`An attack AnimationPlayer left in *Idle* callback mode misses hitbox keys on high refresh rates.`,
    md`Calling \`stop()\` and \`play()\` every tick, or alternating two names, restarts the cycle so it never leaves frame 0.`,
    md`Waiting for \`animation_finished\` on a looping animation: it never fires.`,
  ],
  lessons: ['c01-2', 'k01-1', 'c01-3', 'c02-1', 'c02-3', 'c01-1'],
  figure: { type: 'core.pixelAnim', sheet: 'hero', anim: 'attack_side', timing: 'holds' },
};
