import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'stats',
  blurb: md`The numbers behind every hit and level: \`CharacterStats\` (four primaries and their growth), a live \`StatBlock\` with modifiers from gear and statuses, the \`DamageCalc\` pipeline, and the XP curve that sets how fast the party grows.`,
  keyIdeas: [
    {
      title: 'Primaries derive everything',
      md: md`\`CharacterStats\` holds strength, vitality, spirit and agility at level 1 and a growth per level: $\text{base} + g(L-1)$, floored. Derived stats come from them: max HP $= 40 + 10\,\text{VIT}$, attack $= 2\,\text{STR}$, magic $= 2\,\text{SPI}$, defence $=$ VIT, magic defence $=$ SPI. Change one growth number and the whole curve shifts.`,
    },
    {
      title: 'Modifiers by source',
      md: md`A \`StatBlock\` keeps base values plus one modifier list per **source** (a \`Loadout\`, a status). \`set_source()\` replaces a source's list; \`remove_source()\` drops it. Final $= (\text{base} + \sum \text{flat}) \times (1 + \sum \text{percent}/100)$, rounded once. Recalculate lazily on read and emit \`changed\` once per frame with \`call_deferred\`.`,
    },
    {
      title: 'The damage pipeline',
      md: md`\`DamageCalc.calculate()\` is a pure static function: power × offence → × $100/(100 + \text{def})$ → × damage taken → × element (2 weak, 1, 0.5 resist, 0 immune, −1 absorb) → × stagger multiplier → × 1.5 on crit → round once, minimum 1 unless immune. It returns a \`Result\` with every intermediate step, for the battle log and tests.`,
    },
    {
      title: 'Ratio defence never reaches zero',
      md: md`Subtractive defence (\`atk - def\`) hits zero and makes armour all-or-nothing. The ratio form $100/(100+d)$ halves damage at 100 defence, thirds it at 200, and each extra point matters a little less. Effective HP is $\text{HP}\cdot(1 + d/100)$, so defence and HP trade linearly.`,
    },
    {
      title: 'XP curves and levels',
      md: md`Shardbound uses a power curve: XP to next $= \text{round}(25 L^{1.5})$, max level 50. Store XP *into the current level* and carry the overflow with a \`while\` loop, so one big reward can grant several levels. Shards level separately with AP thresholds (\`ap_to_level = [200, 600]\`).`,
    },
  ],
  api: [
    { name: 'Resource + @export_group', use: md`\`CharacterStats\` and \`EnemyData\` as \`.tres\` files edited in the Inspector.` },
    { name: 'RefCounted', use: md`\`StatBlock\`, \`DamageCalc\`, \`HitData\`: data without a node, freed when unreferenced.` },
    { name: 'PackedFloat64Array / PackedInt32Array', use: md`Base and final values indexed by \`Rpg.Stat\`.` },
    { name: 'Callable.call_deferred()', use: md`Coalesce many modifier changes into one \`changed\` signal at frame end.` },
    { name: 'roundi() / floori() / maxi()', use: md`Integer results; round once at the end of the pipeline.` },
    { name: 'pow(level, exponent)', use: md`XP curve shapes; \`exp\` for exponential growth.` },
    { name: 'RandomNumberGenerator', use: md`Seeded crit and variance rolls; pass \`crit_roll\` in so tests stay deterministic.` },
    { name: 'enum Stat { … } on class Rpg', use: md`Course pattern: write \`Rpg.Stat.ATTACK\` anywhere; \`Rpg.Stat.size()\` sizes arrays.` },
    { name: 'DamageCalc.calculate()', use: md`Course API: attacker, target, power, element, is_magic, stagger multiplier, crit roll → \`Result\`.` },
  ],
  formulas: [
    { name: 'Final stat', tex: md`s = \left(b + \textstyle\sum f\right)\left(1 + \frac{\sum p}{100}\right)` },
    { name: 'Damage', tex: md`D = \max\!\left(1,\ \text{round}\!\left(P \cdot A \cdot \frac{100}{100 + d} \cdot e \cdot m \cdot c\right)\right)`, note: md`$P$ power, $A$ attack or magic, $d$ defence, $e$ element, $m$ stagger multiplier, $c$ 1.5 on a crit.` },
    { name: 'Effective HP', tex: md`\text{EHP} = \text{HP}\left(1 + \frac{d}{100}\right)` },
    { name: 'XP to next level', tex: md`\text{xp}(L) = \text{round}\!\left(25\,L^{1.5}\right)`, note: md`Level 10 → 11 costs $25 \cdot 10^{1.5} \approx 791$ XP.` },
    { name: 'Expected crit damage', tex: md`E = D\,(1 + 0.5\,p_{\text{crit}})` },
  ],
  numbers: [
    ['Defence for half damage', '100'],
    ['Crit multiplier', '1.5'],
    ['Base crit chance', '5%'],
    ['Element multipliers', '2 / 1 / 0.5 / 0 / −1'],
    ['Max HP', '40 + 10 × VIT'],
    ['XP curve', '25 × L^1.5, max level 50'],
    ['Shard AP thresholds', '200, 600'],
    ['Normal fight length', '30 to 90 s'],
  ],
  snippets: [
    {
      title: 'The damage pipeline, compact',
      file: 'scripts/damage_formula.gd',
      code: gd`
class_name DamageFormula
extends RefCounted
## A compact version of r01's pipeline, kept free of nodes so it can be unit tested.
## r01's DamageCalc adds magic, damage taken, the stagger multiplier and absorb.

const CRIT_MULTIPLIER := 1.5


static func compute(attack: int, power: float, defence: int, element_mult := 1.0, crit := false) -> int:
    # defence divides instead of subtracting, so high defence never reaches zero damage
    var dmg := attack * power * 100.0 / (100.0 + defence)
    dmg *= element_mult
    if crit:
        dmg *= CRIT_MULTIPLIER
    # every hit does at least 1 damage, so the player always sees progress
    return maxi(1, floori(dmg))
`,
    },
    {
      title: 'Level-ups with carry-over',
      file: 'scripts/rpg/party_member.gd',
      fragment: true,
      code: gd`
## Adds XP and levels up as many times as it pays for. Returns the levels gained.
func add_xp(amount: int) -> int:
    var gained := 0
    xp += amount
    # a boss reward can be worth several levels: keep going while the bar overflows
    while level < Progression.MAX_LEVEL and xp >= Progression.xp_to_next(level):
        xp -= Progression.xp_to_next(level)
        level += 1  # the setter rebuilds the stats
        gained += 1
        leveled_up.emit(level)
    return gained
`,
    },
  ],
  pitfalls: [
    md`\`100 / (100 + defence)\` with ints truncates to 0: write \`100.0\`.`,
    md`Rounding at every stage drifts results by several points; keep floats and round once at the end.`,
    md`Equipping the same sword twice stacks its bonus: give each source one list and replace it with \`set_source()\`, never append.`,
    md`A resisted hit shows 0 and feels like a miss: clamp to a minimum of 1 unless the multiplier is exactly 0.`,
    md`Absorb (−1) clamped to 1 damage: handle negative results as healing before the minimum.`,
    md`Levelling with \`if\` instead of \`while\` loses the extra levels from one large reward.`,
  ],
  lessons: ['r01-3', 'r01-1', 'm05-1', 'r02-3', 'm05-2', 'r01-2', 'm05-3'],
  figure: { type: 'rpg.damage' },
};
