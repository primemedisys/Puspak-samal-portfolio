import { Fragment } from 'react';
import { CircleCheck, Lightbulb } from 'lucide-react';
import { cn } from '../../utils/cn';

// Renders the simple text format used by blogs and articles (written in the dashboard):
//   blank line  → new paragraph        "## Title" → heading        "### Title" → small heading
//   "- item"    → bullet list          "> text"   → highlighted tip box        **bold** inside any line
// Text is rendered as React text nodes – HTML typed by the author is shown literally, never executed.

const inline = (text) =>
  text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-ink dark:text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );

export function parseBlocks(source = '') {
  const blocks = [];
  for (const chunk of String(source).replace(/\r\n/g, '\n').split(/\n{2,}/)) {
    const lines = chunk.split('\n').filter((l) => l.trim());
    if (!lines.length) continue;
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      blocks.push({ type: 'list', items: lines.map((l) => l.replace(/^\s*[-*]\s+/, '')) });
    } else if (lines[0].startsWith('### ')) {
      blocks.push({ type: 'h3', text: lines[0].slice(4) });
      if (lines.length > 1) blocks.push({ type: 'p', text: lines.slice(1).join(' ') });
    } else if (lines[0].startsWith('## ')) {
      blocks.push({ type: 'h2', text: lines[0].slice(3) });
      if (lines.length > 1) blocks.push({ type: 'p', text: lines.slice(1).join(' ') });
    } else if (lines[0].startsWith('> ')) {
      blocks.push({ type: 'tip', text: lines.map((l) => l.replace(/^>\s?/, '')).join(' ') });
    } else {
      blocks.push({ type: 'p', text: lines.join(' ') });
    }
  }
  return blocks;
}

export default function RichText({ source, className }) {
  return (
    <div className={cn('space-y-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300', className)}>
      {parseBlocks(source).map((b, i) => {
        if (b.type === 'h2') return <h2 key={i} className="pt-3 text-xl">{b.text}</h2>;
        if (b.type === 'h3') return <h3 key={i} className="pt-2 text-lg">{b.text}</h3>;
        if (b.type === 'list')
          return (
            <ul key={i} className="space-y-2">
              {b.items.map((item, j) => (
                <li key={j} className="flex gap-2.5">
                  <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-accent-500" aria-hidden="true" />
                  <span>{inline(item)}</span>
                </li>
              ))}
            </ul>
          );
        if (b.type === 'tip')
          return (
            <aside key={i} className="flex gap-3 rounded-2xl border border-accent-200 dark:border-accent-500/30 bg-accent-50/70 p-4 text-accent-900 dark:text-accent-100">
              <Lightbulb className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden="true" />
              <p>{inline(b.text)}</p>
            </aside>
          );
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}
