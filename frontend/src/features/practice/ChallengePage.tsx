import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { checkAnswer, getChallenge, tryAnswer } from '@/api/challenges';
import {
  Button,
  Card,
  CardTitle,
  ErrorMessage,
  LinkButton,
  Loading,
  PageHeader,
  QueryOutcome,
  ResultTable,
  SqlEditor,
} from '@/components';
import type { ChallengeDetail, CheckResult } from '@/types';

export function ChallengePage() {
  const { id = '' } = useParams();
  const challenge = useQuery({ queryKey: ['challenge', id], queryFn: () => getChallenge(id) });

  return (
    <>
      <PageHeader
        title={challenge.data?.title ?? 'Challenge'}
        subtitle={challenge.data && `${challenge.data.level}, ${challenge.data.topic}, on the ${challenge.data.sample_name} database`}
      >
        <LinkButton to="/practice">All challenges</LinkButton>
      </PageHeader>
      {challenge.isPending && <Loading />}
      {challenge.isError && <ErrorMessage error={challenge.error} onRetry={challenge.refetch} />}
      {challenge.data && <Workspace key={id} challenge={challenge.data} />}
    </>
  );
}

function Workspace({ challenge }: { challenge: ChallengeDetail }) {
  const [sql, setSql] = useState('');
  const [hintsShown, setHintsShown] = useState(0);
  const queryClient = useQueryClient();

  const attempt = useMutation({
    mutationFn: ({ check }: { check: boolean }): Promise<Answer> =>
      check
        ? checkAnswer(challenge.id, sql, hintsShown).then((checked) => ({ checked, result: checked.result }))
        : tryAnswer(challenge.id, sql).then((result) => ({ checked: null, result })),
    onSuccess: ({ checked }) => {
      if (!checked) return;
      void queryClient.invalidateQueries({ queryKey: ['challenges'] });
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
    },
  });

  const disabled = attempt.isPending || !sql.trim();
  const submit = (check: boolean) => {
    if (!disabled) attempt.mutate({ check });
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[440px_minmax(0,1fr)]">
      <Card className="p-5">
        <CardTitle>Your task</CardTitle>
        <p className="mt-[15px]">{challenge.task}</p>
        <dl className="mt-[15px] font-mono text-[13px] leading-6">
          {challenge.tables.map((t) => (
            <div key={t.name}>
              <dt className="font-semibold">{t.name}</dt>
              <dd className="text-muted">{t.columns.map((c) => c.name).join(', ')}</dd>
            </div>
          ))}
        </dl>
        {challenge.hints.length > 0 && (
          <>
            <CardTitle className="mt-3.5 border-t border-line pt-4">Hints</CardTitle>
            <div aria-live="polite" className="mt-2 space-y-2.5">
              {challenge.hints.slice(0, hintsShown).map((h) => (
                <p key={h} className="rounded bg-warning-soft px-3 py-2.5">{h}</p>
              ))}
              {hintsShown < challenge.hints.length && (
                <Button onClick={() => setHintsShown(hintsShown + 1)}>Show hint {hintsShown + 1} of {challenge.hints.length}</Button>
              )}
            </div>
          </>
        )}
      </Card>

      <div className="min-w-0 space-y-4">
        <Card>
          <SqlEditor value={sql} onChange={setSql} onRun={() => submit(false)} />
          <div className="flex justify-end gap-2 border-t border-line px-4 py-3">
            <Button disabled={disabled} onClick={() => submit(false)}>Run only</Button>
            <Button variant="primary" disabled={disabled} onClick={() => submit(true)}>Check answer</Button>
          </div>
        </Card>
        <div aria-live="polite">
          {attempt.isPending && <Card className="p-5 text-muted">{attempt.variables.check ? 'Checking...' : 'Running...'}</Card>}
          {attempt.error && <ErrorMessage error={attempt.error} />}
          {attempt.data && <AnswerCard answer={attempt.data} />}
        </div>
      </div>
    </div>
  );
}

interface Answer {
  /** Null after "Run only". */
  checked: CheckResult | null;
  result: CheckResult['result'];
}

function AnswerCard({ answer: { checked, result } }: { answer: Answer }) {
  if (!checked || result.status !== 'ok') {
    return (
      <QueryOutcome result={result}>
        <p className="mt-[11px]">This was a fresh copy, so nothing was kept. Challenges ask for rows, so use SELECT.</p>
      </QueryOutcome>
    );
  }
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <CardTitle className={checked.correct ? 'text-accent' : 'text-danger'}>{checked.title}</CardTitle>
          <p className="mt-[3px]">{checked.detail}</p>
        </div>
        {checked.correct && <LinkButton to="/progress" variant="primary">See progress</LinkButton>}
      </div>
      {result.rows.length > 0 && (
        <div className="max-h-[600px] overflow-y-auto">
          <ResultTable caption="Your rows" columns={result.columns} rows={result.rows} />
        </div>
      )}
    </Card>
  );
}
