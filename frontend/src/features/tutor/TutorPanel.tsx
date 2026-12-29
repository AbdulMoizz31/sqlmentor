import { useState, type FormEvent } from 'react';
import { Button, Card, Input } from '@/components';
import { CLAUSE_TEXT } from '@/lib/sql';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import type { TutorAdvice, TutorContent } from './types';

const TABS = [
  { key: 'explain', label: 'Explain' },
  { key: 'improve', label: 'Improve' },
  { key: 'plan', label: 'Query plan' },
] as const;

export type TutorTab = (typeof TABS)[number]['key'];

interface TutorPanelProps {
  content: TutorContent | null;
  tab: TutorTab;
  onTabChange: (tab: TutorTab) => void;
  selectedStep: number | null;
  onSelectStep: (index: number | null) => void;
  /** Puts suggested SQL in the editor. It must not run it (FR-29). */
  onUseSql: (sql: string) => void;
}

export function TutorPanel({ content, tab, onTabChange, selectedStep, onSelectStep, onUseSql }: TutorPanelProps) {
  const [question, setQuestion] = useState('');
  const notConnected = useAppStore((s) => s.notConnected);

  const handleAsk = (e: FormEvent) => {
    e.preventDefault();
    notConnected('The tutor');
  };

  const advice = tab === 'explain' ? content?.explain : tab === 'improve' ? content?.improve : undefined;
  const steps = tab === 'explain' ? content?.steps : undefined;
  const plan = tab === 'plan' ? content?.plan : undefined;

  return (
    <Card>
      <div className="flex h-[49px] items-stretch border-b border-line">
        <h2 className="flex items-center pl-4 pr-1 font-semibold">Tutor</h2>
        <div className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => onTabChange(t.key)}
              className={cn(
                'border-b-[3px] px-3 pt-[3px] text-sm font-medium -outline-offset-2',
                tab === t.key ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-content'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        {steps && (
          <>
            <p>You wrote SELECT first, but it runs fifth. Pick a step to see its lines.</p>
            <ol className="mt-1.5 space-y-1.5">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    aria-pressed={selectedStep === i}
                    onClick={() => onSelectStep(selectedStep === i ? null : i)}
                    className={cn(
                      'block w-full rounded border px-3 py-[9px] text-left text-sm leading-5',
                      selectedStep === i ? 'border-clause-group bg-selected' : 'border-line hover:bg-raised'
                    )}
                  >
                    <span className="flex justify-between font-mono text-[13px]">
                      <span className={cn('font-semibold', CLAUSE_TEXT[s.clause])}>{i + 1} {s.title}</span>
                      <span className="text-muted">{s.rows}</span>
                    </span>
                    {s.text}
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}

        {plan && (
          <>
            <p>This is what SQLite chose to do, from EXPLAIN QUERY PLAN.</p>
            <ol className="mt-3.5 space-y-3.5">
              {plan.map((p) => (
                <li key={p.step} className="text-sm leading-[22px]">
                  <span className="block font-mono text-[13px] font-semibold">{p.step}</span>
                  {p.text}
                </li>
              ))}
            </ol>
          </>
        )}

        {advice && <Advice advice={advice} onUseSql={onUseSql} />}

        {!steps && !plan && !advice && (
          <p className="text-muted">{content ? 'There is nothing here for this query.' : 'Run a query and the tutor will explain it here.'}</p>
        )}
      </div>

      <form onSubmit={handleAsk} className="flex items-end gap-2 border-t border-line px-4 pb-4 pt-3">
        <Input label="Ask about this query" required placeholder={content?.askExample ?? 'What does JOIN do?'} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <Button type="submit">Ask</Button>
      </form>
    </Card>
  );
}

function Advice({ advice, onUseSql }: { advice: TutorAdvice; onUseSql: (sql: string) => void }) {
  const notConnected = useAppStore((s) => s.notConnected);
  const { action, change } = advice;

  return (
    <div className="space-y-3.5">
      <h3 className="text-lg font-semibold leading-7">{advice.title}</h3>
      {advice.before.map((p) => <p key={p}>{p}</p>)}
      {advice.code && (
        <pre className="whitespace-pre-wrap rounded bg-accent-soft px-3 py-2 font-mono text-[13px] leading-[22px]">{advice.code}</pre>
      )}
      {change && (
        <div className="overflow-hidden rounded border border-line font-mono text-[13px] leading-[34px]">
          <p className="bg-warning-soft px-3"><span className="mr-3 font-semibold text-warning">Before</span>{change.before}</p>
          <p className="bg-accent-soft px-3"><span className="mr-3 font-semibold text-accent">After</span>{change.after}</p>
        </div>
      )}
      {advice.after?.map((p) => <p key={p}>{p}</p>)}
      {action && (
        <Button
          variant={change ? 'outline' : 'primary'}
          onClick={() => (action.sql ? onUseSql(action.sql) : notConnected(action.label))}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}
