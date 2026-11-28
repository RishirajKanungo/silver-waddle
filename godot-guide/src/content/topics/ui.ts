import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'ui',
  blurb: md`Control nodes and containers laid out on a 320×180 screen, one pixel-art \`Theme\` with a nine-slice window, focus navigation so a gamepad can drive every menu, a pause menu that runs while the game is paused, and a battle HUD whose bars react to signals.`,
  keyIdeas: [
    {
      title: 'Render small, scale by integers',
      md: md`*Project Settings → Display → Window*: viewport 320×180, *Stretch Mode* **viewport**, *Aspect* **keep**, *Scale Mode* **integer**. UI pixels are then exactly as big as sprite pixels, and the scale is $k = \lfloor \min(W/320,\ H/180) \rfloor$ with black bars around. Use the font at its native size (8) only.`,
    },
    {
      title: 'Containers lay out, Controls draw',
      md: md`Never position menu items by hand. \`VBoxContainer\`/\`HBoxContainer\` stack children, \`GridContainer\` makes item grids, \`MarginContainer\` pads, \`PanelContainer\` draws the window around one child. Children size themselves with \`custom_minimum_size\` and *Size Flags* (*Fill*, *Expand*). Anchors (*Layout → Anchors Preset*) place a whole panel on the screen.`,
    },
    {
      title: 'One Theme, nine-sliced',
      md: md`A \`Theme\` resource set on the root Control styles everything below it. The window is a \`StyleBoxTexture\` from a 24×24 panel with 8 px **texture margins** (corners never stretch, edges stretch one way, the centre both) and separate **content margins** for padding. Focused buttons get gold text through \`font_focus_color\`. Build the theme from an \`EditorScript\` so the numbers live in code.`,
    },
    {
      title: 'Focus is the gamepad cursor',
      md: md`\`grab_focus()\` on open; \`ui_up/down/left/right\` move focus to the nearest focusable Control, or to explicit \`focus_neighbor_*\` paths; \`ui_accept\` presses, \`ui_cancel\` goes back. Make controls outside the active submenu \`FOCUS_NONE\`. A pointer glove follows \`Viewport.gui_focus_changed\`. Play the move sound only for moves the player made.`,
    },
    {
      title: 'HUD on CanvasLayers, driven by signals',
      md: md`The HUD is a \`CanvasLayer\` (layer 5) above the world (0), below dialogue (10) and the pause menu (20), so the camera never moves it. Bars update from \`health_changed\`, \`AtbGauge.changed\` and \`mp_changed\`, never by polling. A ghost bar holds 0.35 s, then drains over 0.45 s, so the player sees how much a combo took. Damage numbers live in the world, not on the HUD.`,
    },
  ],
  api: [
    { name: 'PanelContainer / MarginContainer', use: md`A window with a stylebox around one child; inner padding.` },
    { name: 'VBoxContainer / HBoxContainer / GridContainer', use: md`Stacked and grid layouts; spacing from the theme's \`separation\` constants.` },
    { name: 'Theme + StyleBoxTexture', use: md`\`texture_margin_*\` for the nine-slice, \`content_margin_*\` for padding.` },
    { name: 'NinePatchRect', use: md`A nine-sliced image as its own node, for frames that are not a container.` },
    { name: 'Control.grab_focus()', use: md`Give a menu its first focused button when it opens.` },
    { name: 'Control.focus_neighbor_left / _top / …', use: md`Explicit focus paths (wrap a grid's rows and columns).` },
    { name: 'Control.focus_mode', use: md`\`FOCUS_ALL\` or \`FOCUS_NONE\`; switch off controls the cursor must not reach.` },
    { name: 'Viewport.gui_focus_changed', use: md`One signal for every focus change: move the cursor, play the move sound.` },
    { name: 'TextureProgressBar', use: md`HP, MP and ATB bars from pixel textures; set \`max_value\` and \`value\`.` },
    { name: 'CanvasLayer.layer', use: md`Draw order of HUD, dialogue, pause menu and transitions, independent of the camera.` },
    { name: 'Node.PROCESS_MODE_ALWAYS', use: md`The pause menu, its sounds and its tweens keep running while \`get_tree().paused\`.` },
  ],
  formulas: [
    { name: 'Integer scale', tex: md`k = \left\lfloor \min\!\left(\frac{W}{320},\ \frac{H}{180}\right) \right\rfloor`, note: md`1600×1000 gives $k = 5$ (1600×900) with 50 px bars above and below.` },
    { name: 'Nine-slice regions', tex: md`\text{edge} = w - 2m, \quad \text{centre} = (w - 2m) \times (h - 2m)` },
  ],
  numbers: [
    ['Viewport', '320×180'],
    ['Stretch', 'viewport, keep, integer'],
    ['Font size', '8 (native only)'],
    ['Panel / margins', '24×24 / 8 px corners'],
    ['CanvasLayers', 'world 0, HUD 5, dialogue 10, pause 20, transitions 100'],
    ['Ghost bar', 'hold 0.35 s, drain 0.45 s'],
    ['Cursor move tween', '0.05 s'],
  ],
  snippets: [
    {
      title: 'A focus-following cursor',
      file: 'ui/menu_cursor.gd',
      code: gd`
extends TextureRect
## The pointing glove. Follows whichever Button has focus, anywhere in the UI.

@export var offset := Vector2(-9, 0)  ## from the button's left edge, vertically centred


func _ready() -> void:
    top_level = true  # screen space, ignoring containers
    hide()
    get_viewport().gui_focus_changed.connect(_on_focus_changed)


func _on_focus_changed(control: Control) -> void:
    visible = control is Button and control.is_visible_in_tree()
    if not visible:
        return
    var target := control.global_position + Vector2(offset.x, control.size.y / 2.0 - size.y / 2.0)
    create_tween().tween_property(self, "global_position", target.round(), 0.05)
`,
    },
    {
      title: 'A ghost HP bar',
      file: 'ui/member_row.gd',
      fragment: true,
      code: gd`
func set_hp(current: int, maximum: int, instant: bool = false) -> void:
    hp_bar.max_value = maximum
    hp_ghost.max_value = maximum
    var dropped := current < hp_bar.value
    hp_bar.value = current  # the truth, immediately
    if _ghost_tween:
        _ghost_tween.kill()  # a new hit restarts the wait: a combo drains once
    if instant or not dropped:
        hp_ghost.value = current
        return
    _ghost_tween = create_tween()
    _ghost_tween.tween_interval(ghost_delay)
    _ghost_tween.tween_property(hp_ghost, "value", float(current), ghost_duration).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
`,
    },
  ],
  pitfalls: [
    md`Text looks blurry at 4×: *Stretch Mode* is \`canvas_items\`. Use \`viewport\` for a strict pixel look.`,
    md`The pause menu opens and nothing responds: it inherited the pause. Set \`process_mode = PROCESS_MODE_ALWAYS\` on the menu root.`,
    md`The gamepad cannot reach the menu: nothing called \`grab_focus()\`, or every button has \`focus_mode\` none.`,
    md`Focus wanders from the command list into a hidden grid: set the grid's buttons to \`FOCUS_NONE\` until its submenu opens.`,
    md`A full-screen overlay eats every click: set its \`mouse_filter\` to \`MOUSE_FILTER_IGNORE\`.`,
    md`Moving a child of a container by hand: the container resets it on the next layout. Change size flags or minimum size instead.`,
  ],
  lessons: ['r05-1', 'r05-2', 'r05-3', 'k05-3', 'k04-1', 'g01-1'],
  figure: { type: 'rpg.menu_focus' },
};
