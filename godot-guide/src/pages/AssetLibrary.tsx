import { useEffect, useState } from 'react';
import { SHEETS, SOUNDS } from '../art';
import { AssetsPanel, STARTER_PATH } from '../ui/Assets';
import { TOPIC_GROUPS, TOPIC_LIST } from '../content/topics';
import { TopicIcon, ICON_SHEET, iconTile } from '../ui/codex/TopicIcon';
import '../ui/codex/codex.css';

const GROUPS: [string, string[]][] = [
  ['Party', ['character']],
  ['Portraits', ['portrait']],
  ['Enemies', ['enemy']],
  ['People', ['npc']],
  ['Tilesets', ['tileset']],
  ['Objects', ['object']],
  ['Effects', ['fx']],
  ['Interface', ['ui', 'icon', 'font']],
  ['Concept art and logo', ['art']],
];
const TOPIC_ICONS = 'Topic icons';
const TABS = [...GROUPS.map(([g]) => g), TOPIC_ICONS, 'Sound', 'Music'];

/** The tab that holds an asset id (sheet or sound). */
function tabFor(id: string | undefined): string | undefined {
  if (!id) return undefined;
  const s = SHEETS[id];
  if (s) return GROUPS.find(([, kinds]) => kinds.includes(s.kind))?.[0];
  const snd = SOUNDS[id];
  if (snd) return snd.kind === 'music' ? 'Music' : 'Sound';
  return undefined;
}

/** `focus`: an asset id from #asset-<id>; the library opens at its tab. */
export function AssetLibrary({ focus }: { focus?: string } = {}) {
  const [tab, setTab] = useState(() => tabFor(focus) ?? 'Party');
  useEffect(() => {
    const t = tabFor(focus);
    if (t) setTab(t);
  }, [focus]);
  const sheets = Object.values(SHEETS);
  const sounds = Object.values(SOUNDS);
  const focusTitle = focus ? (SHEETS[focus]?.title ?? SOUNDS[focus]?.title) : undefined;
  return (
    <div className="page">
      <h1>Asset library</h1>
      <p className="lede">
        Every sprite, tile, effect and sound used in the lessons. All of it is original to this guide and released as CC0, so you can ship it in a commercial game. The files are in the starter
        project at <code>{STARTER_PATH}</code>.
      </p>
      <div className="ctl-seg lib-tabs" role="tablist">
        {TABS.map((g) => (
          <button key={g} role="tab" aria-selected={tab === g} className={tab === g ? 'on' : ''} onClick={() => setTab(g)}>
            {g}
          </button>
        ))}
      </div>
      {focusTitle && tabFor(focus) === tab && (
        <p className="small muted">
          Showing the tab with <b>{focusTitle}</b>.
        </p>
      )}
      {GROUPS.filter(([g]) => g === tab).map(([g, kinds]) => {
        // the focused asset first
        const ids = sheets
          .filter((s) => kinds.includes(s.kind))
          .map((s) => s.id)
          .sort((a, b) => (b === focus ? 1 : 0) - (a === focus ? 1 : 0));
        return ids.length ? <AssetsPanel key={g} ids={ids} title={null} /> : <p key={g} className="muted">No assets in this group yet.</p>;
      })}
      {tab === TOPIC_ICONS && <TopicIconsView />}
      {tab === 'Sound' && <AssetsPanel ids={sounds.filter((s) => s.kind === 'sfx').map((s) => s.id)} title={null} />}
      {tab === 'Music' && <AssetsPanel ids={sounds.filter((s) => s.kind === 'music').map((s) => s.id)} title={null} />}
    </div>
  );
}

/** Every Codex topic icon, by group, with its tile name, at 1×, 2× and 3×. */
function TopicIconsView() {
  const def = SHEETS[ICON_SHEET];
  const drawn = TOPIC_LIST.filter((t) => iconTile(t.icon) !== undefined).length;
  return (
    <section className="assets">
      <p className="small muted">
        One 16×16 icon per Codex topic, from the <code>{ICON_SHEET}</code> sheet{def ? <> ({def.file})</> : null}. {drawn} of {TOPIC_LIST.length} are drawn
        {drawn < TOPIC_LIST.length ? '; the rest show the initials placeholder until their tile exists.' : '.'} Tile names are the <code>icon</code> field in <code>src/content/topics.ts</code>.
      </p>
      {TOPIC_GROUPS.map((g) => (
        <div key={g.id} className="cx-iconset">
          <div className="cell-k">{g.title}</div>
          <div className="cx-icongrid">
            {TOPIC_LIST.filter((t) => t.group === g.id).map((t) => (
              <a key={t.id} href={'#t-' + t.id} className="cx-win cx-iconcell cx-hand">
                <span className="cx-iconsizes">
                  <TopicIcon id={t.id} size={16} />
                  <TopicIcon id={t.id} size={32} />
                  <TopicIcon id={t.id} size={48} />
                </span>
                <span className="cx-iconname">{t.title}</span>
                <code className="cx-icontile">
                  {t.icon}
                  {iconTile(t.icon) === undefined ? ' · placeholder' : ` · tile ${iconTile(t.icon)}`}
                </code>
              </a>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
