import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getContents, listDatabases, undoChange } from '@/api/databases';
import { cancelJob, getJob, getQuery, getRun, runQuery, saveQuery, updateQuery } from '@/api/queries';
import {
  Button,
  Card,
  ErrorMessage,
  LinkButton,
  Loading,
  NameDialog,
  PageHeader,
  QueryOutcome,
  Select,
  SqlEditor,
  TextLink,
} from '@/components';
import { queryNameError } from '@/features/queries/validate';
import { TutorPanel } from '@/features/tutor';
import { useAppStore } from '@/store/useAppStore';
import type { Database, Run, SavedQuery } from '@/types';

/** Opens a saved query (?query=), an old run (?run=) or an empty editor (?database=). */
export function PlaygroundPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const queryId = params.get('query') ?? '';
  const runId = params.get('run') ?? '';

  const databases = useQuery({ queryKey: ['databases'], queryFn: listDatabases });
  const saved = useQuery({ queryKey: ['queries', queryId], queryFn: () => getQuery(queryId), enabled: queryId !== '' });
  const run = useQuery({ queryKey: ['runs', 'one', runId], queryFn: () => getRun(runId), enabled: runId !== '' });

  const failed = [databases, saved, run].find((q) => q.isError);
  if (failed?.error) {
    return (
      <>
        <PageHeader title="Playground" />
        <ErrorMessage error={failed.error} onRetry={failed.refetch} />
      </>
    );
  }
  if (!databases.data || (queryId && !saved.data) || (runId && !run.data)) return <Loading />;
  if (databases.data.length === 0) {
    return (
      <>
        <PageHeader title="Playground" />
        <Card className="p-6">
          <p>You need a database to write queries for. Add a sample or create your own.</p>
          <LinkButton to="/databases" variant="primary" className="mt-4">Add a database</LinkButton>
        </Card>
      </>
    );
  }

  // Another link starts a fresh editor. Saving a new query changes the link but keeps the editor.
  const editor = (location.state as { editor?: string } | null)?.editor ?? location.key;
  return (
    <Playground
      key={editor}
      editor={editor}
      databases={databases.data}
      saved={saved.data}
      run={run.data}
      databaseId={Number(params.get('database'))}
    />
  );
}

interface PlaygroundProps {
  editor: string;
  databases: Database[];
  saved?: SavedQuery;
  run?: Run;
  databaseId: number;
}

function Playground({ editor, databases, saved, run: oldRun, databaseId }: PlaygroundProps) {
  const [sql, setSql] = useState(saved?.sql ?? oldRun?.sql ?? '');
  const [chosenId, setChosenId] = useState(saved?.database_id ?? oldRun?.database_id ?? databaseId);
  const [naming, setNaming] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useAppStore((s) => s.notify);

  // The query's own database may have been deleted.
  const database = databases.find((db) => db.id === chosenId) ?? databases[0];

  const refreshRows = (id: number) => {
    void queryClient.invalidateQueries({ queryKey: ['contents', String(id)] });
    void queryClient.invalidateQueries({ queryKey: ['database', String(id)] });
    void queryClient.invalidateQueries({ queryKey: ['databases'] });
  };

  const run = useMutation({
    mutationFn: runQuery,
    onSuccess: (result, sent) => {
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      if (result.rows_changed) refreshRows(sent.database_id);
    },
  });
  const ranOn = databases.find((db) => db.id === run.variables?.database_id);

  const undo = useMutation({
    mutationFn: undoChange,
    onSuccess: (db) => {
      refreshRows(db.id);
      run.reset();
      notify(`The last change to ${db.name} was undone.`);
    },
  });

  const update = useMutation({
    mutationFn: (query: SavedQuery) => updateQuery(query.id, { sql, database_id: database.id }),
    onSuccess: (query) => {
      queryClient.setQueryData(['queries', String(query.id)], query);
      void queryClient.invalidateQueries({ queryKey: ['queries'], exact: true });
      notify(`${query.name} was saved.`);
    },
  });

  const empty = !sql.trim();
  const changed = saved !== undefined && (saved.sql !== sql || saved.database_id !== database.id);

  const handleRun = () => {
    if (run.isPending || empty) return;
    undo.reset();
    run.mutate({ job_id: crypto.randomUUID(), database_id: database.id, sql });
  };

  const handleSaveNew = async (name: string) => {
    const query = await saveQuery({ name, database_id: database.id, sql });
    queryClient.setQueryData(['queries', String(query.id)], query);
    void queryClient.invalidateQueries({ queryKey: ['queries'], exact: true });
    notify(`${query.name} was saved.`);
    setNaming(false);
    navigate(`/playground?query=${query.id}`, { replace: true, state: { editor } });
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
          <h1 className="min-w-0 break-words text-[22px] font-semibold leading-[30px]">{saved?.name ?? oldRun?.name ?? 'Untitled query'}</h1>
          <Select label="Database" inline className="w-[180px]" value={database.id} onChange={(e) => setChosenId(Number(e.target.value))}>
            {databases.map((db) => <option key={db.id} value={db.id}>{db.name}</option>)}
          </Select>
        </div>
        <div className="flex flex-wrap gap-3">
          {saved && (
            <Button disabled={!changed || empty || update.isPending} onClick={() => update.mutate(saved)}>
              {update.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          )}
          <Button disabled={empty} onClick={() => setNaming(true)}>{saved ? 'Save as new' : 'Save query'}</Button>
          <Button variant="primary" disabled={empty || run.isPending} onClick={handleRun}>{run.isPending ? 'Running...' : 'Run query'}</Button>
        </div>
      </header>

      {update.error && <ErrorMessage error={update.error} />}

      <div className="grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)_390px]">
        <TableList databaseId={database.id} />

        <div className="min-w-0 space-y-4">
          <Card>
            <div className="flex h-[39px] items-center justify-between border-b border-line px-4 text-[13px] text-muted">
              <span>SQL editor</span>
              <span>Ctrl + Enter to run</span>
            </div>
            <SqlEditor value={sql} onChange={setSql} onRun={handleRun} />
          </Card>
          <div aria-live="polite">
            {run.isPending && <Progress key={run.variables.job_id} jobId={run.variables.job_id} />}
            {run.error && <ErrorMessage error={run.error} />}
            {run.data && (
              <QueryOutcome result={run.data}>
                <p className="mt-[11px]">Only your copy of {ranOn?.name} was changed.</p>
                {undo.error && <ErrorMessage error={undo.error} className="mt-[11px]" />}
                {ranOn && run.data.rows_changed !== 0 && (
                  <Button className="mt-[11px]" disabled={undo.isPending} onClick={() => undo.mutate(ranOn.id)}>
                    {undo.isPending ? 'Undoing...' : 'Undo this change'}
                  </Button>
                )}
              </QueryOutcome>
            )}
            {run.isIdle && <Card className="p-4 text-muted">Write a query and run it. The results will show here.</Card>}
          </div>
        </div>

        <TutorPanel />
      </div>

      {naming && (
        <NameDialog title="Save query" label="Query name" initial={saved?.name ?? oldRun?.name ?? ''} validate={queryNameError} onSave={handleSaveNew} onClose={() => setNaming(false)} />
      )}
    </>
  );
}

/** Shows a running job, or how many are ahead while it waits for a slot (OS-6). */
function Progress({ jobId }: { jobId: string }) {
  const job = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => getJob(jobId),
    // Most queries finish before the first check, so they never need one.
    initialData: { state: 'running', ahead: 0 },
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchInterval: 1000,
  });
  const cancel = useMutation({ mutationFn: () => cancelJob(jobId) });
  const { state, ahead } = job.data;

  return (
    <Card className="p-4">
      <h2 className="font-semibold leading-6">
        {state === 'waiting' ? `Waiting to run, ${ahead === 0 ? 'you are next' : `${ahead} ahead of you`}` : 'Running...'}
      </h2>
      {state === 'waiting' && <p className="mt-[11px]">Your query starts as soon as another one finishes.</p>}
      {cancel.error && <ErrorMessage error={cancel.error} className="mt-[11px]" />}
      <Button className="mt-[11px]" disabled={cancel.isPending || cancel.isSuccess} onClick={() => cancel.mutate()}>Cancel</Button>
    </Card>
  );
}

function TableList({ databaseId }: { databaseId: number }) {
  const id = String(databaseId);
  const contents = useQuery({ queryKey: ['contents', id, ''], queryFn: () => getContents(id, '') });

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Tables</h2>
        <TextLink to={`/databases/${databaseId}`} className="text-sm">View data</TextLink>
      </div>
      {contents.isPending && <Loading className="mt-4" />}
      {contents.isError && <ErrorMessage error={contents.error} onRetry={contents.refetch} className="mt-4" />}
      <div className="mt-4 space-y-4 break-words font-mono text-[13px] leading-[22px]">
        {contents.data?.tables.map((t) => (
          <div key={t.name}>
            <h3 className="font-semibold">{t.name}</h3>
            <ul className="text-muted">
              {t.columns.map((c) => <li key={c.name}>{c.name}{c.primary_key && ' PK'}{c.ref_table !== null && ' FK'}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}
