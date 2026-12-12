import React from 'react';

interface RichTextViewProps {
  text: string;
  fontSize?: 'normal' | 'large';
  highlightQuery?: string;
}

type Block =
  | { type: 'heading'; text: string }
  | { type: 'step'; text: string }
  | { type: 'callout'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'paragraph'; text: string };

function parseBlocks(raw: string): Block[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let listBuf: string[] = [];

  const flushList = () => {
    if (listBuf.length > 0) {
      blocks.push({ type: 'list', items: listBuf });
      listBuf = [];
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (!trimmed || /^[_─\-=]{4,}$/.test(trimmed)) {
      flushList();
      continue;
    }

    if (/^[\*\-•]\s+/.test(trimmed)) {
      listBuf.push(trimmed.replace(/^[\*\-•]\s+/, '').trim());
      continue;
    }

    flushList();

    if (/^(Krok\s+\d+|Etap\s+\d+|ETAP\s+\d+|CZĘŚĆ\s+\d+)/i.test(trimmed)) {
      blocks.push({ type: 'step', text: trimmed });
      continue;
    }

    if (
      trimmed.startsWith('👉') ||
      /^(Przykład|Uwaga|Ważne|Podsumowanie|Odpowiedź|Odp\b|Komentarz|Wskazówka)/i.test(
        trimmed,
      )
    ) {
      blocks.push({ type: 'callout', text: trimmed.replace(/^👉\s*/, '') });
      continue;
    }

    const nextTrimmed = lines[i + 1]?.trim() ?? '';
    const isShortStandalone =
      trimmed.length >= 3 &&
      trimmed.length <= 72 &&
      !trimmed.endsWith('.') &&
      !trimmed.endsWith(',') &&
      !trimmed.endsWith(';') &&
      (nextTrimmed === '' || /^[A-ZŁŚŻŹĆŃÓ0-9\*•\-]/.test(nextTrimmed));

    if (isShortStandalone && !/^\d+[.)]\s/.test(trimmed) && !trimmed.includes('=')) {
      blocks.push({ type: 'heading', text: trimmed });
      continue;
    }

    blocks.push({ type: 'paragraph', text: trimmed });
  }

  flushList();
  return blocks;
}

function renderHighlighted(text: string, query?: string): React.ReactNode {
  if (!query || query.trim().length < 2) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark
        key={i}
        className="rounded bg-amber-400/35 px-0.5 text-slate-950 dark:bg-amber-400/30 dark:text-amber-100"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

export function RichTextView({
  text,
  fontSize = 'normal',
  highlightQuery,
}: RichTextViewProps) {
  const blocks = React.useMemo(() => parseBlocks(text), [text]);
  const textScale =
    fontSize === 'large' ? 'text-[16.5px] leading-8' : 'text-[15px] leading-7';

  return (
    <div className={`space-y-3.5 text-slate-700 dark:text-slate-300 ${textScale}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <h4
              key={idx}
              className="pt-3 font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              {renderHighlighted(block.text, highlightQuery)}
            </h4>
          );
        }

        if (block.type === 'step') {
          return (
            <div
              key={idx}
              className="mt-4 rounded-lg border border-slate-200 bg-slate-100/80 px-3.5 py-2 font-display text-sm font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-800/70 dark:text-amber-300"
            >
              {renderHighlighted(block.text, highlightQuery)}
            </div>
          );
        }

        if (block.type === 'callout') {
          return (
            <div
              key={idx}
              className="rounded-lg border border-amber-500/25 bg-amber-50/80 px-4 py-3 text-slate-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-100/95"
            >
              {renderHighlighted(block.text, highlightQuery)}
            </div>
          );
        }

        if (block.type === 'list') {
          return (
            <ul key={idx} className="space-y-1.5 pl-5 list-disc marker:text-amber-600 dark:marker:text-amber-400">
              {block.items.map((item, li) => (
                <li key={li} className="pl-1">
                  {renderHighlighted(item, highlightQuery)}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderHighlighted(block.text, highlightQuery)}
          </p>
        );
      })}
    </div>
  );
}
