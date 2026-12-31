import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getProgress, listChallenges } from '@/api/challenges';
import { listDatabases } from '@/api/databases';
import { listRuns } from '@/api/queries';
import { Badge, Card, CardTitle, DataTable, ErrorMessage, LinkButton, Loading, PageHeader, TextLink } from '@/components';
import { useAuth } from '@/lib/auth';
import { describeRun, formatWhen } from '@/lib/format';
import { countOf } from '@/lib/utils';

export function HomePage() {
  const { user } = useAuth();

  return (
    <>
      <PageHeader title={`Hello, ${user?.name.split(' ')[0] ?? ''}`}>
        <LinkButton to="/playground" variant="primary">New query</LinkButton>
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <NextChallenge />
        <TopicToWorkOn />
        <RecentQueries />
        <YourDatabases />
      </div>
    </>
  );
}

const cardTitle = 'mt-3 text-[22px] font-semibold leading-[30px]';

function NextChallenge() {
  const challenges = useQuery({ queryKey: ['challenges'], queryFn: listChallenges });
  const started = challenges.data?.find((c) => c.progress === 'in_progress');
  const next = started ?? challenges.data?.find((c) => c.progress === 'not_started');

  return (
    <Card className="h-full p-6">
      <p className="text-sm text-muted">Your next challenge{next && `, ${next.level.toLowerCase()}`}</p>
      {challenges.isPending && <Loading className="mt-3" />}
      {challenges.isError && <ErrorMessage error={challenges.error} onRetry={challenges.refetch} className="mt-3" />}
      {next && (
        <>
          <h2 className={cardTitle}>{next.title}</h2>
          <p className="mt-3 max-w-[570px]">{next.task}</p>
          <LinkButton to={`/practice/${next.id}`} variant="primary" className="mt-3">{started ? 'Continue challenge' : 'Start challenge'}</LinkButton>
        </>
      )}
      {challenges.data && !next && (
        <>
          <h2 className={cardTitle}>{challenges.data.length > 0 ? 'You solved every challenge' : 'No challenges yet'}</h2>
          <LinkButton to="/practice" className="mt-3">See all challenges</LinkButton>
        </>
      )}
    </Card>
  );
}

function TopicToWorkOn() {
  const progress = useQuery({ queryKey: ['progress'], queryFn: getProgress });
  const weakest = progress.data?.topics.find((t) => t.correct < t.checked);

  return (
    <Card className="h-full p-6">
      <p className="text-sm text-muted">Topic to work on</p>
      {progress.isPending && <Loading className="mt-3" />}
      {progress.isError && <ErrorMessage error={progress.error} onRetry={progress.refetch} className="mt-3" />}
      {weakest && (
        <>
          <h2 className={cardTitle}>{weakest.name}</h2>
          <p className="mt-3">{weakest.correct} of your {countOf(weakest.checked, 'answer')} {weakest.correct === 1 ? 'was' : 'were'} right.</p>
          <LinkButton to={`/practice?topic=${encodeURIComponent(weakest.name)}`} className="mt-3">Practise {weakest.name}</LinkButton>
        </>
      )}
      {progress.data && !weakest && (
        <>
          <h2 className={cardTitle}>{progress.data.checked > 0 ? 'All right so far' : 'Nothing yet'}</h2>
          <p className="mt-3">
            {progress.data.checked > 0 ? 'Every answer you checked was right.' : 'Check an answer in Practice, and your weakest topic will show here.'}
          </p>
        </>
      )}
    </Card>
  );
}

function RecentQueries() {
  const request = { search: '', database: '', days: '', status: '', page: 0 };
  const recent = useQuery({ queryKey: ['runs', 'recent'], queryFn: () => listRuns(request, 4) });

  return (
    <Card>
      <div className="flex h-[54px] items-center justify-between px-4">
        <CardTitle>Recent queries</CardTitle>
        <TextLink to="/queries">See all</TextLink>
      </div>
      {recent.isPending && <Loading className="border-t border-line p-4" />}
      {recent.isError && <ErrorMessage error={recent.error} onRetry={recent.refetch} className="m-4 mt-0" />}
      {recent.data && recent.data.runs.length > 0 && (
        <DataTable
          caption="Recent queries"
          compact
          minWidth={640}
          columns={[{ label: 'Query' }, { label: 'Database', width: 150 }, { label: 'Result', width: 180 }, { label: 'Run', width: 160 }]}
          rows={recent.data.runs.map((r) => {
            const result = describeRun(r);
            return [
              <TextLink to={`/playground?run=${r.id}`} className={r.name ? undefined : 'font-mono text-[13px]'}>{r.name ?? r.sql.replace(/\s+/g, ' ')}</TextLink>,
              <span className="font-mono text-[13px]">{r.database_name ?? 'Deleted'}</span>,
              <Badge variant={result.variant}>{result.text}</Badge>,
              formatWhen(r.created_at),
            ];
          })}
        />
      )}
      {recent.data?.runs.length === 0 && <p className="border-t border-line p-4 text-muted">You have not run a query yet.</p>}
    </Card>
  );
}

function YourDatabases() {
  const databases = useQuery({ queryKey: ['databases'], queryFn: listDatabases });

  return (
    <Card className="px-4 pb-1">
      <div className="flex h-[50px] items-end justify-between pb-1.5">
        <CardTitle>Your databases</CardTitle>
        <TextLink to="/databases">Add</TextLink>
      </div>
      {databases.isPending && <Loading className="border-t border-line py-4" />}
      {databases.isError && <ErrorMessage error={databases.error} onRetry={databases.refetch} className="mb-3" />}
      {databases.data?.length === 0 && (
        <p className="border-t border-line py-4 text-muted">You have no databases yet. Add a sample to start.</p>
      )}
      <ul>
        {databases.data?.map((db) => (
          <li key={db.id} className="flex h-16 items-start justify-between border-t border-line pt-[17px]">
            <Link to={`/databases/${db.id}`} className="min-w-0 truncate font-semibold hover:underline">{db.name}</Link>
            <span className="ml-3 shrink-0 text-sm text-muted">{countOf(db.tables.length, 'table')}, {db.sample_name ? 'sample' : 'made by you'}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
