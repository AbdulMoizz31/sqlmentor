import { Card, CardTitle, LinkButton, PageHeader, ProgressBar } from '@/components';
import { levels, summary, topics, weeks } from './mockData';

const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

const stats = [
  { value: `${summary.solved} of ${summary.challenges}`, label: 'challenges solved' },
  { value: `${percent(summary.correct, summary.checked)}%`, label: `of answers were right, ${summary.correct} of ${summary.checked}` },
  { value: summary.thisWeek, label: 'solved this week' },
];

export function ProgressPage() {
  const mostSolved = Math.max(...weeks.map((w) => w.solved));

  return (
    <>
      <PageHeader title="Progress" />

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
            <LinkButton to="/practice?topic=Subqueries" variant="primary">Practise subqueries</LinkButton>
          </div>
          <div className="mt-4 space-y-4 lg:pr-[74px]">
            {topics.map((t, i) => (
              <ProgressBar key={t.name} label={t.name} value={t.correct} max={t.checked} warning={i === 0} text={`${percent(t.correct, t.checked)}%, ${t.correct} of ${t.checked}`} />
            ))}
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
              <span className="block border-t border-control pt-1.5 text-[13px] text-muted">{w.start}</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
