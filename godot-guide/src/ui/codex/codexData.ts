// Small lookups shared by the Codex page, the drawer and the search palette.
import { findLesson, moduleNumber } from '../../content';
import { TOPIC_LIST, TOPIC_GROUPS, findTopic } from '../../content/topics';
import { SHEETS, sheetCanvas } from '../../art';

/** "4.2" style number, title and module of a lesson id (undefined for unknown ids). */
export function lessonRef(id: string) {
  const f = findLesson(id);
  if (!f) return undefined;
  const n = moduleNumber(f.module.id);
  return { id, num: `${n}.${f.index + 1}`, title: f.lesson.title, moduleTitle: f.module.title, moduleNum: n, moduleId: f.module.id, minutes: f.lesson.minutes };
}

/** Topic ids in display order: grouped by TOPIC_GROUPS, then TOPIC_LIST order. */
export const TOPIC_ORDER: string[] = TOPIC_GROUPS.flatMap((g) => TOPIC_LIST.filter((t) => t.group === g.id).map((t) => t.id));

export function neighbours(id: string) {
  const i = TOPIC_ORDER.indexOf(id);
  const at = (k: number) => TOPIC_LIST.find((t) => t.id === TOPIC_ORDER[(k + TOPIC_ORDER.length) % TOPIC_ORDER.length]);
  return { prev: i >= 0 ? at(i - 1) : undefined, next: i >= 0 ? at(i + 1) : undefined };
}

export const groupTitle = (g: string) => TOPIC_GROUPS.find((x) => x.id === g)?.title ?? g;

/** Text used to filter a topic (title, group, blurb, idea titles, API names). */
export function topicHaystack(id: string): string {
  const m = TOPIC_LIST.find((t) => t.id === id);
  const t = findTopic(id);
  const parts = [m?.title, m?.id, m ? groupTitle(m.group) : '', t?.blurb, ...(t?.keyIdeas.map((k) => k.title) ?? []), ...(t?.api.map((a) => a.name) ?? [])];
  return parts.join(' ').toLowerCase();
}

/** Strip markdown/TeX markers for one-line previews. */
export function plain(md: string, max = 140): string {
  const s = md
    .replace(/\\`/g, '`')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}

let handUrl: string | null | undefined;
/** The menu cursor glove (ui_cursor frame 0) as a 3× data URL, for the JRPG hover pointer. */
export function handCursorUrl(): string | null {
  if (handUrl !== undefined) return handUrl;
  try {
    const def = SHEETS['ui_cursor'];
    if (!def) return (handUrl = null);
    const src = sheetCanvas('ui_cursor');
    const c = document.createElement('canvas');
    c.width = def.frameW * 3;
    c.height = def.frameH * 3;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, def.frameW, def.frameH, 0, 0, c.width, c.height);
    handUrl = c.toDataURL();
  } catch {
    handUrl = null;
  }
  return handUrl;
}

/** Sets --cx-hand on <html> once so every .cx-hand element can show the glove. */
export function installHandCursor() {
  if (typeof document === 'undefined' || document.documentElement.style.getPropertyValue('--cx-hand')) return;
  const u = handCursorUrl();
  if (u) document.documentElement.style.setProperty('--cx-hand', `url("${u}")`);
}
