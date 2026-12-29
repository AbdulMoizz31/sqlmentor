import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Button, Card, CardTitle, DataTable, LinkButton, PageHeader, SqlEditor } from '@/components';
import { sameSql } from '@/lib/sql';
import { challenges, noCoursesChallenge as sample } from './mockData';

type Result = 'wrong' | 'solved' | 'ran-empty' | 'ran-rows' | 'unknown';

export function ChallengePage() {
  const { id } = useParams();
  const challenge = challenges.find((c) => c.id === id);
  if (!challenge) return <Navigate to="/practice" replace />;

  return (
    <>
      <PageHeader title={challenge.title} subtitle={`${challenge.level}, ${challenge.topic}, on the campus database`}>
        <LinkButton to="/practice">All challenges</LinkButton>
      </PageHeader>
      {challenge.id === sample.id ? (
        <Workspace />
      ) : (
        <Card className="p-5 text-muted">Only “Students with no courses” has a task in the sample data so far.</Card>
      )}
    </>
  );
}

function Workspace() {
  const [sql, setSql] = useState(sample.firstTry);
  const [hintsShown, setHintsShown] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  const evaluate = (check: boolean) => {
    if (sameSql(sql, sample.solvedBy)) setResult(check ? 'solved' : 'ran-rows');
    else if (sameSql(sql, sample.firstTry)) setResult(check ? 'wrong' : 'ran-empty');
    else setResult('unknown');
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[440px_minmax(0,1fr)]">
      <Card className="p-5">
        <CardTitle>Your task</CardTitle>
        <p className="mt-[15px]">{sample.task}</p>
        <dl className="mt-[15px] font-mono text-[13px] leading-6">
          {sample.tables.map((t) => (
            <div key={t.name}>
              <dt className="font-semibold">{t.name}</dt>
              <dd className="text-muted">{t.columns}</dd>
            </div>
          ))}
        </dl>
        <CardTitle className="mt-3.5 border-t border-line pt-4">Hints</CardTitle>
        <div aria-live="polite" className="mt-2 space-y-2.5">
          {sample.hints.slice(0, hintsShown).map((h) => (
            <p key={h} className="rounded bg-warning-soft px-3 py-2.5">{h}</p>
          ))}
          {hintsShown < sample.hints.length && (
            <Button onClick={() => setHintsShown(hintsShown + 1)}>Show hint {hintsShown + 1} of {sample.hints.length}</Button>
          )}
        </div>
      </Card>

      <div className="min-w-0 space-y-4">
        <Card>
          <SqlEditor value={sql} onChange={setSql} onRun={() => evaluate(false)} />
          <div className="flex justify-end gap-2 border-t border-line px-4 py-3">
            <Button onClick={() => evaluate(false)}>Run only</Button>
            <Button variant="primary" onClick={() => evaluate(true)}>Check answer</Button>
          </div>
        </Card>
        <div aria-live="polite">{result && <ResultCard result={result} />}</div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: Result }) {
  if (result === 'solved' || result === 'ran-rows') {
    return (
      <Card>
        <div className="flex items-center justify-between gap-4 px-5 py-5">
          <div>
            <CardTitle className={result === 'solved' ? 'text-accent' : ''}>{result === 'solved' ? 'Solved: all 2 rows match' : '2 rows'}</CardTitle>
            {result === 'solved' && <p className="mt-[3px]">LEFT JOIN kept every student. Those without an enrollment got NULL, and WHERE picked them out.</p>}
          </div>
          {result === 'solved' && <LinkButton to="/progress" variant="primary">See progress</LinkButton>}
        </div>
        <DataTable caption="Your rows" code columns={[{ label: 'name' }]} rows={sample.rows} />
      </Card>
    );
  }

  if (result === 'wrong') {
    return (
      <Card className="space-y-3 p-5">
        <CardTitle className="text-danger">Not yet: 0 rows, expected 2</CardTitle>
        <p>Your query ran without errors, but it returned nothing. The columns are right.</p>
        <p>Look at line 3 and think about which students survive it.</p>
      </Card>
    );
  }

  return (
    <Card className="space-y-3 p-5">
      <CardTitle>{result === 'ran-empty' ? '0 rows' : 'Not connected yet'}</CardTitle>
      <p>
        {result === 'ran-empty'
          ? 'Your query ran without errors, but it returned nothing.'
          : 'This mock-up only knows the sample answers. Try changing JOIN to LEFT JOIN.'}
      </p>
    </Card>
  );
}
