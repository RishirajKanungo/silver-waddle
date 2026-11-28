import { md } from '../types';
import type { Topic } from '../topics';

export const TOPIC: Topic = {
  id: 'production',
  blurb: md`How Shardbound gets finished: estimate scope from content counts and measured costs, build a vertical slice before content, split it into milestones with acceptance criteria, keep a backlog and git history, playtest without helping, and stabilise a release candidate with a bug bash.`,
  keyIdeas: [
    {
      title: 'Content multiplies',
      md: md`Total effort $T = (1 + p)\,(F + \sum_i n_i c_i)$: fixed systems $F$ built once, content counts $n_i$ times your measured cost per item $c_i$, plus about 30% for polish and bugs. Rooms scale with play time ($60H/m$ rooms for $H$ hours at $m$ minutes each). When the date is too far, change the $n_i$, never the assumptions. Time your first room and your first enemy.`,
    },
    {
      title: 'Vertical slice first',
      md: md`A slice is 20–30 minutes built to final quality through every system: town, field, dungeon, the full party, ATB and stagger, abilities, shards, a shop, a quest, saving and the golem. It measures your real costs, shows whether combat is fun for 20 minutes, and becomes the demo and the trailer footage.`,
    },
    {
      title: 'Milestones you can check',
      md: md`A milestone is a playable build with **acceptance criteria** a playtester can verify: "Kai fights three slimes; every hit flashes, plays a sound and knocks back; no frame over 16.7 ms", never "combat works". 2–4 weeks each. Backlog items are a day or less, tagged must/should/could. After each milestone, multiply remaining estimates by actual/estimated so far.`,
    },
    {
      title: 'Playtest by watching',
      md: md`Give a build that runs without the editor, say "play as you would at home, think out loud", then stay silent. Note with timestamps where they hesitate, die, miss a telegraph or stop paying attention. Every urge to explain is a problem to fix in the game. One player lost is an anecdote; three of five lost in the same room is a problem.`,
    },
    {
      title: 'Stabilise, then ship',
      md: md`Feature freeze, then a bug bash on a release build with a checklist that crosses systems (save mid-fight, switch during stagger, open the menu during a transition). Reports need build, steps from a save, expected vs actual, frequency and evidence. A release candidate has no open P1/P2 bugs, all tests passing, and a full playthrough on every platform.`,
    },
    {
      title: 'Git as an undo for the whole project',
      md: md`Commit \`project.godot\`, scenes, resources, scripts, \`export_presets.cfg\`, assets with their \`.import\` files and the \`.uid\` files; ignore \`.godot/\`. Put PNG, WAV and OGG in Git LFS. Commit whenever something works and before every risky change. Resolve structural \`.tscn\` conflicts by taking one side whole and redoing the other change in the editor.`,
    },
  ],
  api: [
    { name: 'git init / git lfs install', use: md`Start version control and large-file storage for art and audio.` },
    { name: '.gitignore: .godot/', use: md`The editor cache; Godot rebuilds it on open.` },
    { name: '.gitattributes: * text=auto eol=lf', use: md`Same line endings on every OS, so scenes do not differ on every line.` },
    { name: 'git checkout --theirs scenes/field.tscn', use: md`Take one side of a scene conflict whole.` },
    { name: 'git tag', use: md`Mark the build that closed each milestone.` },
    { name: 'user://logs/', use: md`Godot's log files on desktop; testers attach them to reports.` },
    { name: 'ProjectSettings.globalize_path()', use: md`Turn \`user://\` into a real folder path to show a tester.` },
    { name: 'docs/backlog.md, docs/milestones.md', use: md`Course convention: the plan lives in the repository next to the code.` },
  ],
  formulas: [
    { name: 'Effort estimate', tex: md`T = (1 + p)\left(F + \sum_i n_i\,c_i\right), \quad \text{weeks} = \frac{T}{h}` },
    { name: 'Rooms from play time', tex: md`n_{\text{rooms}} = \frac{60\,H}{m}` },
    { name: 'Earliest finish', tex: md`\text{finish}(m) = \text{weeks}(m) + \max_{q \in \text{pre}(m)} \text{finish}(q)`, note: md`Alone, the finish date is the **total**; the critical path sets the **order**.` },
    { name: 'A rare bug across players', tex: md`P = 1 - (1 - p)^n` },
  ],
  numbers: [
    ['Polish and bug overhead', '+30% to start'],
    ['Minutes per room', 'about 4'],
    ['Slice length', '20 to 30 minutes'],
    ['Milestone size', '2 to 4 weeks'],
    ['Backlog item size', 'a day or less'],
    ['Silent playtest', '15 minutes'],
  ],
  snippets: [
    {
      title: 'A backlog that stays usable',
      file: 'docs/backlog.md',
      lang: 'text',
      code: md`# Milestone 3: Field combat (due week 9)

## Must
- [ ] Slime hops toward the player when within 96 px
- [ ] Slime contact damage, with 0.5 s i-frames on Kai
- [ ] Hit flash, sfx_hit and knockback on every connected hit

## Should
- [ ] Damage numbers rise and fade
- [ ] Bug: dash through a slime at a wall corner leaves Kai inside the wall (3 of 10 tries, save attached)

## Could
- [ ] Dust puff when a slime lands

## Won't (this milestone)
- Bat swooping attack (moved to M4)`,
    },
    {
      title: 'Godot project .gitignore',
      file: '.gitignore',
      lang: 'text',
      code: md`# Godot 4 editor cache: rebuilt on open
.godot/

# Build output
/build/

# OS clutter
.DS_Store
Thumbs.db`,
    },
  ],
  pitfalls: [
    md`Estimating with someone else's costs: the defaults in any calculator are guesses until you time your own room and enemy.`,
    md`Building every level as a grey box first: you learn whether combat is fun, and what content really costs, only at the end.`,
    md`"Combat works" as a milestone goal cannot be checked; write criteria a player can verify in the build.`,
    md`Explaining the controls during a playtest hides the exact problem the test was for.`,
    md`Adding features during the release candidate: each one brings new bugs into the build you are stabilising.`,
    md`Committing \`.godot/\` or binary art without LFS makes every clone carry every version of every file.`,
  ],
  lessons: ['p02-1', 'p04-1', 'p04-2', 'p04-3', 'p02-2', 'k03-3'],
  figure: { type: 'ship.scope', preset: 'slice' },
};
