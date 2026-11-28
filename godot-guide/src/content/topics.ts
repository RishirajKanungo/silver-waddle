// The Codex: a quick-reference card per topic (audio, physics, particles, ...), cross-linked to the
// lessons and figures that teach it. Topic entries live in ./topics/<id>.ts and export TOPIC.
// Lesson -> topic chips are derived from each topic's `lessons` list (one source of truth).
import type { Md, VizSpec, CodeLang } from './types';

export type TopicGroup = 'engine' | 'math' | 'gameplay' | 'combat' | 'systems' | 'presentation' | 'ship';
export const TOPIC_GROUPS: { id: TopicGroup; title: string }[] = [
  { id: 'engine', title: 'Engine basics' },
  { id: 'math', title: 'Game math' },
  { id: 'gameplay', title: 'Gameplay' },
  { id: 'combat', title: 'Combat & AI' },
  { id: 'systems', title: 'RPG systems' },
  { id: 'presentation', title: 'Look & sound' },
  { id: 'ship', title: 'Production & release' },
];

/** The fixed topic list. `icon` is a tile name in the `icons_topics` sheet. */
export const TOPIC_LIST: { id: string; title: string; group: TopicGroup; icon: string }[] = [
  { id: 'nodes', title: 'Nodes, scenes & signals', group: 'engine', icon: 'nodes' },
  { id: 'gdscript', title: 'GDScript', group: 'engine', icon: 'script' },
  { id: 'input', title: 'Input', group: 'engine', icon: 'input' },
  { id: 'resources', title: 'Resources & data', group: 'engine', icon: 'data' },
  { id: 'vectors', title: 'Vectors & transforms', group: 'math', icon: 'vector' },
  { id: 'motion', title: 'Motion & physics', group: 'math', icon: 'physics' },
  { id: 'curves', title: 'Easing, springs & noise', group: 'math', icon: 'curve' },
  { id: 'collision', title: 'Collision & queries', group: 'math', icon: 'collision' },
  { id: 'movement', title: 'Character movement & feel', group: 'gameplay', icon: 'movement' },
  { id: 'animation', title: 'Sprites & animation', group: 'gameplay', icon: 'animation' },
  { id: 'tilemaps', title: 'Tilemaps & worlds', group: 'gameplay', icon: 'tilemap' },
  { id: 'camera', title: 'Camera', group: 'gameplay', icon: 'camera' },
  { id: 'statemachines', title: 'State machines & components', group: 'gameplay', icon: 'state' },
  { id: 'combat', title: 'Hits & combat feel', group: 'combat', icon: 'sword' },
  { id: 'atb', title: 'ATB, tactical mode & stagger', group: 'combat', icon: 'atb' },
  { id: 'ai', title: 'Enemy & ally AI', group: 'combat', icon: 'ai' },
  { id: 'stats', title: 'Stats, damage & progression', group: 'systems', icon: 'stats' },
  { id: 'inventory', title: 'Items, gear & loot', group: 'systems', icon: 'chest' },
  { id: 'dialogue', title: 'Dialogue & quests', group: 'systems', icon: 'dialogue' },
  { id: 'saving', title: 'Saving', group: 'systems', icon: 'save' },
  { id: 'ui', title: 'UI, menus & HUD', group: 'presentation', icon: 'ui' },
  { id: 'audio', title: 'Audio', group: 'presentation', icon: 'audio' },
  { id: 'shaders', title: 'Shaders', group: 'presentation', icon: 'shader' },
  { id: 'particles', title: 'Particles & effects', group: 'presentation', icon: 'particles' },
  { id: 'lighting', title: 'Lighting & transitions', group: 'presentation', icon: 'light' },
  { id: 'debugging', title: 'Debugging, testing & performance', group: 'ship', icon: 'debug' },
  { id: 'production', title: 'Scope & production', group: 'ship', icon: 'map' },
  { id: 'steam', title: 'Export & Steam', group: 'ship', icon: 'steam' },
];

export interface Topic {
  id: string; // must be in TOPIC_LIST
  /** one or two sentences: what this is for in Shardbound */
  blurb: Md;
  /** the core ideas, each a short card (3–6). Keep each under ~80 words. */
  keyIdeas: { title: string; md: Md }[];
  /** Godot nodes/classes/APIs to know, with a one-line use (5–12). */
  api: { name: string; use: Md }[];
  /** formulas, when the topic has math (TeX, no $ delimiters) */
  formulas?: { name: string; tex: string; note?: Md }[];
  /** settings/numbers worth memorising: [label, value] (e.g. ['Physics ticks', '60 per second']) */
  numbers?: [string, string][];
  /** one or two copy-ready snippets; complete GDScript parses with gdparse unless fragment */
  snippets: { title: string; file?: string; lang?: CodeLang; code: string; fragment?: boolean }[];
  /** common mistakes, each one line */
  pitfalls: Md[];
  /** lesson ids that teach this topic, most central first */
  lessons: string[];
  /** a live figure to show on the card (an existing viz id with params) */
  figure?: VizSpec;
}

// ------------------------------------------------------------------------------------- loading
const topicFiles = import.meta.glob<{ TOPIC: Topic }>('./topics/*.ts', { eager: true });
const order = (id: string) => TOPIC_LIST.findIndex((t) => t.id === id);
/** Written topic entries, in TOPIC_LIST order (topics without an entry yet are skipped). */
export const TOPICS: Topic[] = Object.values(topicFiles)
  .map((m) => m.TOPIC)
  .filter(Boolean)
  .sort((a, b) => order(a.id) - order(b.id));
export const topicMeta = (id: string) => TOPIC_LIST.find((t) => t.id === id);
export const findTopic = (id: string) => TOPICS.find((t) => t.id === id);
/** Topic ids that list this lesson, most central first (by its position in each topic's list). */
export function topicsForLesson(lessonId: string): string[] {
  return TOPICS.filter((t) => t.lessons.includes(lessonId))
    .sort((a, b) => a.lessons.indexOf(lessonId) - b.lessons.indexOf(lessonId))
    .map((t) => t.id);
}
