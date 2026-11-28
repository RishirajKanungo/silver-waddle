import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'ai',
  blurb: md`Enemies and allies are the same \`Character\` as Kai with a different controller child: an \`AIController\` (or \`AllyAIController\`) fills the \`Intent\` from perception and a small brain, and the Character's own states carry it out.`,
  keyIdeas: [
    {
      title: 'AI writes intent, states act',
      md: md`The brain never moves the body. It sets \`intent.move\` (length 0 to 1), \`wants_attack\`, \`wants_guard\`, exactly what a \`PlayerController\` writes from the gamepad. Idle, Move, Attack and Hurt then behave identically for players and enemies, so tuning a swing tunes it for both. Reset \`intent.move\` to zero at the top of each tick.`,
    },
    {
      title: 'Perception: range, cone, ray, hearing',
      md: md`Seeing a point takes three tests, cheapest first: distance ≤ \`sight_range\`; inside the cone, \`facing.dot(dir) ≥ cos(angle/2)\`; and a ray on the \`world\` layer (mask 1) that hits nothing. Hearing ignores direction but only catches a target moving faster than 20 px/s within \`hearing_radius\`. Remember \`last_seen\` for \`memory_time\` seconds so a broken line of sight does not end the chase.`,
    },
    {
      title: 'A brain is an enum state machine',
      md: md`IDLE → PATROL → CHASE → ATTACK → RECOVER, with \`_brain_time\` reset on every change. The brain decides *what to want*; the Character's node-based state machine decides *what happens*. Leave ATTACK when \`state_changed\` reports that Attack ended, plus a 1 s fallback if the request was never acted on.`,
    },
    {
      title: 'Paths and steering',
      md: md`\`NavigationAgent2D\` gives the next corner of a path over a baked \`NavigationRegion2D\`; repath at most every 0.25 s or when the goal moves more than a tile. Seek that corner, add separation from nearby enemies (radius 18 px, weight 0.7), \`limit_length(1.0)\`, write it to \`intent.move\`. Steering functions are pure \`static func\`s on a \`Steering\` class.`,
    },
    {
      title: 'Fair fights and helpful allies',
      md: md`An \`AttackTokens\` node lets at most 2 enemies attack at once; the rest orbit at 44 px. Wind-ups call \`begin_telegraph()\` from an animation track, which joins the \`"telegraphing"\` group. Allies follow a breadcrumb trail behind the leader, flank the leader's target at ±1.2 rad, guard when a telegraphing enemy is within 40 px, and never spend ATB on their own.`,
    },
  ],
  api: [
    { name: 'PhysicsRayQueryParameters2D.create(from, to, mask)', use: md`Line-of-sight query against the \`world\` layer only.` },
    { name: 'PhysicsDirectSpaceState2D.intersect_ray()', use: md`Via \`get_world_2d().direct_space_state\`; an empty Dictionary means the view is clear.` },
    { name: 'NavigationAgent2D', use: md`Set \`target_position\`, read \`get_next_path_position()\`, stop on \`is_navigation_finished()\`.` },
    { name: 'NavigationRegion2D', use: md`Holds the room's walkable \`NavigationPolygon\`; draw one outline and **Bake** it around the walls.` },
    { name: 'Vector2.direction_to() / dot()', use: md`Seek direction; the cone test without \`acos\`.` },
    { name: 'Vector2.limit_length(1.0)', use: md`Clamp a summed steering vector before writing \`intent.move\`.` },
    { name: 'Vector2.from_angle()', use: md`Orbit and flank positions around a target.` },
    { name: 'SceneTree.get_first_node_in_group("player")', use: md`Find whoever is currently controlled; \`PartyManager\` moves the group.` },
    { name: 'Node.add_to_group() / is_in_group()', use: md`\`"enemies"\`, \`"party"\`, \`"telegraphing"\`, \`"attack_tokens"\`.` },
    { name: 'Marker2D', use: md`Patrol points, exported as \`Array[Marker2D]\` on the controller.` },
  ],
  formulas: [
    { name: 'Vision cone test', tex: md`\hat f \cdot \frac{\vec d}{\lVert \vec d \rVert} \ge \cos\frac{\theta}{2}`, note: md`A 90° cone gives $\cos 45° \approx 0.707$.` },
    { name: 'Arrive', tex: md`\vec v = \hat d \cdot \min\!\left(\frac{\lVert \vec d\rVert}{r_{\text{slow}}},\ 1\right)` },
    { name: 'Separation push', tex: md`\vec s = \sum_{\lVert \vec a\rVert < r} \hat a\left(1 - \frac{\lVert \vec a\rVert}{r}\right)` },
  ],
  numbers: [
    ['Sight range / cone', '96 px / 90°'],
    ['Hearing radius', '40 px, target faster than 20 px/s'],
    ['Memory time', '3 s'],
    ['Attack range (melee)', '22 px'],
    ['Idle / recover time', '1.5 s / 0.6 s'],
    ['Repath interval', '0.25 s or goal moved > 16 px'],
    ['Attack tokens', '2 at once, others orbit at 44 px'],
    ['Ally follow spacing', '18 px per slot'],
    ['Ally guard radius', '40 px from a telegraph'],
  ],
  snippets: [
    {
      title: 'Can this enemy see a point?',
      file: 'scripts/ai/ai_controller.gd',
      fragment: true,
      code: gd`
const WORLD_MASK := 1  # only walls block sight


func can_see(point: Vector2) -> bool:
    var to_point := point - character.global_position
    if to_point.length() > sight_range:
        return false
    if character.facing_vector.dot(to_point.normalized()) < cos(deg_to_rad(sight_angle / 2.0)):
        return false
    var query := PhysicsRayQueryParameters2D.create(character.global_position, point, WORLD_MASK)
    return character.get_world_2d().direct_space_state.intersect_ray(query).is_empty()
`,
    },
    {
      title: 'Steering helpers',
      file: 'scripts/ai/steering.gd',
      code: gd`
class_name Steering
extends RefCounted
## Each returns a desired direction of length 0 to 1, ready for intent.move.


static func seek(from: Vector2, to: Vector2) -> Vector2:
    return from.direction_to(to)


static func flee(from: Vector2, threat: Vector2) -> Vector2:
    return threat.direction_to(from)


static func arrive(from: Vector2, to: Vector2, slow_radius: float) -> Vector2:
    var offset := to - from
    var distance := offset.length()
    if distance < 1.0:
        return Vector2.ZERO
    return offset / distance * minf(distance / slow_radius, 1.0)


static func separation(from: Vector2, neighbours: Array[Vector2], radius: float) -> Vector2:
    var push := Vector2.ZERO
    for other in neighbours:
        var away := from - other
        var distance := away.length()
        if distance > 0.0 and distance < radius:
            push += away / distance * (1.0 - distance / radius)
    return push.limit_length(1.0)
`,
    },
  ],
  pitfalls: [
    md`Enemies see through walls: the ray's mask includes the player or enemy layers, so it stops on a body instead of a wall. Use mask 1 (\`world\`) only.`,
    md`\`character.state_machine\` is null in the controller's \`_ready()\`: children are ready before parents. Use \`character.get_node("StateMachine")\`.`,
    md`Enemies keep walking after the player escapes: \`intent.move\` was never reset, so the last direction stays. Zero it at the top of every tick.`,
    md`Path following jitters at corners: calling \`target_position\` every frame restarts the path. Repath on a timer or when the goal moves.`,
    md`Allies stand in a queue behind the leader: give each a \`slot\` and flank the target at opposite angles.`,
    md`Allies burn the party's ATB: \`AllyAIController\` only sets \`wants_attack\` and \`wants_guard\`; abilities come from tactical commands.`,
  ],
  lessons: ['k02-1', 'k02-2', 'k02-3', 'k05-2', 'c05-2', 'm01-2', 'm04-3'],
  figure: { type: 'combat.ai', mode: 'perception' },
};
