# Shardbound art direction (v2)

The learner wants Shardbound to look like a Final Fantasy game in pixel form: the richly shaded, expressive spritework of the SNES/GBA Final Fantasy era and its modern pixel remasters, and the vivid, high-detail top-down world of CrossCode. The art in this guide is the **visual target a professional pixel artist will be briefed from**, so it must communicate character, mood and world clearly. It is also the in-game art used by every lesson figure.

## Ground rules

- **Original designs only.** Take the *archetypes and craft* of FF7 and CrossCode (spiky-haired swordsman with an oversized blade, flower-themed healer, heavy-hitting bruiser; crystal magic; dense, sunlit tile worlds), never their actual characters. No Cloud, Tifa, Aerith, Lea, Buster Sword, Mako-green eyes plus SOLDIER uniform, Square Enix logos or names. A reader should think "this belongs in a Final Fantasy game", not "this is Cloud". Shardbound has to ship on Steam, so its characters must be its own.
- **The asset contract does not change.** Same sheet ids, frame sizes, origins, animation names and frame counts, and the same tile names (you may add tiles, rows and names, never remove or rename). 87 lessons and 90 figures read these. `src/art/art.test.ts` checks the contract and must stay green.
- **Palette:** use the v2 five-step ramps `R5` in `src/art/data/lib.ts` (index 0 of each ramp is its outline shade, 4 is the highlight) plus `C.ink2` (38) for eyes and the deepest outlines. Do not edit the palette; if a ramp is missing, mention it in your report and use the closest one.

## The look

**Proportions.** Characters fill their 32×32 frame: about 26–29 px tall, feet at y = 30 (origin (16, 30)). About 2.5 heads tall: the head is large and expressive (FF-remaster chibi), and the body is detailed enough to read the outfit. Enemies and the boss can be bigger and less stylised.

**Light and shading.**
- One warm key light from the top-left. Every form gets a 3–4 tone treatment from its ramp: shadow (1), base (2), light (3), and a small highlight (4) used sparingly on hair, metal, eyes and gems.
- Shadows lean violet/blue and lights lean warm (the ramps already do this). Never pillow-shade (outline-to-centre gradients).
- Dither only on large surfaces (golem stone, terrain), never on faces or small cloth.

**Outlines.** Selective outline ("sel-out"): each part is outlined with its own ramp's darkest shade, and `ink2` is used only where the silhouette meets the background on the shadow side (bottom/right) and for eye pupils. The silhouette must read at 1× against both grass and dark dungeon floors.

**Faces.** Eyes 2 px tall with a 1 px highlight, coloured irises on the party, eyebrows readable. Hair is the signature: 4 shades, distinct clumps/spikes, a bright rim on the lit side. Each party member must be recognisable from the hair silhouette alone.

**Animation.**
- Keep the existing frame counts.
- Make each frame count:
  - squash on the contact frame
  - anticipation before attacks
  - smear frames on slashes
  - secondary motion on hair, scarves, capes and braids, lagging one frame
- Idle animations breathe: a 1 px rise and fall, plus hair or cloth sway.

**World (CrossCode-like).**
- Saturated, sunlit, dense with small detail clusters: flowers, pebbles, grass tufts.
- Readable height: cliff tops get a bright rim, cliff faces are a clearly darker front plane, and there is a cast shadow and ambient occlusion at the base of every wall and object.
- Tiles tile seamlessly without visible repetition (2–3 variants of each common tile).

**Effects (FF magic).**
- Bright cores (crystal/gold ramp 4, white) fading through the ramp to transparent edges.
- Rings, sparkles and particles.
- Each element is distinct: fire is terracotta → gold, ice is crystal/water → white shards, cure is green/gold rising motes, stagger is a gold burst with a star shape.
- Limit-break energy uses violet and crystal.

**UI (classic JRPG window).**
- Deep blue vertical gradient window (navy ramp) with a 2 px light silver border and rounded 2 px corners, in the classic FF style.
- A white pointing-hand cursor.
- White text with a 1 px dark drop shadow.
- Gauges with a dark trough and a bright fill:
  - HP green → yellow → red
  - MP crystal
  - ATB gold segments
  - Stagger crimson/gold.

## Cast (original designs)

**Kai Arden, swordsman (sheet `hero`).** Ex-mercenary.
- **Hair:** spiky ash-silver hair swept up and back (`ash` ramp, very bright rim), the key silhouette.
- **Scarf:** a long crimson scarf whose tail trails behind him and animates (`crimson`).
- **Coat:** a navy high-collar short coat, open, over a dark undershirt (`navy`).
- **Armour:** a single steel pauldron on the left shoulder (`steel`), and brown belts and straps (`leather`).
- **Legs:** dark trousers and tall boots.
- **Eyes:** amber/gold.
- **Weapon:** an oversized single-edged broadsword with a crystal shard set near the guard (`steel` blade, `crystal` gem). It is worn on his back when idle and walking, and drawn for attack/dash/guard.
- **Personality:** confident, restless.
- **Portrait expressions:** neutral, smirk, serious, hurt.

**Lyra Vale, mage and healer (sheet `mage`).**
- **Hair:** long auburn hair in one thick side braid over her shoulder, with a rose-coloured flower ornament (`auburn` and `rose`). The braid swings.
- **Outfit:**
  - a white-and-sky dress (`ash` light tones with `water` trim)
  - a short rose cropped jacket (`rose`)
  - a gold pendant (`gold`)
  - light boots
- **Eyes:** green.
- **Weapon:** a slender white staff topped with a blooming crystal flower (`crystal`, `gold`).
- **Personality:** warm, perceptive.
- **Portraits:** neutral, smile, determined, surprised.

**Bram Holt, guardian (sheet `guard`).** Broad and tall in the frame.
- **Face:** deep tan skin (`tan`), a short dark beard, a scar across one brow, and a cloth headband.
- **Armour:** an olive/moss gambeson (`moss`) under steel plates on the shoulders and forearms.
- **Arms:** one huge iron gauntlet.
- **Gear:**
  - a tower shield with a gold crest (`steel`, `gold`)
  - a heavy flanged mace.
- **Personality:** calm, protective, dry humour.
- **Portraits:** neutral, grin, stern, pained.

**NPCs.**
- **`villager`, Elder Maren:** an elderly village leader with a wide-brimmed hat, shawl and walking staff (her portrait is used in the dialogue lessons).
- **`villager2`:** a distinct merchant girl with an apron, a headscarf and a ledger. Since `villager2` was a palette swap, make it a real second design.

**Enemies (an FF bestiary feel: cute-menacing at the low end, majestic at the top).**
- **`slime`:** a glossy translucent jelly with an inner core, big highlight and expressive eyes.
- **`bat`:** a leathery cave bat with veined wings and red eyes.
- **`skeleton`:** a rusted-armour skeleton knight with a tattered cape, a notched sword and a glowing eye socket.
- **`golem`:** an ancient ruin golem of mossy stone plates around a floating crystal core, with runes that glow during windup and slam, and the core dimming in stagger. It is a boss: make it imposing.

## New assets

| id | kind | frames | content |
|---|---|---|---|
| `portrait_kai`, `portrait_lyra`, `portrait_bram` | portrait | 48×48, 4 cols × 1 row | expressions in the order listed above; bust facing slightly right; transparent background; anims none; `tiles` names the expressions |
| `portrait_elder`, `portrait_merchant` | portrait | same | neutral, smile, worried, surprised |
| `art_kai`, `art_lyra`, `art_bram` | art | 64×96, 1 frame | full-body standing concept sprite, three-quarter view, hero pose, highest detail; the pixel-artist reference |
| `art_golem` | art | 96×96, 1 frame | boss concept sprite |
| `tiles_town` | tileset | 16×16 | town: house walls (plaster, timber frame, stone), roof tiles in terracotta and slate including ridge, eaves and corners, doors, windows (lit and unlit), shop signs, awnings, market stall, fountain (2×2+), lamp post, barrels, crates, flower boxes, cobblestone path variants, fence, well. Named tiles. |
| `icons_topics` | icon | 16×16 | one icon per topic in `src/content/topics.ts` `TOPIC_LIST` (`icon` field gives the tile name) |
| `logo_shardbound` | art | about 160×48, 1 frame | the game's pixel logo: crystal shard motif, gold/steel lettering |

## Review standard

- Render contact sheets at 4× and 1× (see `scratchpad/art/contact.ts` from the previous art pass, or write your own) and look at them.
- Compare against the quality bar: SNES/GBA Final Fantasy sprites and CrossCode environments.
- If a sprite would look out of place in those games, keep iterating. Iterate at least twice on each party member and the boss.
- Then check them in the real figures, e.g. `#l-c02-1`, `#game`, `#l-k01-3`, `#assets`.
