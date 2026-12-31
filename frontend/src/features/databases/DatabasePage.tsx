import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { deleteDatabase, getContents, getDatabase, renameDatabase, resetDatabase } from '@/api/databases';
import {
  Button,
  Card,
  CardTitle,
  ConfirmDialog,
  ErrorMessage,
  LinkButton,
  Loading,
  NameDialog,
  PageHeader,
  ResultTable,
  Select,
  TextLink,
} from '@/components';
import { countOf } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import type { Database } from '@/types';
import { TableDiagram } from './TableDiagram';
import { databaseNameError } from './validate';

export function DatabasePage() {
  const { id = '' } = useParams();
  // A new key forgets the table chosen in another database.
  return <DatabaseView key={id} id={id} />;
}

function DatabaseView({ id }: { id: string }) {
  const [table, setTable] = useState('');
  const [open, setOpen] = useState<'rename' | 'reset' | 'delete' | null>(null);
  const database = useQuery({ queryKey: ['database', id], queryFn: () => getDatabase(id) });
  const contents = useQuery({
    queryKey: ['contents', id, table],
    queryFn: () => getContents(id, table),
    placeholderData: keepPreviousData,
  });

  if (database.isPending) return <Loading />;
  if (database.isError) {
    return (
      <>
        <PageHeader title="Database" />
        <ErrorMessage error={database.error} onRetry={database.refetch} />
        <p><TextLink to="/databases">Back to your databases</TextLink></p>
      </>
    );
  }

  const db = database.data;
  const tables = contents.data?.tables;
  const totalRows = tables?.reduce((sum, t) => sum + t.row_count, 0);
  const shown = tables?.find((t) => t.name === contents.data?.table);
  const close = () => setOpen(null);

  return (
    <>
      <PageHeader
        title={db.name}
        subtitle={countOf(db.tables.length, 'table') + (totalRows === undefined ? '' : `, ${countOf(totalRows, 'row')}`)}
      >
        <Button onClick={() => setOpen('delete')}>Delete</Button>
        <Button onClick={() => setOpen('rename')}>Rename</Button>
        {db.sample_name && <Button onClick={() => setOpen('reset')}>Reset to original</Button>}
        <LinkButton to={`/playground?database=${db.id}`} variant="primary">Query this database</LinkButton>
      </PageHeader>

      {contents.isPending && <Loading />}
      {contents.isError && <ErrorMessage error={contents.error} onRetry={contents.refetch} />}
      {contents.data && tables && (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_470px]">
          <Card>
            <CardTitle className="px-5 pt-5">How the tables connect</CardTitle>
            <div className="mt-[13px]"><TableDiagram tables={tables} /></div>
            <p className="px-5 pb-5 pt-4 text-sm leading-5">
              PK is a primary key, unique in its table. FK is a foreign key, pointing to a row in another table.
            </p>
          </Card>

          <Card aria-busy={contents.isPlaceholderData}>
            <div className="flex h-[68px] items-center justify-between gap-3 px-4">
              <Select label="Records in" inline className="w-[150px]" value={table || (shown?.name ?? '')} onChange={(e) => setTable(e.target.value)}>
                {tables.map((t) => <option key={t.name}>{t.name}</option>)}
              </Select>
              <span role="status" className="text-sm text-muted">
                {contents.isPlaceholderData ? 'Loading...' : shown && countOf(shown.row_count, 'row')}
              </span>
            </div>
            <ResultTable caption={`Records in ${shown?.name}`} compact columns={contents.data.columns} rows={contents.data.rows} />
            {contents.data.rows.length === 0 && (
              <p className="border-t border-line p-4 text-muted">This table is empty. Add rows with INSERT in the playground.</p>
            )}
            {contents.data.truncated && (
              <p className="border-t border-line p-4 text-sm text-muted">Only the first {contents.data.rows.length} rows are shown.</p>
            )}
          </Card>
        </div>
      )}

      {open === 'rename' && <RenameDialog db={db} onClose={close} />}
      {open === 'reset' && <ResetDialog db={db} onClose={close} />}
      {open === 'delete' && <DeleteDialog db={db} onClose={close} />}
    </>
  );
}

interface ActionProps {
  db: Database;
  onClose: () => void;
}

function RenameDialog({ db, onClose }: ActionProps) {
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);

  const handleSave = async (name: string) => {
    const saved = await renameDatabase(db.id, name);
    queryClient.setQueryData(['database', String(db.id)], saved);
    void queryClient.invalidateQueries({ queryKey: ['databases'] });
    // Saved queries and history show the name too.
    void queryClient.invalidateQueries({ queryKey: ['queries'] });
    void queryClient.invalidateQueries({ queryKey: ['runs'] });
    notify(`The database is now called ${saved.name}.`);
    onClose();
  };

  return (
    <NameDialog title={`Rename ${db.name}`} label="New name" initial={db.name} validate={databaseNameError} onSave={handleSave} onClose={onClose} />
  );
}

function ResetDialog({ db, onClose }: ActionProps) {
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);

  const reset = useMutation({
    mutationFn: () => resetDatabase(db.id),
    onSuccess: async (saved) => {
      queryClient.setQueryData(['database', String(db.id)], saved);
      void queryClient.invalidateQueries({ queryKey: ['databases'] });
      await queryClient.invalidateQueries({ queryKey: ['contents', String(db.id)] });
      notify(`${db.name} is back to its original data.`);
      onClose();
    },
  });

  return (
    <ConfirmDialog title={`Reset ${db.name}?`} action="Reset database" pending={reset.isPending} error={reset.error} onConfirm={() => reset.mutate()} onClose={onClose}>
      <p>Every change you made to its rows will be lost.</p>
    </ConfirmDialog>
  );
}

function DeleteDialog({ db, onClose }: ActionProps) {
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const navigate = useNavigate();

  const remove = useMutation({
    mutationFn: () => deleteDatabase(db.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['databases'] });
      void queryClient.invalidateQueries({ queryKey: ['queries'] });
      void queryClient.invalidateQueries({ queryKey: ['runs'] });
      notify(`${db.name} was deleted.`);
      navigate('/databases', { replace: true });
    },
  });

  return (
    <ConfirmDialog title={`Delete ${db.name}?`} action="Delete database" pending={remove.isPending} error={remove.error} onConfirm={() => remove.mutate()} onClose={onClose}>
      <p>All its tables and rows will be deleted, and you cannot undo this. Your saved queries are kept.</p>
    </ConfirmDialog>
  );
}
