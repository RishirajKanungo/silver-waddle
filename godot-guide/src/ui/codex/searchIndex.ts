// The quick-search index: lessons, modules, Codex topics, figures, problems, assets and pages.
// Built once on first use; ranking is plain substring scoring, which is plenty for ~1000 entries.
import { LESSONS, MODULES, PROBLEMS, moduleNumber } from '../../content';
import { TOPIC_LIST, findTopic } from '../../content/topics';
import { SHEETS, SOUNDS } from '../../art';
import { VIZ } from '../../viz/registry';
import { groupTitle, plain } from './codexData';

export type HitKind = 'page' | 'topic' | 'lesson' | 'module' | 'figure' | 'problem' | 'asset' | 'sound';
export const KIND_LABEL: Record<HitKind, string> = {
  page: 'Page',
  topic: 'Codex',
  lesson: 'Lesson',
  module: 'Module',
  figure: 'Figure',
  problem: 'Problem',
  asset: 'Asset',
  sound: 'Sound',
};
const KIND_BOOST: Record<HitKind, number> = { page: 6, topic: 8, lesson: 7, module: 6, figure: 3, problem: 2, asset: 2, sound: 1 };

export interface Hit {
  kind: HitKind;
  title: string;
  sub: string;
  href: string;
  /** topic id (for the icon) or sheet id (for a thumbnail) */
  ref?: string;
  /** lowercased title, keywords */
  t: string;
  k: string;
}

export const PAGES: [string, string, string][] = [
  ['home', 'Course', 'All modules and today’s plan'],
  ['game', 'The Game', 'Play Shardbound as built so far'],
  ['codex', 'Codex', 'Quick-reference cards by topic'],
  ['codex-glossary', 'Glossary', 'Definitions and rules from the lessons'],
  ['review', 'Review', 'Spaced-repetition cards due today'],
  ['problems', 'Problems', 'Problem sets for every module'],
  ['drills', 'Drills', 'Generated practice'],
  ['questions', 'Questions', 'Design questions with model answers'],
  ['assets', 'Assets', 'Sprites, tiles, effects and sounds'],
  ['progress', 'Progress', 'Readiness, history and settings'],
];

let cache: Hit[] | null = null;
export function searchIndex(): Hit[] {
  if (cache) return cache;
  const out: Hit[] = [];
  const add = (h: Omit<Hit, 't' | 'k'> & { keys?: string }) => out.push({ ...h, t: h.title.toLowerCase(), k: (h.title + ' ' + h.sub + ' ' + (h.keys ?? '')).toLowerCase() });
  for (const [id, title, sub] of PAGES) add({ kind: 'page', title, sub, href: '#' + id });
  for (const m of TOPIC_LIST) {
    const t = findTopic(m.id);
    add({
      kind: 'topic',
      title: m.title,
      sub: t ? plain(t.blurb, 90) : groupTitle(m.group) + ' · being written',
      href: '#t-' + m.id,
      ref: m.id,
      keys: [m.id, m.icon, groupTitle(m.group), ...(t?.api.map((a) => a.name) ?? []), ...(t?.keyIdeas.map((k) => k.title) ?? [])].join(' '),
    });
  }
  for (const m of MODULES) {
    const n = moduleNumber(m.id);
    add({ kind: 'module', title: m.title, sub: `Module ${n} · ${m.lessons.length} lessons`, href: '#m-' + m.id, keys: m.summary + ' module ' + n });
  }
  for (const { lesson: l, module: m, index } of LESSONS) {
    const num = `${moduleNumber(m.id)}.${index + 1}`;
    add({ kind: 'lesson', title: l.title, sub: `${num} · ${m.title}`, href: '#l-' + l.id, keys: num + ' ' + l.id + ' ' + l.objectives.join(' ') });
    l.cells.forEach((c) => {
      if (c.kind !== 'viz') return;
      const cap = c.caption ? plain(c.caption, 80) : '';
      add({
        kind: 'figure',
        title: cap || figureName(c.viz.type),
        sub: `${figureName(c.viz.type)} · in ${num} ${l.title}`,
        href: '#l-' + l.id,
        keys: c.viz.type + ' ' + (VIZ[c.viz.type]?.doc ?? '') + ' ' + (c.task ?? ''),
      });
    });
  }
  for (const { problem: p, module: m, index } of PROBLEMS)
    add({ kind: 'problem', title: p.title, sub: `Problem ${moduleNumber(m.id)}.${index + 1} · ${m.title}`, href: '#ps-' + m.id, keys: p.type + ' ' + plain(p.statement, 200) });
  for (const s of Object.values(SHEETS))
    add({ kind: 'asset', title: s.title, sub: `${s.kind} · ${s.id} · ${s.file}`, href: '#asset-' + s.id, ref: s.id, keys: Object.keys(s.anims ?? {}).join(' ') + ' ' + (s.notes ?? '') });
  for (const s of Object.values(SOUNDS)) add({ kind: 'sound', title: s.title, sub: `${s.kind === 'music' ? 'music loop' : 'sound effect'} · ${s.file}`, href: '#asset-' + s.id, keys: s.id + ' ' + (s.notes ?? '') });
  return (cache = out);
}

/** 'core.pixelRamp' -> 'Pixel ramp' */
function figureName(type: string) {
  const last = type.split('.').pop() ?? type;
  const words = last.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Rank the index for a query. Every word must appear; title matches beat keyword matches. */
export function search(q: string, limit = 40): Hit[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const idx = searchIndex();
  if (!words.length) return [];
  const full = words.join(' ');
  const scored: [number, Hit][] = [];
  for (const h of idx) {
    let s = 0;
    let ok = true;
    for (const w of words) {
      if (h.t.startsWith(w)) s += 30;
      else if (h.t.includes(' ' + w)) s += 22;
      else if (h.t.includes(w)) s += 14;
      else if (h.k.includes(w)) s += 5;
      else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (h.t === full) s += 60;
    else if (h.t.startsWith(full)) s += 25;
    s += KIND_BOOST[h.kind];
    s -= Math.min(10, h.t.length / 12);
    scored.push([s, h]);
  }
  scored.sort((a, b) => b[0] - a[0]);
  // the same figure can appear in many lessons with the same caption: keep the first few
  const seen = new Map<string, number>();
  const res: Hit[] = [];
  for (const [, h] of scored) {
    const key = h.kind + '|' + h.title;
    const n = seen.get(key) ?? 0;
    if (n >= 2) continue;
    seen.set(key, n + 1);
    res.push(h);
    if (res.length >= limit) break;
  }
  return res;
}
