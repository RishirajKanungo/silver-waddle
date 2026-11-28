import { md, gd } from '../types';
import type { Topic } from '../topics';

const SIGHT = gd`
extends Node2D
## A guard that notices a target inside a view cone or a hearing circle, turns toward it at a
## fixed rate, and tells left from right. Pure vector maths, no physics.

@export var view_range := 96.0           ## px
@export var view_angle_degrees := 90.0   ## full width of the cone
@export var hearing_radius := 24.0       ## px, heard from any direction
@export var turn_speed_degrees := 120.0  ## per second

var facing := Vector2.LEFT  ## unit vector


func notices(point: Vector2) -> bool:
    var to_point := point - global_position  # displacement: from me to it
    var distance := to_point.length()
    if distance <= hearing_radius:
        return true
    if distance > view_range:
        return false
    # Inside the cone when the angle to the point is at most half the cone: compare cosines.
    return facing.dot(to_point / distance) >= cos(deg_to_rad(view_angle_degrees * 0.5))


func side_of(point: Vector2) -> String:
    # y points down, so a positive cross product is clockwise on screen: the guard's right.
    return "right" if facing.cross(point - global_position) > 0.0 else "left"


func turn_toward(point: Vector2, delta: float) -> void:
    var max_step := deg_to_rad(turn_speed_degrees) * delta
    var angle := facing.angle_to(point - global_position)  # signed, radians
    facing = facing.rotated(clampf(angle, -max_step, max_step))
`;

export const TOPIC: Topic = {
  id: 'vectors',
  blurb: md`Every position, direction, velocity and knockback in Shardbound is a \`Vector2\`. Dot and cross products answer "is it in front of me?" and "left or right?", and transforms convert between a weapon's local space and the world.`,
  keyIdeas: [
    {
      title: 'Four readings of a Vector2',
      md: md`A **point** (\`global_position\`), a **displacement** from one point to another (\`target - me\`), a **direction** (length 1), and a **rate** such as velocity in px/s. Direction times speed is velocity; velocity times \`delta\` is this tick's displacement. Godot's y axis points **down**, so positive angles turn clockwise on screen.`,
    },
    {
      title: 'Length and normalize',
      md: md`\`v.length()\` is $\sqrt{x^2 + y^2}$; \`v.normalized()\` is $v / |v|$, a direction. Normalizing \`Vector2.ZERO\` returns zero, so check for it before using it as a facing. Compare distances with \`length_squared()\` when you only need "closer than", and use \`move_toward\` or \`limit_length\` to avoid overshooting a target.`,
    },
    {
      title: 'Dot: in front, and how much',
      md: md`For unit vectors, $\hat f \cdot \hat d = \cos\theta$: 1 straight ahead, 0 at 90°, $-1$ behind. A vision cone of full width $\varphi$ is one test, \`facing.dot(dir) >= cos(φ/2)\`, with the cosine computed once. Dot also projects: the part of a velocity along a wall normal, a backstab test, a turn-around check (\`velocity.dot(input) < 0\`).`,
    },
    {
      title: 'Cross: which side',
      md: md`The 2D cross product $a_x b_y - a_y b_x$ is a number whose sign says on which side of $a$ the vector $b$ lies. With y down, positive means clockwise: the right of a character facing $a$. \`angle_to\` gives the signed angle directly; clamp it by \`turn_speed * delta\` to turn at a fixed rate.`,
    },
    {
      title: 'Transforms: local and global',
      md: md`A \`Transform2D\` is two axis vectors and an origin. A child's global transform is its parents' transforms composed with its own, so a sword hitbox under a rotated \`WeaponPivot\` follows the aim with no code. Convert with \`to_local\` and \`to_global\`; mirror a whole rig with \`scale.x = -1\` on one parent node.`,
    },
  ],
  api: [
    { name: 'length(), length_squared()', use: md`Magnitude; the squared version skips the square root for comparisons.` },
    { name: 'normalized(), direction_to(b)', use: md`A unit direction; \`a.direction_to(b)\` is \`(b - a).normalized()\`.` },
    { name: 'distance_to(b)', use: md`Distance between two points.` },
    { name: 'dot(b), cross(b)', use: md`In front or behind; left or right.` },
    { name: 'angle(), angle_to(b), Vector2.from_angle(a)', use: md`Convert between vectors and radians; \`angle_to\` is signed.` },
    { name: 'rotated(radians)', use: md`Turn a vector, e.g. aim offsets or spread shots.` },
    { name: 'move_toward(to, delta)', use: md`Step toward a value by at most \`delta\`, never overshooting.` },
    { name: 'limit_length(max)', use: md`Cap a vector's length: leashes, look-ahead, max speed.` },
    { name: 'slide(n), bounce(n), project(b)', use: md`Remove the normal part; flip it; keep only the part along \`b\`.` },
    { name: 'orthogonal()', use: md`The vector turned 90°: perpendicular offsets for curved shots and strafing.` },
    { name: 'to_local(), to_global()', use: md`Convert points between a node's space and the world.` },
    { name: 'look_at(point)', use: md`Rotate a node so its +x axis points at a world position.` },
  ],
  formulas: [
    { name: 'Length', tex: md`|\mathbf{v}| = \sqrt{v_x^2 + v_y^2}` },
    { name: 'Dot product', tex: md`\mathbf{a}\cdot\mathbf{b} = a_x b_x + a_y b_y = |\mathbf{a}|\,|\mathbf{b}|\cos\theta` },
    { name: '2D cross product', tex: md`\mathbf{a}\times\mathbf{b} = a_x b_y - a_y b_x = |\mathbf{a}|\,|\mathbf{b}|\sin\theta` },
    { name: 'Projection and slide', tex: md`\operatorname{proj}_{\hat n}\mathbf{v} = (\mathbf{v}\cdot\hat{\mathbf n})\,\hat{\mathbf n}, \qquad \mathbf{v}_{\text{slide}} = \mathbf{v} - (\mathbf{v}\cdot\hat{\mathbf n})\,\hat{\mathbf n}` },
    { name: 'View cone test', tex: md`\hat{\mathbf f}\cdot\hat{\mathbf d} \;\ge\; \cos(\varphi/2)`, note: md`$\varphi$ is the full cone width; precompute the cosine.` },
    { name: 'Lerp', tex: md`\operatorname{lerp}(\mathbf{a}, \mathbf{b}, t) = \mathbf{a} + (\mathbf{b} - \mathbf{a})\,t` },
  ],
  numbers: [
    ['Vector2.RIGHT', 'angle 0'],
    ['Vector2.DOWN', 'angle π/2 (clockwise, y down)'],
    ['cos 45° (90° cone)', '0.707'],
    ['cos 60° (120° cone)', '0.5'],
    ['Diagonal unit vector', '(0.707, 0.707)'],
  ],
  snippets: [{ title: 'Vision cone, hearing and turning', file: 'scripts/guard.gd', code: SIGHT }],
  pitfalls: [
    md`Passing degrees to \`rotated\`, \`angle_to\` or \`from_angle\`: they take radians; convert with \`deg_to_rad\`.`,
    md`Normalizing a zero vector and using it as a facing: the character faces nowhere; keep the last non-zero direction.`,
    md`Comparing angles with \`acos\` per frame when a dot against a precomputed cosine does the same job.`,
    md`Mixing local and global: \`position\` is relative to the parent; use \`global_position\` across branches.`,
    md`Assuming counter-clockwise angles from maths class: on screen, y is down and positive angles turn clockwise.`,
  ],
  lessons: ['m01-1', 'm01-2', 'm01-3', 'c02-1', 'k02-1', 'k02-2'],
  figure: { type: 'math.vectors', mode: 'dot' },
};
