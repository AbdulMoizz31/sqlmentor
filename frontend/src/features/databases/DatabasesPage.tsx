import { useState, type FormEvent } from 'react';
import { Button, Card, CardTitle, Input, LinkButton, PageHeader, Textarea } from '@/components';
import { useAppStore } from '@/store/useAppStore';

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
  const { databases, addSample, createDatabase } = useAppStore();
  const [name, setName] = useState('my_library');
  const [script, setScript] = useState(EXAMPLE_SCRIPT);
  const [message, setMessage] = useState('');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (databases.some((db) => db.name === name)) {
      setMessage(`You already have a database called ${name}. Pick another name.`);
      return;
    }
    // The backend will check the script properly (FR-9). This only reads the table names.
    const tables = [...script.matchAll(/CREATE\s+TABLE\s+(\w+)/gi)].map((m) => m[1]);
    if (tables.length === 0) {
      setMessage('Add at least one CREATE TABLE statement.');
      return;
    }
    createDatabase(name, tables);
    setMessage(`${name} was added to this mock-up. You can see it on Home.`);
  };

  return (
    <>
      <PageHeader title="Databases" subtitle="Each one is your own private copy. You can change or break it, then reset it." />

      <section>
        <CardTitle>Sample databases</CardTitle>
        <div className="mt-[22px] grid gap-4 lg:grid-cols-3">
          {databases.filter((db) => db.isSample).map((db) => (
            <Card key={db.name} className="space-y-3 p-5">
              <h3 className="text-lg font-semibold leading-7">{db.name}</h3>
              <p>{db.description}</p>
              <p className="font-mono text-[13px] leading-5 text-muted">{db.tables.join(', ')}</p>
              {db.isMine ? (
                <LinkButton to={`/databases/${db.name}`} aria-label={`Open ${db.name}`}>Open</LinkButton>
              ) : (
                <Button onClick={() => addSample(db.name)}>Add to my databases</Button>
              )}
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <form onSubmit={handleCreate} className="grid gap-8 p-6 lg:grid-cols-[440px_minmax(0,1fr)]">
          <div className="flex flex-col items-start gap-4">
            <h2 className="text-lg font-semibold leading-[26px]">Create your own</h2>
            <p>Describe your tables in SQL. We check the script before creating anything.</p>
            <div className="w-full">
              <Input label="Database name" required pattern="[A-Za-z_][A-Za-z0-9_]*" title="Letters, numbers and underscores" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <p className="text-sm leading-5 text-muted">
              You can use CREATE TABLE and INSERT here. Commands that open files or other databases, such as ATTACH, are blocked.
            </p>
            <Button type="submit" variant="primary">Create database</Button>
            {message && <p role="status">{message}</p>}
          </div>
          <Textarea label="Table script" required rows={11} value={script} onChange={(e) => setScript(e.target.value)} />
        </form>
      </Card>
    </>
  );
}
