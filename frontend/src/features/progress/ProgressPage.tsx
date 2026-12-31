import { useQuery } from '@tanstack/react-query';
import { getProgress } from '@/api/challenges';
import { Card, CardTitle, ErrorMessage, LinkButton, Loading, PageHeader, ProgressBar } from '@/components';
import { percent } from '@/lib/format';
import type { Progress } from '@/types';

export function ProgressPage() {
  const progress = useQuery({ queryKey: ['progress'], queryFn: getProgress });

  return (
    <>
      <PageHeader title="Progress" />
      {progress.isPending && <Loading />}
      {progress.isError && <ErrorMessage error={progress.error} onRetry={progress.refetch} />}
      {progress.data && <Figures progress={progress.data} />}
    </>
  );
}

// "2026-12-28" is a date without a time zone, so it is shown in UTC to keep the same day.
const formatDay = (day: string) => new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function Figures({ progress }: { progress: Progress }) {
  const { correct, checked, topics, levels, weeks } = progress;
  const sum = (key: 'solved' | 'total') => levels.reduce((total, level) => total + level[key], 0);
  const mostSolved = Math.max(1, ...weeks.map((w) => w.solved));
  const weakest = topics.find((t) => t.correct < t.checked);

  const stats = [
    { value: `${sum('solved')} of ${sum('total')}`, label: 'challenges solved' },
    { value: `${percent(correct, checked)}%`, label: `of answers were right, ${correct} of ${checked}` },
    { value: weeks[weeks.length - 1]?.solved ?? 0, label: 'solved this week' },
  ];

  return (
    <>
      <Card className="grid gap-6 p-6 sm:grid-cols-3">
        {stats.map((s) => (
          <p key={s.label} className="text-muted">
            <span className="block text-4xl font-semibold leading-[44px] text-content">{s.value}</span>
            {s.label}
          </p>
        ))}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,828fr)_minmax(0,540fr)]">
        <Card className="p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Right answers by topic</CardTitle>
              <p className="text-sm text-muted">Weakest first</p>
            </div>
            {weakest && (
              <LinkButton to={`/practice?topic=${encodeURIComponent(weakest.name)}`} variant="primary">Practise {weakest.name}</LinkButton>
            )}
          </div>
          <div className="mt-4 space-y-4 lg:pr-[74px]">
            {topics.map((t) => (
              <ProgressBar key={t.name} label={t.name} value={t.correct} max={t.checked} warning={t === weakest} text={`${percent(t.correct, t.checked)}%, ${t.correct} of ${t.checked}`} />
            ))}
            {topics.length === 0 && <p className="text-muted">Check your first answer in Practice, and your topics will show here.</p>}
          </div>
        </Card>

        <Card className="p-6">
          <CardTitle>Solved by level</CardTitle>
          <div className="mt-4 space-y-4 lg:pr-[26px]">
            {levels.map((l) => (
              <ProgressBar key={l.name} label={l.name} value={l.solved} max={l.total} text={`${l.solved} of ${l.total}`} />
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <CardTitle>Challenges solved each week</CardTitle>
        <p className="text-sm text-muted">Week starting</p>
        <ol className="mt-3 flex items-end gap-3">
          {weeks.map((w) => (
            <li key={w.start} className="min-w-0 flex-1 text-center">
              <span className="block font-semibold">{w.solved}</span>
              <span aria-hidden className="mx-auto mb-1.5 mt-[5px] block w-14 max-w-full rounded-t-sm bg-accent" style={{ height: (w.solved / mostSolved) * 150 }} />
              <span className="block border-t border-control pt-1.5 text-[13px] text-muted">{formatDay(w.start)}</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
