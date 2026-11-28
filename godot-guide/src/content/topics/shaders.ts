import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'shaders',
  blurb: md`Small \`canvas_item\` shaders that run per pixel on a sprite or on the whole screen: the hit flash, an outline, palette swaps for enemy variants, a noise dissolve for deaths, and screen effects such as a vignette and a circle wipe. Scripts drive them by tweening uniforms.`,
  keyIdeas: [
    {
      title: 'Shader, material, node',
      md: md`A \`.gdshader\` file is code; a \`ShaderMaterial\` holds that shader plus its uniform values; a node's *CanvasItem → Material* uses the material. In the \`fragment()\` function \`COLOR\` arrives as the texture sample times \`modulate\`, and whatever you write to it is drawn. \`TEXTURE\` and \`UV\` let you sample the sprite yourself; \`TEXTURE_PIXEL_SIZE\` is one texel in UV units.`,
    },
    {
      title: 'Uniforms are the controls',
      md: md`\`uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;\` appears in the Inspector as a slider; \`source_color\` shows a colour picker. Set from code with \`mat.set_shader_parameter("flash_amount", 1.0)\` or tween \`"shader_parameter/flash_amount"\`. The shader holds no timing; a tween decides how long a flash lasts.`,
    },
    {
      title: 'Materials are shared',
      md: md`Every instance of a scene shares its material, so flashing one slime flashes all of them. Tick *Resource → Local to Scene* on the material, or \`duplicate()\` it in code (the dissolve does this per dying enemy). Palette swaps are the exception: one material per variant, shared by all enemies of that variant, is what you want.`,
    },
    {
      title: 'Pixel-art rules',
      md: md`Sample with \`filter_nearest\` so pixels stay square; offsets should be whole texels (\`TEXTURE_PIXEL_SIZE * i\`). An outline needs transparent padding in the frame, or it gets cut at the frame edge. Palette swaps compare colours with a small tolerance (0.02) and an \`else if\` chain, so a pixel is swapped once.`,
    },
    {
      title: 'Screen effects read the screen',
      md: md`For full-screen effects, put a \`ColorRect\` (anchors *Full Rect*, \`mouse_filter\` ignore) on a \`CanvasLayer\`, and declare \`uniform sampler2D screen_texture : hint_screen_texture, filter_nearest;\`. Sample it at \`SCREEN_UV\`. Godot 3's \`SCREEN_TEXTURE\` and \`hint_color\` no longer exist.`,
    },
  ],
  api: [
    { name: 'shader_type canvas_item;', use: md`First line of every 2D shader.` },
    { name: 'ShaderMaterial', use: md`Holds the shader and uniform values; assign to *CanvasItem → Material*.` },
    { name: 'set_shader_parameter(name, value)', use: md`Set a uniform from GDScript (Godot 3's \`set_shader_param\` is gone).` },
    { name: 'tween_property(mat, "shader_parameter/x", …)', use: md`Animate a uniform; chain \`.from(1.0)\` to start from a value.` },
    { name: 'COLOR / TEXTURE / UV', use: md`Output colour, the node's texture, its coordinate in 0..1.` },
    { name: 'TEXTURE_PIXEL_SIZE / SCREEN_PIXEL_SIZE', use: md`One texel of the sprite, one pixel of the screen, in UV units.` },
    { name: 'hint_range / source_color / filter_nearest', use: md`Inspector slider, colour picker, crisp sampling.` },
    { name: 'hint_screen_texture', use: md`A \`sampler2D\` uniform that reads what was drawn below.` },
    { name: 'mix(a, b, t) / step(edge, x) / smoothstep()', use: md`Blend, hard threshold, soft threshold.` },
    { name: 'NoiseTexture2D + FastNoiseLite', use: md`The noise image a dissolve thresholds against.` },
    { name: 'Resource → Local to Scene', use: md`One material copy per scene instance.` },
  ],
  formulas: [
    { name: 'Hit flash', tex: md`\text{out} = c + (f - c)\,t = \text{mix}(c, f, t)`, note: md`$t$ = \`flash_amount\`; only \`.rgb\` changes, so the silhouette stays.` },
    { name: 'Dissolve', tex: md`\alpha' = \alpha \cdot \text{step}(p, n)`, note: md`A pixel survives while its noise value $n$ is at least the progress $p$; a glowing edge where $p \le n < p + w$.` },
  ],
  numbers: [
    ['Hit flash time', '0.1 s (6 frames)'],
    ['Outline width', '1 px, up to 3'],
    ['Palette tolerance', '0.02'],
    ['Dissolve', '0.6 s, edge width 0.08'],
    ['Low-HP vignette', '0.5 below 25% HP'],
  ],
  snippets: [
    {
      title: 'Hit flash',
      file: 'assets/shaders/hit_flash.gdshader',
      lang: 'shader',
      code: gd`
shader_type canvas_item;

uniform vec4 flash_color : source_color = vec4(1.0, 1.0, 1.0, 1.0);
uniform float flash_amount : hint_range(0.0, 1.0) = 0.0;

void fragment() {
    // COLOR is the texture sample times modulate; keep its alpha
    COLOR.rgb = mix(COLOR.rgb, flash_color.rgb, flash_amount);
}
`,
    },
    {
      title: 'One-pixel outline',
      file: 'assets/shaders/outline.gdshader',
      lang: 'shader',
      code: gd`
shader_type canvas_item;

uniform vec4 outline_color : source_color = vec4(0.1, 0.06, 0.16, 1.0);
uniform int width : hint_range(0, 3) = 1;

void fragment() {
    vec4 base = texture(TEXTURE, UV);
    float n = 0.0;  // the most opaque neighbour within width pixels
    for (int i = 1; i <= width; i++) {
        vec2 o = TEXTURE_PIXEL_SIZE * float(i);
        n = max(n, texture(TEXTURE, UV + vec2(o.x, 0.0)).a);
        n = max(n, texture(TEXTURE, UV - vec2(o.x, 0.0)).a);
        n = max(n, texture(TEXTURE, UV + vec2(0.0, o.y)).a);
        n = max(n, texture(TEXTURE, UV - vec2(0.0, o.y)).a);
    }
    vec4 outline = vec4(outline_color.rgb, n * outline_color.a);
    COLOR = mix(outline, base, base.a);
}
`,
    },
    {
      title: 'Driving the flash',
      file: 'scripts/flash_sprite.gd',
      code: gd`
class_name FlashSprite
extends AnimatedSprite2D
## Needs a ShaderMaterial with hit_flash.gdshader, Local to Scene ticked.

@export var flash_time := 0.1

var _tween: Tween


func flash(color := Color.WHITE) -> void:
    var mat := material as ShaderMaterial
    if mat == null:
        return
    mat.set_shader_parameter("flash_color", color)
    if _tween:
        _tween.kill()  # a new hit restarts the flash
    _tween = create_tween()
    _tween.tween_property(mat, "shader_parameter/flash_amount", 0.0, flash_time).from(1.0)
`,
    },
  ],
  pitfalls: [
    md`One hit flashes every slime: the material is shared. Tick *Local to Scene* or \`duplicate()\` it.`,
    md`A Godot 3 tutorial's \`shader_param/flash_amount\` tween path animates nothing; the Godot 4 path is \`shader_parameter/…\`.`,
    md`\`hint_color\` and \`SCREEN_TEXTURE\` fail to compile in Godot 4: use \`source_color\` and a \`hint_screen_texture\` uniform.`,
    md`The outline is clipped on one side: the sprite touches the frame edge. Leave a transparent pixel of padding.`,
    md`Smeared, blurry pixels in a shader: the sampler or the project default filter is linear. Add \`filter_nearest\`.`,
    md`A screen effect blocks mouse clicks on the UI: set the \`ColorRect\`'s \`mouse_filter\` to ignore.`,
  ],
  lessons: ['p01-2', 'k01-3', 'c01-3', 'p01-3'],
  figure: { type: 'ship.shaders', effect: 'flash' },
};
