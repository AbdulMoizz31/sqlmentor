import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createDatabase, listDatabases, listSamples } from '@/api/databases';
import {
  Button,
  Card,
  CardTitle,
  DataTable,
  ErrorMessage,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Textarea,
  TextLink,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import type { Database, Sample } from '@/types';
import { databaseNameError } from './validate';

const EXAMPLE_SCRIPT = `CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title   TEXT NOT NULL
);

CREATE TABLE loans (
  loan_id  INTEGER PRIMARY KEY,
  book_id  INTEGER REFERENCES books(book_id),
  borrower TEXT,
  due_date TEXT
);`;

export function DatabasesPage() {
  const samples = useQuery({ queryKey: ['samples'], queryFn: listSamples, staleTime: Infinity });
  const databases = useQuery({ queryKey: ['databases'], queryFn: listDatabases });
  const error = samples.error ?? databases.error;

  return (
    <>
      <PageHeader title="Databases" subtitle="Each one is your own private copy. You can change or break it, then reset it." />

      <section>
        <CardTitle>Sample databases</CardTitle>
        {samples.data && databases.data ? (
          <div className="mt-[22px] grid gap-4 lg:grid-cols-3">
            {samples.data.map((sample) => <SampleCard key={sample.name} sample={sample} databases={databases.data} />)}
          </div>
        ) : error ? (
          <ErrorMessage error={error} className="mt-4" onRetry={() => Promise.all([samples.refetch(), databases.refetch()])} />
        ) : (
          <Loading className="mt-4" />
        )}
      </section>

      <CreateForm />

      {databases.data && databases.data.length > 0 && (
        <Card>
          <CardTitle className="px-4 py-[13px]">Your databases</CardTitle>
          <DataTable
            caption="Your databases"
            compact
            minWidth={760}
            columns={[{ label: 'Name', width: 240 }, { label: 'Tables' }, { label: 'Made from', width: 160 }, { label: 'Last changed', width: 160 }]}
            rows={databases.data.map((db) => [
              <TextLink to={`/databases/${db.id}`}>{db.name}</TextLink>,
              <span className="font-mono text-[13px]">{db.tables.join(', ')}</span>,
              db.sample_name ? `${db.sample_name} sample` : 'Your script',
              new Date(db.updated_at).toLocaleDateString(undefined, { dateStyle: 'medium' }),
            ])}
          />
        </Card>
      )}
    </>
  );
}

function SampleCard({ sample, databases }: { sample: Sample; databases: Database[] }) {
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const mine = databases.find((db) => db.sample_name === sample.name);

  const add = useMutation({
    mutationFn: createDatabase,
    onSuccess: (db) => {
      notify(`${db.name} was added to your databases.`);
      return queryClient.invalidateQueries({ queryKey: ['databases'] });
    },
  });

  const handleAdd = () => {
    // The student may have used this name for a database of their own.
    const taken = new Set(databases.map((db) => db.name));
    let name = sample.name;
    for (let n = 2; taken.has(name); n++) name = `${sample.name}_${n}`;
    add.mutate({ name, sample: sample.name });
  };

  return (
    <Card className="space-y-3 p-5">
      <h3 className="text-lg font-semibold leading-7">{sample.name}</h3>
      <p>{sample.description}</p>
      <p className="font-mono text-[13px] leading-5 text-muted">{sample.tables.join(', ')}</p>
      {mine ? (
        <LinkButton to={`/databases/${mine.id}`} aria-label={`Open ${mine.name}`}>Open</LinkButton>
      ) : (
        <Button aria-label={`Add ${sample.name} to my databases`} disabled={add.isPending} onClick={handleAdd}>
          {add.isPending ? 'Adding...' : 'Add to my databases'}
        </Button>
      )}
      {add.error && <ErrorMessage error={add.error} />}
    </Card>
  );
}

function CreateForm() {
  const [name, setName] = useState('my_library');
  const [script, setScript] = useState(EXAMPLE_SCRIPT);
  const [submitted, setSubmitted] = useState(false);
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const navigate = useNavigate();

  const create = useMutation({
    mutationFn: createDatabase,
    onSuccess: (db) => {
      void queryClient.invalidateQueries({ queryKey: ['databases'] });
      notify(`${db.name} was created.`);
      navigate(`/databases/${db.id}`);
    },
  });

  const nameError = databaseNameError(name);
  const scriptError = script.trim() ? undefined : 'Write at least one CREATE TABLE statement.';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!nameError && !scriptError) create.mutate({ name: name.trim(), script });
  };

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit} className="grid gap-8 p-6 lg:grid-cols-[440px_minmax(0,1fr)]">
        <div className="flex flex-col items-start gap-4">
          <h2 className="text-lg font-semibold leading-[26px]">Create your own</h2>
          <p>Describe your tables in SQL. We check the script before creating anything.</p>
          <div className="w-full">
            <Input label="Database name" value={name} onChange={(e) => setName(e.target.value)} error={submitted ? nameError : undefined} />
          </div>
          <p className="text-sm leading-5 text-muted">
            You can use CREATE TABLE and INSERT here. Commands that open files or other databases, such as ATTACH, are blocked.
          </p>
          <Button type="submit" variant="primary" disabled={create.isPending}>
            {create.isPending ? 'Creating...' : 'Create database'}
          </Button>
          {create.error && <ErrorMessage error={create.error} className="w-full" />}
        </div>
        <Textarea label="Table script" rows={11} value={script} onChange={(e) => setScript(e.target.value)} error={submitted ? scriptError : undefined} />
      </form>
    </Card>
  );
}
