// The pieces of a Codex card, used at full size on the topic page and compact in the lesson drawer.
import type { Topic } from '../../content/topics';
import { Md, TeX } from '../Markup';
import { CodeBlock } from '../GameCells';
import { lessonRef } from './codexData';
import './codex.css';

export function KeyIdeas({ t }: { t: Topic }) {
  return (
    <div className="cx-ideas">
      {t.keyIdeas.map((k, i) => (
        <article key={i} className="cx-idea">
          <div className="cx-idea-h">
            <span className="cx-idea-n">{i + 1}</span>
            <h3>{k.title}</h3>
          </div>
          <Md text={k.md} className="cx-idea-md" />
        </article>
      ))}
    </div>
  );
}

export function ApiTable({ t, limit }: { t: Topic; limit?: number }) {
  const rows = limit ? t.api.slice(0, limit) : t.api;
  return (
    <div className="cx-api">
      <table>
        <tbody>
          {rows.map((a, i) => (
            <tr key={i}>
              <th scope="row">
                <code>{breakable(a.name)}</code>
              </th>
              <td>
                <Md text={a.use} inlineOnly />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {limit && t.api.length > limit && <div className="cx-more small muted">and {t.api.length - limit} more on the full card</div>}
    </div>
  );
}

/** Allow line breaks after dots, commas and before parentheses in long API names. */
function breakable(name: string) {
  return name.split(/(?<=[.,/])|(?=\()/).map((part, i) => (
    <span key={i}>
      {i > 0 && <wbr />}
      {part}
    </span>
  ));
}

export function Formulas({ t }: { t: Topic }) {
  if (!t.formulas?.length) return null;
  return (
    <div className="cx-formulas">
      {t.formulas.map((f, i) => (
        <div key={i} className="cx-formula">
          <div className="cx-formula-name">{f.name}</div>
          <TeX display>{f.tex}</TeX>
          {f.note && <Md text={f.note} className="cx-formula-note" />}
        </div>
      ))}
    </div>
  );
}

/** Numbers to remember, as a JRPG status window. */
export function Numbers({ t }: { t: Topic }) {
  if (!t.numbers?.length) return null;
  return (
    <dl className="cx-win cx-numbers">
      {t.numbers.map(([k, v], i) => (
        <div key={i} className="cx-num">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Snippets({ t, limit, compact }: { t: Topic; limit?: number; compact?: boolean }) {
  const list = limit ? t.snippets.slice(0, limit) : t.snippets;
  return (
    <div className="cx-snippets">
      {list.map((s, i) => (
        <div key={i} className="cx-snippet">
          {s.title && <div className="cx-snippet-t">{s.title}</div>}
          <CodeBlock code={s.code} file={s.file} lang={s.lang} compact={compact} />
        </div>
      ))}
    </div>
  );
}

export function Pitfalls({ t }: { t: Topic }) {
  return (
    <ul className="cx-pitfalls">
      {t.pitfalls.map((p, i) => (
        <li key={i}>
          <span className="cx-pit-mark" aria-hidden="true">
            !
          </span>
          <Md text={p} inlineOnly />
        </li>
      ))}
    </ul>
  );
}

/** "Learn it in" lesson links with module and lesson numbers. */
export function LearnIn({ t, current, limit }: { t: Topic; current?: string; limit?: number }) {
  const refs = t.lessons.map(lessonRef).filter((r): r is NonNullable<typeof r> => !!r);
  const shown = limit ? refs.slice(0, limit) : refs;
  if (!shown.length) return <p className="muted small">No lessons linked yet.</p>;
  return (
    <ol className="cx-learn">
      {shown.map((r) => (
        <li key={r.id} className={r.id === current ? 'here' : ''}>
          <a href={'#l-' + r.id}>
            <span className="cx-learn-n">{r.num}</span>
            <span className="cx-learn-t">
              <b>{r.title}</b>
              <span className="cx-learn-m">
                Module {r.moduleNum} · {r.moduleTitle}
              </span>
            </span>
            {r.id === current && <span className="cx-here">this lesson</span>}
          </a>
        </li>
      ))}
    </ol>
  );
}
