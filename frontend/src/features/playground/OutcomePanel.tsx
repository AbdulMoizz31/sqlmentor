import { Button, Card, DataTable } from '@/components';
import { useAppStore } from '@/store/useAppStore';
import type { Outcome } from './mockData';

export function OutcomePanel({ outcome, onCancel }: { outcome: Outcome; onCancel: () => void }) {
  const notConnected = useAppStore((s) => s.notConnected);

  switch (outcome.kind) {
    case 'rows':
      return (
        <Card>
          <div className="flex h-[47px] items-center justify-between border-b border-line px-4">
            <h2 className="font-semibold">Results</h2>
            <span className="text-sm text-muted">{outcome.summary}</span>
          </div>
          <DataTable
            caption="Results"
            code
            compact
            columns={outcome.columns.map((c) => ({ label: c.name, width: c.numeric ? 140 : undefined, align: c.numeric ? 'right' : undefined }))}
            rows={outcome.rows}
          />
        </Card>
      );
    case 'failed':
      return (
        <Card className="p-4">
          <h2 className="font-semibold leading-6 text-danger">{outcome.title}</h2>
          <p className="mt-[3px] font-mono text-[13px]">{outcome.message}</p>
        </Card>
      );
    case 'changed':
      return (
        <Card className="p-4">
          <h2 className="font-semibold leading-6">{outcome.title}</h2>
          <p className="mb-[11px] mt-[11px]">{outcome.text}</p>
          <Button onClick={() => notConnected('Undo')}>Undo this change</Button>
        </Card>
      );
    case 'waiting':
      return (
        <Card className="p-4">
          <h2 className="font-semibold leading-6">Waiting to run, {outcome.ahead} ahead of you</h2>
          <p className="mb-[11px] mt-[11px]">Your query starts as soon as another one finishes.</p>
          <Button onClick={onCancel}>Cancel</Button>
        </Card>
      );
    case 'plans':
      return (
        <Card className="p-4">
          <h2 className="font-semibold leading-6">{outcome.title}</h2>
          <h3 className="mb-[9px] mt-1.5 text-sm leading-5 text-muted">Plan now</h3>
          <pre className="overflow-x-auto font-mono text-[13px] leading-[22px]">{outcome.now}</pre>
          <h3 className="mb-[9px] mt-[7px] text-sm leading-5 text-muted">Plan with the index</h3>
          <pre className="overflow-x-auto font-mono text-[13px] leading-[22px]">{outcome.indexed}</pre>
        </Card>
      );
  }
}
