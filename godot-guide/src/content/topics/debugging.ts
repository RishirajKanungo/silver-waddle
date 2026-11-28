import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'debugging',
  blurb: md`Finding out why a hit does not land, why a wave of skeletons stutters, and whether a formula change broke something: visible collision shapes, breakpoints and the remote tree, the profiler and monitors, unit tests with GUT, and a debug overlay with cheats that never ships.`,
  keyIdeas: [
    {
      title: 'Look before you reason',
      md: md`**Debug → Visible Collision Shapes** draws every hitbox, hurtbox and wall in the running game. While it runs, the Scene dock's **Remote** tab shows the live tree; select a node and the Inspector shows its current values, editable live. Most "the hit does nothing" bugs are a layer or mask you can read there in seconds.`,
    },
    {
      title: 'Breakpoints and messages',
      md: md`Click left of a line number (red dot) or write \`breakpoint\`; the game pauses with the stack and locals in the **Debugger**. Step Over, Step Into, Continue. \`print_debug()\` adds file and line; \`push_warning()\` and \`push_error()\` land in the **Errors** tab with a stack trace; \`assert(cond, "msg")\` stops a debug build and is stripped from release builds.`,
    },
    {
      title: 'A frame has 16.7 ms',
      md: md`At 60 fps, a 46 ms frame shows the old image for 3 refreshes: a visible hitch. Averages hide hitches (359 frames of 7 ms and one of 46 ms average 7.1 ms), so look at the **worst** frame. The **Profiler** lists time per script function per frame (*self* vs *total*); **Monitors** graph FPS, process and physics time, nodes, draw calls and your own custom monitors.`,
    },
    {
      title: 'Hitches come from the CPU',
      md: md`\`preload()\` instead of \`load()\` mid-fight; pool enemies, projectiles and numbers in a \`NodePool\` instead of instantiating and freeing; cache nodes in \`@onready\`; keep enemy lists in a manager instead of \`get_nodes_in_group()\` in every enemy; run AI decisions 15 times a second; avoid new Arrays and Strings in hot loops. Measure, change one thing, measure again.`,
    },
    {
      title: 'Test the rules, playtest the feel',
      md: md`Keep logic in pure functions (\`DamageFormula\`, \`SaveMigrations\`, loot tables) so tests need no scene. With GUT, a test file \`extends GutTest\` and each \`test_*\` method calls \`assert_eq\`. Test boundaries: defence 0 and 100, the minimum-damage clamp, rounding. Run the suite headless from the command line before every commit.`,
    },
  ],
  api: [
    { name: 'breakpoint', use: md`A keyword that pauses the debugger on that line.` },
    { name: 'print_debug() / push_warning() / push_error()', use: md`Print with location; warnings and errors with a stack trace in the Errors tab.` },
    { name: 'assert(condition, message)', use: md`Stop a debug build when an assumption breaks; no cost in release.` },
    { name: 'OS.is_debug_build()', use: md`Gate the debug overlay and cheats so they never ship.` },
    { name: 'Performance.get_monitor()', use: md`\`TIME_PROCESS\`, \`OBJECT_NODE_COUNT\`, \`RENDER_TOTAL_DRAW_CALLS_IN_FRAME\`, and more.` },
    { name: 'Performance.add_custom_monitor()', use: md`Your own graph in *Debugger → Monitors* (\`&"game/enemies"\`).` },
    { name: 'Engine.get_frames_per_second()', use: md`FPS for an on-screen overlay.` },
    { name: 'Engine.time_scale', use: md`A slow-motion cheat (0.25) to check attack frames by eye.` },
    { name: 'GutTest.assert_eq()', use: md`GUT's equality assertion; tests live in \`test/unit/\`.` },
    { name: 'godot --headless -s addons/gut/gut_cmdln.gd', use: md`Run the GUT suite without a window: \`-gdir=res://test/unit -gexit\`.` },
    { name: 'Debug → Visible Collision Shapes', use: md`Draw every shape in the running game.` },
  ],
  formulas: [
    { name: 'Frame budget', tex: md`t_{\text{frame}} = \frac{1000}{\text{fps}}\ \text{ms}`, note: md`16.7 ms at 60 fps; 8.3 ms at 120.` },
    { name: 'Refreshes a slow frame holds', tex: md`n = \left\lceil \frac{t_{\text{frame}}}{16.7\ \text{ms}} \right\rceil` },
  ],
  numbers: [
    ['Frame budget at 60 fps', '16.7 ms'],
    ['46 ms frame', 'old image shown 3 times'],
    ['Overlay toggle', 'F1'],
    ['Cheats', 'F2 god mode, F3 +1000 gold, F4 slow motion'],
    ['Overlay CanvasLayer', '90'],
    ['Slow motion', 'time_scale 0.25'],
  ],
  snippets: [
    {
      title: 'Unit tests for the damage formula (GUT)',
      file: 'test/unit/test_damage_formula.gd',
      code: gd`
extends GutTest
## Each test checks one rule of the formula.


func test_typical_hit() -> void:
    assert_eq(DamageFormula.compute(20, 1.0, 0), 20)


func test_defence_100_halves_damage() -> void:
    assert_eq(DamageFormula.compute(20, 1.0, 100), 10)


func test_minimum_damage_is_one() -> void:
    # 1 * 100 / 300 = 0.33: the minimum lifts it to 1
    assert_eq(DamageFormula.compute(1, 1.0, 200), 1)


func test_crit_is_one_and_a_half() -> void:
    assert_eq(DamageFormula.compute(20, 1.0, 0, 1.0, true), 30)
`,
    },
    {
      title: 'Debug overlay that removes itself in release',
      file: 'ui/debug_overlay.gd',
      code: gd`
class_name DebugOverlay
extends CanvasLayer
## F1 toggles the readout. Removes itself in release builds.

static var god_mode := false

@onready var _label: Label = $Label


func _ready() -> void:
    if not OS.is_debug_build():
        queue_free()
        return
    layer = 90
    visible = false
    process_mode = Node.PROCESS_MODE_ALWAYS


func _process(_delta: float) -> void:
    if visible:
        _label.text = "FPS %d   frame %.1f ms   nodes %d" % [
            Engine.get_frames_per_second(),
            Performance.get_monitor(Performance.TIME_PROCESS) * 1000.0,
            Performance.get_monitor(Performance.OBJECT_NODE_COUNT),
        ]


func _unhandled_input(event: InputEvent) -> void:
    var key := event as InputEventKey
    if key == null or not key.pressed or key.echo:
        return
    match key.keycode:
        KEY_F1:
            visible = not visible
        KEY_F2:
            god_mode = not god_mode
        KEY_F4:
            Engine.time_scale = 0.25 if Engine.time_scale == 1.0 else 1.0
        _:
            return
    get_viewport().set_input_as_handled()
`,
    },
  ],
  pitfalls: [
    md`Breakpoints never pause: the game was started from an exported build, or the script with the breakpoint is not the one attached (check in the Remote tree).`,
    md`The Remote tab is empty: it only fills while the game is running from the editor.`,
    md`Judging performance by the average frame time hides the one 46 ms spike the player feels.`,
    md`Tests that need a running scene are slow and flaky; move the rule into a static function and test that.`,
    md`Only typical values tested: the bug lives at defence 0, at the minimum clamp, or at a rounding edge.`,
    md`Cheats left in the release build: gate them with \`OS.is_debug_build()\` and export with *Export With Debug* off.`,
  ],
  lessons: ['p02-2', 'p02-3', 'g02-1', 'p04-3', 'g03-1', 'g01-1'],
  figure: { type: 'ship.profiler' },
};
