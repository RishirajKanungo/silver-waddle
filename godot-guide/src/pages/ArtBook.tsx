// The art book: Shardbound's visual target in one place, for the learner and for the pixel artist they
// will brief. Mock screens composed from the real sheets, the cast with concept sprites, portraits,
// turnarounds and palettes, the bestiary, the world, effects and UI, and the style rules.
import { useEffect, useMemo, useRef } from 'react';
import { SHEETS } from '../art';
import { browserLookup as L } from '../art/lookup';
import { MOCKUPS, mockBattle, mockEquip, mockField, mockTitle, mockTownDialogue } from '../art/mockups';
import type { RGBAImage } from '../art/types';
import { AnimPreview } from '../ui/Assets';
import './artbook.css';

// The world agent's demo scenes (world_scenes.ts exports functions such as demoTown()).
const worldMods = import.meta.glob<Record<string, unknown>>('../art/data/world_scenes.ts', { eager: true });
function worldScene(kind: 'town' | 'field' | 'dungeon'): RGBAImage | undefined {
  for (const m of Object.values(worldMods))
    for (const [name, fn] of Object.entries(m))
      if (typeof fn === 'function' && name.toLowerCase().includes(kind)) {
        try {
          const img = (fn as () => RGBAImage)();
          if (img && img.w && img.data) return img;
        } catch {
          return undefined;
        }
      }
  return undefined;
}
const sceneCache = new Map<string, RGBAImage | undefined>();
const scene = (k: 'town' | 'field' | 'dungeon') => {
  if (!sceneCache.has(k)) sceneCache.set(k, worldScene(k));
  return sceneCache.get(k);
};

export function renderMockup(id: string): RGBAImage {
  switch (id) {
    case 'title':
      return mockTitle(L, scene('field'));
    case 'town':
      return mockTownDialogue(L, scene('town'));
    case 'field':
      return mockField(L, scene('field'));
    case 'battle':
      return mockBattle(L, scene('dungeon'));
    default:
      return mockEquip(L);
  }
}

/** An RGBA image drawn at an integer scale, crisp. */
function Pixels({ img, scale = 3, className, label }: { img: RGBAImage | undefined; scale?: number; className?: string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !img) return;
    const src = document.createElement('canvas');
    src.width = img.w;
    src.height = img.h;
    const sctx = src.getContext('2d')!;
    const id = sctx.createImageData(img.w, img.h);
    id.data.set(img.data);
    sctx.putImageData(id, 0, 0);
    c.width = img.w * scale;
    c.height = img.h * scale;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, c.width, c.height);
  }, [img, scale]);
  if (!img) return null;
  return <canvas ref={ref} className={'ab-px ' + (className ?? '')} role="img" aria-label={label} />;
}

/** one frame of a sheet as an RGBA image */
function frameImage(id: string, frame: number): RGBAImage | undefined {
  const s = L(id);
  if (!s) return undefined;
  const { def, img } = s;
  const w = def.frameW, h = def.frameH, sx = (frame % def.cols) * w, sy = Math.floor(frame / def.cols) * h;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) data.set(img.data.subarray(((sy + y) * img.w + sx) * 4, ((sy + y) * img.w + sx + w) * 4), y * w * 4);
  return { w, h, data };
}

/** the distinct colours of an image, darkest first, grouped roughly by hue */
function paletteOf(img: RGBAImage | undefined, max = 40): string[] {
  if (!img) return [];
  const seen = new Map<string, number>();
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] < 128) continue;
    const h = '#' + [0, 1, 2].map((k) => img.data[i + k].toString(16).padStart(2, '0')).join('');
    seen.set(h, (seen.get(h) ?? 0) + 1);
  }
  const hsl = (h: string) => {
    const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let hue = 0;
    if (d) hue = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { hue: (hue * 60 + 360) % 360, l, s: d };
  };
  return [...seen.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([h]) => h)
    .sort((a, b) => {
      const A = hsl(a), B = hsl(b);
      const ga = A.s < 0.08 ? 99 : Math.round(A.hue / 40), gb = B.s < 0.08 ? 99 : Math.round(B.hue / 40);
      return ga - gb || A.l - B.l;
    });
}

function Swatches({ colors }: { colors: string[] }) {
  if (!colors.length) return null;
  return (
    <div className="ab-swatches" aria-label="palette">
      {colors.map((c) => (
        <span key={c} style={{ background: c }} title={c} />
      ))}
    </div>
  );
}

const CAST: { sheet: string; art: string; portrait: string; name: string; role: string; brief: string[]; expressions: string[] }[] = [
  {
    sheet: 'hero',
    art: 'art_kai',
    portrait: 'portrait_kai',
    name: 'Kai Arden',
    role: 'Swordsman · fast combos, builds ATB',
    brief: [
      'Spiky ash-silver hair swept up and back: the key silhouette, with a very bright rim on the lit side.',
      'A long crimson scarf whose tail trails and lags a frame behind every move.',
      'Navy high-collar short coat over a dark undershirt; one steel pauldron on the left shoulder; brown belts and straps.',
      'An oversized single-edged broadsword with a crystal shard near the guard, worn on his back until he fights.',
      'Amber eyes. Confident, restless; leans forward when idle.',
    ],
    expressions: ['neutral', 'smirk', 'serious', 'hurt'],
  },
  {
    sheet: 'mage',
    art: 'art_lyra',
    portrait: 'portrait_lyra',
    name: 'Lyra Vale',
    role: 'Mage and healer · spells, spends ATB',
    brief: [
      'Long auburn hair in one thick side braid over the shoulder, a rose flower ornament; the braid swings.',
      'White-and-sky dress, a short rose cropped jacket, a gold pendant, light boots.',
      'A slender white staff topped with a blooming crystal flower that glows when she casts.',
      'Green eyes. Warm and perceptive; casting poses are open and upright.',
    ],
    expressions: ['neutral', 'smile', 'determined', 'surprised'],
  },
  {
    sheet: 'guard',
    art: 'art_bram',
    portrait: 'portrait_bram',
    name: 'Bram Holt',
    role: 'Guardian · guard, pressure and stagger',
    brief: [
      'Broad and tall in the frame: deep tan skin, a short dark beard, a scar across one brow, a cloth headband.',
      'Olive gambeson under steel plates on the shoulders and forearms; one huge iron gauntlet.',
      'A tower shield with a gold crest and a heavy flanged mace.',
      'Calm, protective, dry humour; plants his feet when guarding.',
    ],
    expressions: ['neutral', 'grin', 'stern', 'pained'],
  },
];

const ENEMIES: { id: string; name: string; note: string }[] = [
  { id: 'slime', name: 'Slime', note: 'Glossy translucent jelly with a crystal core; squash and stretch on every hop.' },
  { id: 'bat', name: 'Cave bat', note: 'Veined wings and red eyes; flutters in a sine path.' },
  { id: 'skeleton', name: 'Skeleton knight', note: 'Rusted armour and a tattered cape; the blade heats red during the wind-up, the telegraph players learn to read.' },
  { id: 'golem', name: 'Ruin golem (boss)', note: 'Mossy carved stone around a floating crystal core; runes light up on wind-up and slam, the core goes dark when staggered.' },
];

const RULES: [string, string][] = [
  ['Resolution', '320×180 game pixels, integer-scaled (×4 = 1280×720, ×6 = 1920×1080). 16×16 tiles; characters on 32×32 frames, about 26–29 px tall, feet at y = 30.'],
  ['Proportions', 'About 2.5 heads tall: a large expressive head (eyes 2 px tall with a highlight) on a body detailed enough to read the outfit. Recognisable from the hair silhouette alone.'],
  ['Light', 'One warm key light from the top-left. Shadows lean violet/blue, lights lean warm yellow. 3–4 tones per material; the brightest tone only on hair, metal, eyes and gems.'],
  ['Outlines', 'Selective outline: each part outlined in the darkest shade of its own ramp; near-black only on the shadow side of the silhouette and for pupils. No pillow shading; dither only on large stone and terrain.'],
  ['Animation', 'Squash on contact frames, anticipation before attacks, smear frames on slashes, secondary motion (hair, scarf, braid, cape) lagging one frame. Idles breathe by 1 px.'],
  ['World', 'Saturated and sunlit, dense with small detail clusters. Height must read: bright rims on cliff tops, darker front faces, cast shadows and ambient occlusion at every base.'],
  ['Effects', 'Bright white/gold cores fading through the element’s ramp: fire terracotta to gold, ice crystal shards, cure green/gold motes, stagger gold stars, limit violet and crystal.'],
  ['Interface', 'The classic JRPG window: deep blue gradient, 2 px light silver border, rounded corners; a white pointing-hand cursor; white text with a dark shadow; gauges with dark troughs and bright fills.'],
];

export function ArtBook() {
  const mockups = useMemo(() => MOCKUPS.map((m) => ({ ...m, img: renderMockup(m.id) })), []);
  const town = scene('town'), field = scene('field'), dungeon = scene('dungeon');
  return (
    <div className="page artbook">
      <header className="ab-head">
        <Pixels img={L('logo_shardbound')?.img} scale={3} label="Shardbound logo" className="ab-logo" />
        <div>
          <h1>Art book</h1>
          <p className="lede">
            How Shardbound should look, in one place: mock screens of the finished game, the cast, the bestiary, the world, effects and interface, and the rules that hold it together. Everything is
            drawn from the course’s own sprite sheets, so this page doubles as the brief for a pixel artist. The same images are exported as PNGs to <code>godot-guide/art-direction/</code> in the
            repository.
          </p>
        </div>
      </header>

      <nav className="ab-toc" aria-label="sections">
        {['Screens', 'Cast', 'Bestiary', 'World', 'Effects and UI', 'Style rules', 'Briefing an artist'].map((s) => (
          <a key={s} href={'#artbook'} onClick={(e) => (e.preventDefault(), document.getElementById('ab-' + s.split(' ')[0].toLowerCase())?.scrollIntoView({ behavior: 'smooth' }))}>
            {s}
          </a>
        ))}
      </nav>

      <section id="ab-screens">
        <h2>Screens from the finished game</h2>
        <p className="ab-sub">Composed at the game’s real resolution (320×180) from the sheets in this course, then scaled 3×. These are targets, not screenshots of a build.</p>
        <div className="ab-shots">
          {mockups.map((m) => (
            <figure key={m.id} className="ab-shot">
              <Pixels img={m.img} scale={3} label={m.title} />
              <figcaption>
                <b>{m.title}.</b> {m.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="ab-cast">
        <h2>The cast</h2>
        {CAST.map((c) => {
          const art = L(c.art)?.img;
          const portraitN = SHEETS[c.portrait]?.cols ?? 0;
          return (
            <article key={c.sheet} className="ab-char">
              <div className="ab-char-art">
                <Pixels img={art} scale={4} label={`${c.name}, concept sprite`} />
              </div>
              <div className="ab-char-body">
                <h3>{c.name}</h3>
                <div className="ab-role">{c.role}</div>
                <ul className="ab-brief">
                  {c.brief.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <div className="ab-label">Portraits</div>
                <div className="ab-row">
                  {Array.from({ length: portraitN }, (_, k) => (
                    <figure key={k} className="ab-cell">
                      <Pixels img={frameImage(c.portrait, k)} scale={2} label={`${c.name} ${c.expressions[k] ?? ''}`} />
                      <figcaption>{c.expressions[k] ?? k}</figcaption>
                    </figure>
                  ))}
                </div>
                <div className="ab-label">In game (32×32), turnaround and key animations</div>
                <div className="ab-row">
                  {['idle_down', 'idle_side', 'idle_up', 'walk_down', 'walk_side', 'attack_side', 'dash_side', c.sheet === 'mage' ? 'cast' : 'guard', 'hurt'].map((a) =>
                    SHEETS[c.sheet]?.anims?.[a] ? <AnimPreview key={a} id={c.sheet} anim={a} scale={3} /> : null,
                  )}
                </div>
                <div className="ab-label">Palette</div>
                <Swatches colors={paletteOf(art)} />
              </div>
            </article>
          );
        })}
        <div className="ab-npcs">
          {[
            ['villager', 'portrait_elder', 'Elder Maren', 'Village leader: wide-brimmed hat, shawl, walking staff.'],
            ['villager2', 'portrait_merchant', 'The merchant', 'Headscarf, apron and ledger; runs the shop in Brightwater.'],
          ].map(([sheet, portrait, name, note]) => (
            <article key={sheet} className="ab-npc">
              <Pixels img={frameImage(portrait, 0)} scale={2} label={name} />
              <div>
                <h4>{name}</h4>
                <p>{note}</p>
                <div className="ab-row">
                  {['idle_down', 'walk_side'].map((a) => (SHEETS[sheet]?.anims?.[a] ? <AnimPreview key={a} id={sheet} anim={a} scale={2} /> : null))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="ab-bestiary">
        <h2>Bestiary</h2>
        <div className="ab-beasts">
          {ENEMIES.map((e) => (
            <article key={e.id} className="ab-beast">
              <h4>{e.name}</h4>
              <p>{e.note}</p>
              <div className="ab-row">
                {Object.keys(SHEETS[e.id]?.anims ?? {}).map((a) => (
                  <AnimPreview key={a} id={e.id} anim={a} scale={e.id === 'golem' ? 2 : e.id === 'skeleton' ? 3 : 4} />
                ))}
              </div>
            </article>
          ))}
        </div>
        <figure className="ab-boss">
          <Pixels img={L('art_golem')?.img} scale={4} label="Ruin golem concept sprite" />
          <figcaption>
            <b>Ruin golem, concept sprite (96×96).</b> The boss reference: carved ruin stone, lichen and vines, a floating crystal core that lights the arch, runes that glow during the wind-up.
          </figcaption>
        </figure>
      </section>

      <section id="ab-world">
        <h2>The world</h2>
        <p className="ab-sub">Scenes assembled only from the 16×16 tilesets in the starter project.</p>
        <div className="ab-shots">
          {[
            [town, 'Brightwater', 'Timber-framed houses, terracotta roofs, the market and the fountain.'],
            [field, 'The cliffs above town', 'Elevation levels with bright rims, darker faces and cast shadows; stairs and paths connect them.'],
            [dungeon, 'The crystal ruins', 'Carved stone, glowing crystal veins and torches: the dungeon that ends with the golem.'],
          ].map(([img, title, cap]) =>
            img ? (
              <figure key={title as string} className="ab-shot">
                <Pixels img={img as RGBAImage} scale={(img as RGBAImage).w > 400 ? 2 : 3} label={title as string} />
                <figcaption>
                  <b>{title as string}.</b> {cap as string}
                </figcaption>
              </figure>
            ) : null,
          )}
        </div>
      </section>

      <section id="ab-effects">
        <h2>Effects and interface</h2>
        <div className="ab-row ab-fx">
          {['fx_slash', 'fx_hit', 'fx_fireball', 'fx_ice', 'fx_explosion', 'fx_heal', 'fx_stagger', 'fx_levelup', 'fx_dust'].map((id) =>
            SHEETS[id] ? (
              <figure key={id} className="ab-cell">
                <AnimPreview id={id} anim="play" scale={SHEETS[id].frameW > 32 ? 2 : 3} />
                <figcaption>{id.replace('fx_', '')}</figcaption>
              </figure>
            ) : null,
          )}
        </div>
        <div className="ab-ui">
          <Pixels img={L('icons')?.img} scale={3} label="item icons" />
          <Pixels img={L('ui_bars')?.img} scale={3} label="gauges" />
          <Pixels img={L('ui_panel')?.img} scale={4} label="window nine-slice" />
        </div>
      </section>

      <section id="ab-style">
        <h2>Style rules</h2>
        <dl className="ab-rules">
          {RULES.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="ab-briefing">
        <h2>Briefing a pixel artist</h2>
        <ol className="ab-steps">
          <li>
            <b>Send this page and the PNGs</b> in <code>godot-guide/art-direction/</code>: the mock screens, the concept sprites, portraits and the style rules. They show the target better than any
            mood board of other games.
          </li>
          <li>
            <b>Keep the technical contract</b> fixed so the code keeps working: 320×180, 16×16 tiles, 32×32 character frames with feet at (16, 30), the animation names and frame counts in{' '}
            <code>assets/README.md</code>.
          </li>
          <li>
            <b>Ask for a paid style test first</b>: Kai’s idle and walk in four directions and one 6×4-tile patch of the town. Judge it in the game at 1×, next to these placeholders.
          </li>
          <li>
            <b>Say what may change</b>: faces, costume detail, palette fine-tuning and animation timing are theirs to improve. Silhouettes, colour identity (Kai silver/crimson/navy, Lyra auburn/rose/white,
            Bram tan/olive/steel) and readability at 1× are the brief.
          </li>
          <li>
            <b>Agree on rights in writing</b>: full commercial rights, delivery as layered source files (Aseprite) plus exported sheets, and a credit line.
          </li>
        </ol>
      </section>
    </div>
  );
}
