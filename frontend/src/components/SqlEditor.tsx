// A small highlighted editor. A later sprint replaces the inside of this component with Monaco (SRS 2.3);
// keep the props the same so the pages do not change.
import { useId, type KeyboardEvent } from 'react';
import { CLAUSE_TEXT, highlightSql, type Clause } from '@/lib/sql';
import { cn } from '@/lib/utils';

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  /** Clause order numbers for the margin, keyed by line number. */
  order?: Record<number, { step: number; clause: Clause }>;
  selectedLines?: number[];
  errorLine?: number;
}

export function SqlEditor({ value, onChange, onRun, order, selectedLines = [], errorLine }: SqlEditorProps) {
  const id = useId();
  const lines = value.split('\n');
  const codeStart = order ? 96 : 60;

  const handleKeyDown = (e: KeyboardEvent) => {
    if (onRun && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onRun();
    }
  };

  return (
    <div className="overflow-x-auto py-3 font-mono text-[15px] leading-7 focus-within:ring-2 focus-within:ring-inset focus-within:ring-accent">
      <div className="relative w-max min-w-full" style={{ minHeight: 84 }}>
        <div aria-hidden>
          {lines.map((line, i) => {
            const n = i + 1;
            const mark = order?.[n];
            return (
              <div
                key={n}
                className={cn('relative h-7 whitespace-pre pr-4', selectedLines.includes(n) && 'bg-selected', errorLine === n && 'bg-danger-soft')}
                style={{ paddingLeft: codeStart }}
              >
                <span className="absolute left-0 w-11 text-right text-muted">{n}</span>
                {mark && <span className={cn('absolute left-[66px]', CLAUSE_TEXT[mark.clause])}>{mark.step}</span>}
                {highlightSql(line).map((t, j) => (
                  <span key={j} className={t.clause && cn('font-semibold', CLAUSE_TEXT[t.clause])}>{t.text}</span>
                ))}
              </div>
            );
          })}
        </div>
        <label htmlFor={id} className="sr-only">SQL query</label>
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          className="absolute inset-0 h-full w-full resize-none overflow-hidden whitespace-pre border-0 bg-transparent p-0 text-transparent caret-content outline-none focus-visible:outline-none"
          style={{ paddingLeft: codeStart }}
        />
      </div>
    </div>
  );
}
