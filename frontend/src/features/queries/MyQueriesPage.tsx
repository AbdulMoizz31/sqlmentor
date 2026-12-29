import { useState } from 'react';
import { Badge, Card, CardTitle, DataTable, LinkButton, PageHeader, Select, TextLink } from '@/components';
import { history, savedQueries } from './mockData';

export function MyQueriesPage() {
  const [show, setShow] = useState<'all' | 'ok' | 'failed'>('all');
  const runs = history.filter((h) => show === 'all' || h.ok === (show === 'ok'));

  return (
    <>
      <PageHeader title="My queries">
        <LinkButton to="/playground?query=new" variant="primary">New query</LinkButton>
      </PageHeader>

      <Card>
        <CardTitle className="px-4 py-[13px]">Saved</CardTitle>
        <DataTable
          caption="Saved queries"
          minWidth={720}
          columns={[{ label: 'Name' }, { label: 'Database', width: 220 }, { label: 'Saved', width: 260 }, { label: 'Action', width: 151 }]}
          rows={savedQueries.map((q) => [
            q.name,
            <span className="font-mono text-[13px]">campus</span>,
            q.saved,
            <TextLink to={`/playground?query=${q.example}`} aria-label={`Open ${q.name}`}>Open</TextLink>,
          ])}
        />
      </Card>

      <Card>
        <div className="flex h-16 items-center justify-between px-4">
          <CardTitle>History</CardTitle>
          <Select label="Show" inline className="w-[140px]" value={show} onChange={(e) => setShow(e.target.value as typeof show)}>
            <option value="all">All runs</option>
            <option value="ok">Worked</option>
            <option value="failed">Failed</option>
          </Select>
        </div>
        <DataTable
          caption="History"
          minWidth={960}
          columns={[{ label: 'Run', width: 220 }, { label: 'Query' }, { label: 'Result', width: 200 }, { label: 'Time', width: 130, align: 'right' }, { label: 'Action', width: 151 }]}
          rows={runs.map((h) => [
            h.run,
            <span className="font-mono text-[13px]">{h.sql}</span>,
            <Badge variant={h.ok ? 'success' : 'danger'}>{h.result}</Badge>,
            h.time,
            <TextLink to={`/playground?query=${h.example}`} aria-label={`Open the run from ${h.run}`}>Open</TextLink>,
          ])}
        />
      </Card>
    </>
  );
}
