import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'audio',
  blurb: md`All sound goes through the \`Audio\` autoload and three buses (Master, Music, SFX): pooled sound effects with pitch variation, music that crossfades between areas, and volume sliders that convert to decibels.`,
  keyIdeas: [
    {
      title: 'Buses group sounds for mixing',
      md: md`Open the *Audio* panel at the bottom of the editor, **Add Bus** twice and name them \`Music\` and \`SFX\`, each sending to Master. The layout saves to \`default_bus_layout.tres\`. Every \`AudioStreamPlayer\` names its \`bus\`; a misspelt bus name falls back to Master. Options sliders set bus volumes, so music and effects are adjusted separately.`,
    },
    {
      title: 'Decibels are ratios',
      md: md`$\text{dB} = 20\log_{10}(\text{linear})$: 0 dB unchanged, −6 dB about half, −20 dB a tenth, −80 dB silent. Sliders and tweens work in **linear** amplitude, converted with \`linear_to_db()\` at the moment you write \`volume_db\`. Mute explicitly at 0, because $\log 0 = -\infty$.`,
    },
    {
      title: 'Play from the autoload, not the dying node',
      md: md`A sound player inside an enemy stops when the enemy is freed. The \`Audio\` autoload owns a pool of 8 \`AudioStreamPlayer\`s on the SFX bus; \`play_sfx(stream, pitch_jitter, volume_db)\` takes a free one, or steals the next in turn when all are busy. \`process_mode = PROCESS_MODE_ALWAYS\` keeps menu sounds and music running while paused.`,
    },
    {
      title: 'Vary pitch, layer impacts',
      md: md`Identical repeats sound mechanical, and simultaneous copies add up (+6 dB per doubling) and sound hollow. Randomise \`pitch_scale\` per play: ±10% for footsteps, ±8% for swings, ±3% for a crit so it stays recognisable. Heavy hits layer \`sfx_crit\` on top of \`sfx_hit\`. Footsteps play on the walk frames where a foot lands (\`frame_changed\`).`,
    },
    {
      title: 'Crossfade music with two players',
      md: md`Two music players swap roles: the new track starts at −80 dB, a parallel tween raises it from 0 to 1 linear while the old one falls to 0 over about 1 s, then the old player stops. Requesting the track already playing does nothing. Turn on looping in the **Import** dock and **Reimport**; it is an import setting.`,
    },
  ],
  api: [
    { name: 'AudioStreamPlayer', use: md`Plays one \`AudioStream\` into a bus; \`volume_db\`, \`pitch_scale\`, \`play()\`, \`finished\`.` },
    { name: 'AudioStreamPlayer2D', use: md`Adds distance attenuation and panning; rarely needed on a 320×180 screen.` },
    { name: 'AudioServer.get_bus_index(name)', use: md`Bus name → index for the calls below.` },
    { name: 'AudioServer.set_bus_volume_db()', use: md`Set a bus volume in dB (convert slider values first).` },
    { name: 'AudioServer.set_bus_mute()', use: md`Silence a bus at slider 0.` },
    { name: 'linear_to_db() / db_to_linear()', use: md`Convert between slider amplitude and decibels.` },
    { name: 'Tween.tween_method()', use: md`Fade in linear amplitude, writing \`volume_db\` through a converter.` },
    { name: 'AnimatedSprite2D.frame_changed', use: md`Trigger footsteps on contact frames.` },
    { name: 'AnimationPlayer Audio Playback track', use: md`Key \`sfx_swing\` one frame before an attack's active frames.` },
    { name: 'randf_range()', use: md`Pitch jitter per play.` },
    { name: 'Import dock → Loop', use: md`Loop music (WAV: *Loop Mode → Forward*; OGG: *Loop*), then **Reimport**.` },
  ],
  formulas: [
    { name: 'Linear to decibels', tex: md`\text{dB} = 20 \log_{10} v`, note: md`Slider 0.5 → −6.02 dB; slider 0.1 → −20 dB.` },
    { name: 'Identical sounds stacking', tex: md`\Delta\text{dB} = 20 \log_{10} n`, note: md`Three in sync are 9.5 dB louder than one.` },
  ],
  numbers: [
    ['Buses', 'Master, Music, SFX'],
    ['SFX pool', '8 players, round-robin stealing'],
    ['Pitch jitter', '±10% steps, ±8% swings, ±3% crits'],
    ['Silence', '−80 dB'],
    ['Half amplitude', '−6 dB'],
    ['Music crossfade', '1 s'],
    ['Footstep volume', '−8 dB'],
  ],
  snippets: [
    {
      title: 'The Audio autoload',
      file: 'scripts/autoload/audio.gd',
      code: gd`
extends Node
## Pooled sound effects with pitch variation, and music that crossfades.

const POOL_SIZE := 8

var _sfx_pool: Array[AudioStreamPlayer] = []
var _next_steal := 0
var _music_current: AudioStreamPlayer
var _music_previous: AudioStreamPlayer
var _music_tween: Tween


func _ready() -> void:
    process_mode = Node.PROCESS_MODE_ALWAYS  # music and menu sounds play while paused
    for i in POOL_SIZE:
        _sfx_pool.append(_make_player(&"SFX"))
    _music_current = _make_player(&"Music")
    _music_previous = _make_player(&"Music")


func play_sfx(stream: AudioStream, pitch_jitter := 0.08, volume_db := 0.0) -> void:
    var player := _free_player()
    player.stream = stream
    player.volume_db = volume_db
    player.pitch_scale = randf_range(1.0 - pitch_jitter, 1.0 + pitch_jitter)
    player.play()


func play_music(stream: AudioStream, fade_time := 1.0) -> void:
    if _music_current.stream == stream and _music_current.playing:
        return
    var old := _music_current
    _music_current = _music_previous
    _music_previous = old
    _music_current.stream = stream
    _music_current.volume_db = -80.0
    _music_current.play()
    if _music_tween:
        _music_tween.kill()
    _music_tween = create_tween().set_parallel(true)
    _music_tween.tween_method(_set_volume.bind(_music_current), 0.0, 1.0, fade_time)
    _music_tween.tween_method(_set_volume.bind(_music_previous), db_to_linear(_music_previous.volume_db), 0.0, fade_time)
    _music_tween.chain().tween_callback(_music_previous.stop)


func set_bus_volume(bus: StringName, linear: float) -> void:
    var index := AudioServer.get_bus_index(bus)
    AudioServer.set_bus_volume_db(index, linear_to_db(linear))
    AudioServer.set_bus_mute(index, linear <= 0.001)


func _free_player() -> AudioStreamPlayer:
    for player in _sfx_pool:
        if not player.playing:
            return player
    var stolen := _sfx_pool[_next_steal]  # all busy: cut one off, in turn
    _next_steal = (_next_steal + 1) % POOL_SIZE
    return stolen


func _make_player(bus: StringName) -> AudioStreamPlayer:
    var player := AudioStreamPlayer.new()
    player.bus = bus
    add_child(player)
    return player


func _set_volume(linear: float, player: AudioStreamPlayer) -> void:
    player.volume_db = linear_to_db(maxf(linear, 0.0001))
`,
    },
  ],
  pitfalls: [
    md`The volume slider does nothing: \`set_bus_volume_db(index, slider.value)\` sets 0 to 1 **dB**. Convert with \`linear_to_db()\`.`,
    md`A death sound cuts off after two frames: its player was a child of the freed enemy. Play it through \`Audio.play_sfx()\`.`,
    md`Music stops after one play-through: looping is set in the Import dock, not on the player.`,
    md`Tweening \`volume_db\` from −80 to 0 directly sounds like a sudden jump at the end; tween linear amplitude instead.`,
    md`Menu sounds are silent in the pause menu: the players inherited the pause. Give them (or the \`Audio\` autoload) \`PROCESS_MODE_ALWAYS\`.`,
    md`Entering the same area twice restarts the music: return early when the requested stream is already playing.`,
  ],
  lessons: ['p01-1', 'k01-3', 'r06-2', 'c02-3', 'r05-2', 'k04-1'],
  figure: { type: 'ship.mixer' },
};
