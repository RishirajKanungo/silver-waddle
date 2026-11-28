import { md, gd } from '../types';
import type { Topic } from '../topics';

const HURTBOX = gd`
class_name Hurtbox
extends Area2D
## The vulnerable part of a body. Emits hurt(hit) for every Hitbox that starts touching it.
## Layer: none. Mask: the opposing hitbox layer (enemy_hitbox 6 for Kai, player_hitbox 5 for
## enemies). The Hitbox is on its layer with an empty mask: it is detected, it detects nothing.

signal hurt(hit: HitData)

## While true, hits are ignored: dash i-frames, cutscenes, the moment after being hit.
var invincible := false


func _ready() -> void:
    area_entered.connect(_on_area_entered)


func _on_area_entered(area: Area2D) -> void:
    if invincible or not (area is Hitbox):
        return
    hurt.emit((area as Hitbox).hit)
`;

const SIGHT = gd`
extends Node2D
## Line of sight: range first, then the view cone, then a ray that walls block.

@export var sight_range := 160.0  ## px
@export var fov_degrees := 100.0  ## full width of the cone
@export_flags_2d_physics var sight_mask := 3  ## world + player

var facing := Vector2.RIGHT


func can_see(target: Node2D) -> bool:
    var to_target := target.global_position - global_position
    if to_target.length() > sight_range:
        return false
    if facing.dot(to_target.normalized()) < cos(deg_to_rad(fov_degrees / 2.0)):
        return false
    var query := PhysicsRayQueryParameters2D.create(global_position, target.global_position, sight_mask)
    var hit := get_world_2d().direct_space_state.intersect_ray(query)
    # The first thing on the line must be the target itself, not a wall.
    return not hit.is_empty() and hit.collider == target
`;

export const TOPIC: Topic = {
  id: 'collision',
  blurb: md`Every interaction in Shardbound is a collision question: Kai's feet against walls, his sword against a slime's \`Hurtbox\`, a coin against the player, a skeleton's line of sight. Pick the right body type, put it on the right layers, and query the world with rays when you need an answer now.`,
  keyIdeas: [
    {
      title: 'Pick the body type',
      md: md`\`StaticBody2D\`: walls and props that never move. \`AnimatableBody2D\`: moved by code or a tween, carries what stands on it (lifts). \`CharacterBody2D\`: moved by your script with \`move_and_slide()\` (Kai, enemies). \`RigidBody2D\`: moved by the physics engine (crates). \`Area2D\`: no blocking, only detection (hitboxes, hurtboxes, pickups, doors, triggers).`,
    },
    {
      title: 'Layer is what I am, mask is what I scan',
      md: md`\`collision_layer\` lists the layers an object is on; \`collision_mask\` lists the layers it looks for. A body is stopped by bodies on layers in its mask; an area reports bodies and areas on layers in its mask. The relation is one-directional: a coin (layer 8, mask 2) sees Kai, and Kai's body need not see the coin.`,
    },
    {
      title: 'Hurtbox scans hitbox',
      md: md`An attack is two areas. The attacker's \`Hitbox\` sits on \`player_hitbox\` (5) or \`enemy_hitbox\` (6) with an empty mask and carries a \`HitData\`. The defender's \`Hurtbox\` has no layer and masks the opposing hitbox layer, so it decides about i-frames and guarding. Kai's hurtbox never scans layer 5, so he cannot hit himself.`,
    },
    {
      title: 'Rays for questions',
      md: md`A \`RayCast2D\` node points at \`target_position\` every physics tick: interaction reach, ledge probes. \`direct_space_state.intersect_ray(query)\` asks once, from code: line of sight, a fast shot's sweep. Both return the hit position, normal and collider. Tunnelling happens when a shot moves further per tick than the wall is thick ($v > 60(w + b)$); sweep with a ray.`,
    },
    {
      title: 'Change physics state deferred',
      md: md`Inside \`body_entered\`, \`area_entered\` and other physics callbacks, the engine is iterating its contact lists. Changing a shape, \`monitoring\` or adding a body there errors with "Can't change this state while flushing queries". Use \`set_deferred("disabled", true)\` or \`call_deferred\`, as \`Hitbox.set_active\` and the Dead state do.`,
    },
  ],
  api: [
    { name: 'Area2D.body_entered / area_entered', use: md`Signals when a body or area on a masked layer starts overlapping.` },
    { name: 'monitoring, monitorable', use: md`A detects B only when A is monitoring and B is monitorable.` },
    { name: 'get_overlapping_areas() / _bodies()', use: md`Everything inside right now (updated once per physics tick).` },
    { name: 'set_collision_mask_value(n, on)', use: md`Tick layer $n$ (1-based, as in the Inspector) from code; \`set_collision_layer_value\` for layers.` },
    { name: '@export_flags_2d_physics', use: md`An exported int shown as the named layer grid.` },
    { name: 'RayCast2D', use: md`\`target_position\`, \`is_colliding()\`, \`get_collider()\`, \`get_collision_normal()\`, \`force_raycast_update()\`.` },
    { name: 'PhysicsRayQueryParameters2D.create()', use: md`From, to, mask, exclude; pass to \`intersect_ray\`. Set \`collide_with_areas\` for areas.` },
    { name: 'intersect_ray(query)', use: md`Returns \`{position, normal, collider, …}\` or an empty Dictionary.` },
    { name: 'move_and_collide(motion)', use: md`Sweep a body and get a \`KinematicCollision2D\` with \`get_normal()\`.` },
    { name: 'get_slide_collision(i)', use: md`What the last \`move_and_slide()\` touched, with \`get_slide_collision_count()\`.` },
    { name: 'test_move(transform, motion)', use: md`Would this motion hit something? Corner correction and ledge checks.` },
    { name: 'set_deferred(), call_deferred()', use: md`Change shapes, monitoring or the tree after the physics step.` },
  ],
  formulas: [
    { name: 'Value of layer n', tex: md`\text{bit}(n) = 2^{n-1}`, note: md`A set of layers is the sum (bitwise OR) of their values: world + enemy + interactable $= 1 + 8 + 64 = 73$.` },
    { name: 'A detects B', tex: md`(A.\text{collision\_mask}\ \&\ B.\text{collision\_layer}) \ne 0` },
    { name: 'Circles overlap (no square root)', tex: md`(b_x - a_x)^2 + (b_y - a_y)^2 < (r_a + r_b)^2` },
    { name: 'Boxes overlap', tex: md`a_0 < b_1 \quad\text{and}\quad b_0 < a_1 \quad\text{on both axes}` },
    { name: 'Bounce and slide off a normal', tex: md`\mathbf{v}_{\text{bounce}} = \mathbf{v} - 2(\mathbf{v}\cdot\hat{\mathbf n})\hat{\mathbf n}, \qquad \mathbf{v}_{\text{slide}} = \mathbf{v} - (\mathbf{v}\cdot\hat{\mathbf n})\hat{\mathbf n}` },
  ],
  numbers: [
    ['1 world', 'value 1'],
    ['2 player · 3 party', 'values 2 · 4'],
    ['4 enemy', 'value 8'],
    ['5 player_hitbox · 6 enemy_hitbox', 'values 16 · 32'],
    ['7 interactable · 8 pickup', 'values 64 · 128'],
    ['Slime hurtbox', 'layer 0, mask 16'],
    ['Coin', 'layer 128, mask 2'],
  ],
  snippets: [
    { title: 'Hurtbox: the defender detects', file: 'scripts/components/hurtbox.gd', code: HURTBOX },
    { title: 'Line of sight with a ray query', file: 'scripts/ai/sight.gd', code: SIGHT },
  ],
  pitfalls: [
    md`Default layers put everything on layer 1 with mask 1: swords hit their owner and slimes pick up coins.`,
    md`An Area2D that never fires: no shape, shape disabled, \`monitoring\` off, the other side not \`monitorable\`, or the mask misses its layer.`,
    md`Enabling a hitbox shape with \`disabled = false\` inside a physics callback: use \`set_deferred\`.`,
    md`A RayCast2D ignores areas by default: chests and signs need \`collide_with_areas = true\`.`,
    md`Moving an Area2D shot by teleporting 15 px per tick skips 4 px walls; sweep the path with \`intersect_ray\`.`,
  ],
  lessons: ['m04-2', 'm04-1', 'm04-3', 'g01-2', 'c05-3', 'k02-1', 'k04-3'],
  figure: { type: 'math.collisionLayers', preset: 'course' },
};
