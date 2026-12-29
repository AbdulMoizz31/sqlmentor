import { Link } from 'react-router-dom';
import { Badge, Card, CardTitle, DataTable, LinkButton, PageHeader, TextLink } from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { recentQueries } from './mockData';

export function HomePage() {
  const { user, databases } = useAppStore();
  const mine = databases.filter((db) => db.isMine);

  return (
    <>
      <PageHeader title={`Hello, ${user?.name.split(' ')[0] ?? ''}`}>
        <LinkButton to="/playground?query=new" variant="primary">New query</LinkButton>
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <Card className="h-full p-6">
          <p className="text-sm text-muted">Your next challenge, intermediate</p>
          <h2 className="mt-3 text-[22px] font-semibold leading-[30px]">Students with no courses</h2>
          <p className="mt-3 max-w-[570px]">
            List every student who has not enrolled in anything. You will need a join that keeps unmatched rows.
          </p>
          <LinkButton to="/practice/students-with-no-courses" variant="primary" className="mt-3">Continue challenge</LinkButton>
        </Card>

        <Card className="h-full p-6">
          <p className="text-sm text-muted">Topic to work on</p>
          <h2 className="mt-3 text-[22px] font-semibold leading-[30px]">Subqueries</h2>
          <p className="mt-3">2 of your last 7 answers were right.</p>
          <LinkButton to="/practice?topic=Subqueries" className="mt-3">Practise subqueries</LinkButton>
        </Card>

        <Card>
          <div className="flex h-[54px] items-center justify-between px-4">
            <CardTitle>Recent queries</CardTitle>
            <TextLink to="/queries">See all</TextLink>
          </div>
          <DataTable
            caption="Recent queries"
            compact
            minWidth={640}
            columns={[{ label: 'Query' }, { label: 'Database', width: 150 }, { label: 'Result', width: 180 }, { label: 'Run', width: 160 }]}
            rows={recentQueries.map((q) => [
              <TextLink to={`/playground?query=${q.example}`}>{q.name}</TextLink>,
              <span className="font-mono text-[13px]">campus</span>,
              <Badge variant={q.variant}>{q.result}</Badge>,
              q.run,
            ])}
          />
        </Card>

        <Card className="px-4 pb-1">
          <div className="flex h-[50px] items-end justify-between pb-1.5">
            <CardTitle>Your databases</CardTitle>
            <TextLink to="/databases">Add</TextLink>
          </div>
          <ul>
            {mine.map((db) => (
              <li key={db.name} className="flex h-16 items-start justify-between border-t border-line pt-[17px]">
                <Link to={`/databases/${db.name}`} className="font-semibold hover:underline">{db.name}</Link>
                <span className="text-sm text-muted">{db.tables.length} tables, {db.isSample ? 'sample' : 'made by you'}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
