import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { listDatabases } from '@/api/databases';
import { deleteQuery, listQueries, listRuns, RUNS_PER_PAGE, updateQuery } from '@/api/queries';
import {
  Badge,
  Button,
  Card,
  CardTitle,
  ConfirmDialog,
  DataTable,
  ErrorMessage,
  Input,
  LinkButton,
  Loading,
  NameDialog,
  PageHeader,
  Select,
  TextButton,
  TextLink,
} from '@/components';
import { describeRun, formatMs, formatWhen } from '@/lib/format';
import { useDebounced } from '@/lib/useDebounced';
import { useAppStore } from '@/store/useAppStore';
import type { SavedQuery } from '@/types';
import { queryNameError } from './validate';

const DAY_MS = 24 * 60 * 60 * 1000;

export function MyQueriesPage() {
  const [search, setSearch] = useState('');
  const [database, setDatabase] = useState('');
  const [days, setDays] = useState('');
  const databases = useQuery({ queryKey: ['databases'], queryFn: listDatabases });
  const filters = { search: useDebounced(search.trim()), database, days };

  return (
    <>
      <PageHeader title="My queries">
        <LinkButton to="/playground" variant="primary">New query</LinkButton>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
        <Input label="Search" type="search" maxLength={100} placeholder="Name or SQL" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select label="Database" value={database} onChange={(e) => setDatabase(e.target.value)}>
          <option value="">All databases</option>
          {databases.data?.map((db) => <option key={db.id} value={db.id}>{db.name}</option>)}
        </Select>
        <Select label="Date" value={days} onChange={(e) => setDays(e.target.value)}>
          <option value="">Any time</option>
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </Select>
      </div>

      <Saved {...filters} />
      {/* A new key goes back to the first page. */}
      <History key={JSON.stringify(filters)} {...filters} />
    </>
  );
}

interface Filters {
  search: string;
  database: string;
  days: string;
}

function Saved({ search, database, days }: Filters) {
  const [renaming, setRenaming] = useState<SavedQuery | null>(null);
  const [deleting, setDeleting] = useState<SavedQuery | null>(null);
  const queries = useQuery({ queryKey: ['queries'], queryFn: listQueries });
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);

  const word = search.toLowerCase();
  const shown = queries.data?.filter(
    (q) =>
      (q.name.toLowerCase().includes(word) || q.sql.toLowerCase().includes(word)) &&
      (!database || q.database_id === Number(database)) &&
      (!days || Date.now() - new Date(q.updated_at).getTime() < Number(days) * DAY_MS)
  );

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['queries'] });
    // History shows the names of saved queries.
    void queryClient.invalidateQueries({ queryKey: ['runs'] });
  };

  const handleRename = async (name: string) => {
    if (!renaming) return;
    await updateQuery(renaming.id, { name });
    refresh();
    notify(`The query is now called ${name}.`);
    setRenaming(null);
  };

  const remove = useMutation({
    mutationFn: (query: SavedQuery) => deleteQuery(query.id),
    onSuccess: (_, query) => {
      refresh();
      notify(`${query.name} was deleted.`);
      setDeleting(null);
    },
  });

  return (
    <Card>
      <CardTitle className="px-4 py-[13px]">Saved</CardTitle>
      {queries.isPending && <Loading className="border-t border-line p-4" />}
      {queries.isError && <ErrorMessage error={queries.error} onRetry={queries.refetch} className="m-4 mt-0" />}
      {shown && (
        <DataTable
          caption="Saved queries"
          minWidth={860}
          columns={[{ label: 'Name' }, { label: 'Database', width: 200 }, { label: 'Saved', width: 200 }, { label: 'Action', width: 220 }]}
          rows={shown.map((q) => [
            <span title={q.name}>{q.name}</span>,
            <span className="font-mono text-[13px]">{q.database_name ?? 'Deleted'}</span>,
            formatWhen(q.updated_at),
            <span className="flex gap-4">
              <TextLink to={`/playground?query=${q.id}`} aria-label={`Open ${q.name}`}>Open</TextLink>
              <TextButton aria-label={`Rename ${q.name}`} onClick={() => setRenaming(q)}>Rename</TextButton>
              <TextButton aria-label={`Delete ${q.name}`} onClick={() => setDeleting(q)}>Delete</TextButton>
            </span>,
          ])}
        />
      )}
      {shown?.length === 0 && (
        <p className="border-t border-line p-4 text-muted">
          {queries.data?.length === 0 ? 'You have not saved a query yet.' : 'No saved queries match these filters.'}
        </p>
      )}

      {renaming && (
        <NameDialog title="Rename query" label="New name" initial={renaming.name} validate={queryNameError} onSave={handleRename} onClose={() => setRenaming(null)} />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          action="Delete query"
          pending={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate(deleting)}
          onClose={() => {
            remove.reset();
            setDeleting(null);
          }}
        >
          <p>You cannot undo this. Your history is kept.</p>
        </ConfirmDialog>
      )}
    </Card>
  );
}

function History(filters: Filters) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const request = { ...filters, status, page };
  const history = useQuery({ queryKey: ['runs', request], queryFn: () => listRuns(request), placeholderData: keepPreviousData });

  const runs = history.data?.runs ?? [];
  const total = history.data?.total ?? 0;
  const first = page * RUNS_PER_PAGE;

  return (
    <Card aria-busy={history.isPlaceholderData}>
      <div className="flex h-16 items-center justify-between px-4">
        <CardTitle>History</CardTitle>
        <Select
          label="Show"
          inline
          className="w-[140px]"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All runs</option>
          <option value="ok">Worked</option>
          <option value="failed">Failed</option>
        </Select>
      </div>
      {history.isPending && <Loading className="border-t border-line p-4" />}
      {history.isError && <ErrorMessage error={history.error} onRetry={history.refetch} className="m-4 mt-0" />}
      {history.data && (
        <DataTable
          caption="History"
          minWidth={1060}
          columns={[
            { label: 'Run', width: 200 },
            { label: 'Query' },
            { label: 'Database', width: 160 },
            { label: 'Result', width: 180 },
            { label: 'Time', width: 130, align: 'right' },
            { label: 'Action', width: 110 },
          ]}
          rows={runs.map((r) => {
            const result = describeRun(r);
            return [
              formatWhen(r.created_at),
              <span className="font-mono text-[13px]" title={r.sql}>{r.sql.replace(/\s+/g, ' ')}</span>,
              <span className="font-mono text-[13px]">{r.database_name ?? 'Deleted'}</span>,
              <span title={r.error ?? undefined}><Badge variant={result.variant}>{result.text}</Badge></span>,
              formatMs(r.run_ms),
              <TextLink to={`/playground?run=${r.id}`} aria-label={`Open the run from ${formatWhen(r.created_at)}`}>Open</TextLink>,
            ];
          })}
        />
      )}
      {history.data && total === 0 && <p className="border-t border-line p-4 text-muted">No runs to show here.</p>}
      {total > RUNS_PER_PAGE && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <p className="text-sm text-muted">{first + 1} to {first + runs.length} of {total}</p>
          <div className="flex gap-3">
            <Button disabled={page === 0 || history.isPlaceholderData} onClick={() => setPage(page - 1)}>Newer</Button>
            <Button disabled={first + runs.length >= total || history.isPlaceholderData} onClick={() => setPage(page + 1)}>Older</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
