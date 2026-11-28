import { md, gd } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'inventory',
  blurb: md`Items as \`ItemData\` resources, the bag as a Dictionary of item id → count in \`GameState\`, loot tables with weights, chests that open once per save, gear with shard sockets, and shops that check everything before changing anything.`,
  keyIdeas: [
    {
      title: 'Definitions vs ownership',
      md: md`An \`ItemData\` \`.tres\` describes a kind of item (id, name, icon, price, \`max_stack\`, kind, rarity, \`use_ability\`); it is shared and never changes in play. What the party *owns* is \`GameState.inventory: Dictionary\` of id → count, which saves as it is. Look items up with \`ItemData.find(id)\`, which loads \`res://resources/items/<id>.tres\`. \`EquipmentData\` extends \`ItemData\`.`,
    },
    {
      title: 'add_item returns what did not fit',
      md: md`\`GameState.add_item(id, count)\` adds up to \`max_stack\` and returns the leftover; a \`Pickup\` keeps the leftover on the ground. \`remove_item()\` returns false and changes nothing if the bag holds too few. Both emit \`Events.inventory_changed\`, which menus listen to. Use potions through their \`use_ability\`: an \`AbilityData\` with a \`HealEffect\`.`,
    },
    {
      title: 'Weighted loot tables',
      md: md`\`LootTable\`: \`guaranteed\` entries always drop, then \`rolls\` weighted picks where "nothing" has its own \`nothing_weight\`. Pick by drawing \`r\` in $[0, W)$ and subtracting weights until $r < 0$. Each entry's chance is $w_i / W$. Pass the \`RandomNumberGenerator\` in so tests can seed it.`,
    },
    {
      title: 'Chests open once per save',
      md: md`A chest's state lives in \`GameState.opened\` under a persistent id (\`"village/Objects/Chest2"\`, or an exported \`persist_id\`). On \`_ready()\`, an opened chest shows frame 1 and stops listening. On interact, **mark it opened first**, then roll and pay, so a doubled signal cannot pay twice.`,
    },
    {
      title: 'Shops: check, then change',
      md: md`\`Shop.buy()\` refuses when \`amount > max_buy()\` (limited by gold and by room in the stack) before touching gold or items, so a purchase completes fully or does nothing. Buy price $= \text{round}(\text{price} \times \text{price\_scale})$; sell price $= \lfloor 0.5 \times \text{price} \rfloor$; key items and price 0 cannot be sold.`,
    },
  ],
  api: [
    { name: 'Resource / .tres', use: md`\`ItemData\`, \`EquipmentData\`, \`ShardData\`, \`LootTable\`, \`ShopData\`: data edited in the Inspector.` },
    { name: '@export_range(1, 99) var max_stack', use: md`Stack limit; 1 for key items.` },
    { name: 'load("res://…/%s.tres" % id)', use: md`Look up a definition by its stable id at run time.` },
    { name: 'Dictionary.get(key, default)', use: md`\`int(inventory.get(id, 0))\`: a missing item counts as 0.` },
    { name: 'Array.sort_custom()', use: md`Menu sorting; arrays compare element-wise, so \`[a.kind, a.display_name] < [b.kind, b.display_name]\`.` },
    { name: 'RandomNumberGenerator.randf() / randi_range()', use: md`Loot picks and stack sizes; set \`seed\` in tests.` },
    { name: 'Area2D.body_entered', use: md`A \`Pickup\` on layer \`pickup\` (8), mask \`player\` (2).` },
    { name: 'Node.add_child.call_deferred()', use: md`Spawn drops from a death handler that runs inside physics.` },
    { name: 'ItemList', use: md`Quick shop and item menus; \`item_activated(index)\` buys or uses one.` },
  ],
  formulas: [
    { name: 'Chance of one weighted entry', tex: md`p_i = \frac{w_i}{w_{\text{nothing}} + \sum_j w_j}` },
    { name: 'At least one drop in n tries', tex: md`P = 1 - (1 - p)^n` },
    { name: 'Tries for confidence c', tex: md`n = \left\lceil \frac{\ln(1 - c)}{\ln(1 - p)} \right\rceil`, note: md`A 5% drop needs 59 kills for a 95% chance.` },
    { name: 'Expected gold per kill', tex: md`E = \frac{g_{\min} + g_{\max}}{2}` },
  ],
  numbers: [
    ['Default stack', '99'],
    ['Sell rate', '50% of price, floored'],
    ['Equipment slots', 'weapon, armour, accessory'],
    ['Inventory storage', 'Dictionary id → count'],
    ['Pickup layer / mask', '8 pickup / 2 player'],
    ['Drop spiral', '2.4 rad apart, radius 6 + 3i px'],
  ],
  snippets: [
    {
      title: 'Rolling a loot table',
      file: 'scripts/resources/loot_table.gd',
      code: gd`
class_name LootTable
extends Resource
## Guaranteed entries always drop; then rolls weighted picks, where "nothing" has a weight too.

@export var guaranteed: Array[LootEntry] = []
@export var weighted: Array[LootEntry] = []
@export var nothing_weight := 0.0
@export_range(0, 5) var rolls := 1
@export var gold_min := 0
@export var gold_max := 0


## Returns {ItemData: count}.
func roll(rng: RandomNumberGenerator) -> Dictionary:
    var drops := {}
    for entry in guaranteed:
        _add(drops, entry, rng)
    for i in rolls:
        var entry := _pick(rng)
        if entry != null:
            _add(drops, entry, rng)
    return drops


func chance_of(entry: LootEntry) -> float:
    var total := _total_weight()
    return entry.weight / total if total > 0.0 else 0.0


func _total_weight() -> float:
    var total := nothing_weight
    for entry in weighted:
        total += entry.weight
    return total


func _pick(rng: RandomNumberGenerator) -> LootEntry:
    var r := rng.randf() * _total_weight()
    for entry in weighted:
        r -= entry.weight
        if r < 0.0:
            return entry
    return null  # landed in the "nothing" share


func _add(drops: Dictionary, entry: LootEntry, rng: RandomNumberGenerator) -> void:
    drops[entry.item] = drops.get(entry.item, 0) + rng.randi_range(entry.min_count, entry.max_count)
`,
    },
    {
      title: 'The bag in GameState',
      file: 'scripts/autoload/game_state.gd',
      fragment: true,
      code: gd`
var inventory: Dictionary = {}  # item id -> count


func item_count(id: String) -> int:
    return int(inventory.get(id, 0))


## Adds up to the item's max_stack and returns how many did NOT fit.
func add_item(id: String, count: int = 1) -> int:
    var item := ItemData.find(id)
    var added := mini(count, item.max_stack - item_count(id))
    if added <= 0:
        return count
    inventory[id] = item_count(id) + added
    Events.inventory_changed.emit()
    return count - added
`,
    },
  ],
  pitfalls: [
    md`Storing \`ItemData\` objects in the save: save the id and the count, and look the definition up on load.`,
    md`A chest refills after leaving the room: its opened state lived on the node. Keep it in \`GameState.opened\`.`,
    md`Weights that "sum to 100" break when a designer adds an entry; divide by the actual total instead.`,
    md`Gold goes negative on a double-click: check \`max_buy()\` before subtracting, inside \`buy()\` itself.`,
    md`Editing an \`ItemData\` at run time (\`potion.price = 0\`) changes every potion in the game, because resources are shared.`,
    md`Pickups added straight from \`died\` during physics: use \`add_child.call_deferred()\`.`,
  ],
  lessons: ['r03-1', 'r03-2', 'r03-3', 'r01-2', 'g04-3', 'm05-3'],
  figure: { type: 'rpg.loot' },
};
