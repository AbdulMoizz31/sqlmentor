import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, SqlEditor, TextLink } from '@/components';
import { TutorPanel, type TutorTab } from '@/features/tutor';
import { sameSql } from '@/lib/sql';
import { useAppStore } from '@/store/useAppStore';
import { campusTables, examples, type Example } from './mockData';
import { OutcomePanel } from './OutcomePanel';

export function PlaygroundPage() {
  const [params] = useSearchParams();
  const id = params.get('query') ?? examples[0].id;
  // A new key resets the editor when another query is opened.
  return <Playground key={id} opened={examples.find((e) => e.id === id)} />;
}

function Playground({ opened }: { opened?: Example }) {
  const [sql, setSql] = useState(opened?.sql ?? '');
  const [ran, setRan] = useState<Example | null>(opened ?? null);
  const [unknownQuery, setUnknownQuery] = useState(false);
  const [tab, setTab] = useState<TutorTab>('explain');
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const notConnected = useAppStore((s) => s.notConnected);

  const waiting = ran?.outcome.kind === 'waiting';
  const unchanged = ran !== null && sameSql(ran.sql, sql);
  const steps = unchanged ? ran.tutor.steps : undefined;
  const order = steps && Object.fromEntries(steps.map((s, i) => [s.lines[0], { step: i + 1, clause: s.clause }]));

  const handleRun = () => {
    if (waiting || !sql.trim()) return;
    const match = examples.find((e) => sameSql(e.sql, sql)) ?? null;
    setRan(match);
    setUnknownQuery(!match);
    setSelectedStep(null);
    setTab('explain');
  };

  const handleCancel = () => setRan(null);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-[22px] font-semibold leading-[30px]">{opened?.name ?? 'Untitled query'}</h1>
          <p className="text-sm text-muted">on the campus database</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => notConnected('Saving')}>Save query</Button>
          <Button variant="primary" aria-disabled={waiting} onClick={handleRun}>{waiting ? 'Waiting' : 'Run query'}</Button>
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_390px]">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Tables</h2>
            <TextLink to="/databases/campus" className="text-sm">View data</TextLink>
          </div>
          <div className="mt-4 space-y-4 font-mono text-[13px] leading-[22px]">
            {campusTables.map((t) => (
              <div key={t.name}>
                <h3 className="font-semibold">{t.name}</h3>
                <ul className="text-muted">{t.columns.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
            ))}
          </div>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <div className="flex h-[39px] items-center justify-between border-b border-line px-4 text-[13px] text-muted">
              <span>{order ? 'Numbers in the margin show the order SQLite works in' : 'SQL editor'}</span>
              <span>Ctrl + Enter to run</span>
            </div>
            <SqlEditor
              value={sql}
              onChange={setSql}
              onRun={handleRun}
              order={order}
              selectedLines={steps && selectedStep !== null ? steps[selectedStep].lines : undefined}
              errorLine={unchanged ? ran.errorLine : undefined}
            />
          </Card>
          <div aria-live="polite">
            {ran && <OutcomePanel outcome={ran.outcome} onCancel={handleCancel} />}
            {unknownQuery && (
              <Card className="p-4">
                <h2 className="font-semibold leading-6">Not connected yet</h2>
                <p className="mt-[11px]">This mock-up can only run its example queries. Your own SQL will run once the backend is connected.</p>
              </Card>
            )}
          </div>
        </div>

        <TutorPanel
          content={ran?.tutor ?? null}
          tab={tab}
          onTabChange={setTab}
          selectedStep={selectedStep}
          onSelectStep={setSelectedStep}
          onUseSql={setSql}
        />
      </div>
    </>
  );
}
