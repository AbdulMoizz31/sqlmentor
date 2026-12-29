import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { Button, Card, CardTitle, DataTable, LinkButton, PageHeader, Select } from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { campusRowCounts, studentRows } from './mockData';
import { TableDiagram } from './TableDiagram';

export function DatabasePage() {
  const { name } = useParams();
  const { databases, notConnected } = useAppStore();
  const db = databases.find((d) => d.name === name && d.isMine);
  const [table, setTable] = useState('students');

  if (!db) return <Navigate to="/databases" replace />;

  if (db.name !== 'campus') {
    return (
      <>
        <PageHeader title={db.name} subtitle={`${db.tables.length} tables`} />
        <Card className="p-5">
          <p className="font-mono text-[13px]">{db.tables.join(', ')}</p>
          <p className="mt-3 text-muted">The table diagram and records will show here once the backend is connected.</p>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="campus" subtitle="4 tables, 42 rows">
        <Button onClick={() => notConnected('Reset')}>Reset to original</Button>
        <LinkButton to="/playground?query=new" variant="primary">Query this database</LinkButton>
      </PageHeader>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_470px]">
        <Card>
          <CardTitle className="px-5 pt-5">How the tables connect</CardTitle>
          <div className="mt-[13px]"><TableDiagram /></div>
          <p className="px-5 pb-5 pt-4 text-sm leading-5">
            PK is a primary key, unique in its table. FK is a foreign key, pointing to a row in another table.
          </p>
        </Card>

        <Card>
          <div className="flex h-[68px] items-center justify-between px-4">
            <Select label="Records in" inline className="w-[150px]" value={table} onChange={(e) => setTable(e.target.value)}>
              {db.tables.map((t) => <option key={t}>{t}</option>)}
            </Select>
            <span className="text-sm text-muted">{campusRowCounts[table]} rows</span>
          </div>
          {table === 'students' ? (
            <DataTable
              caption="Records in students"
              code
              compact
              columns={[{ label: 'student_id', width: 125, align: 'right' }, { label: 'name' }, { label: 'dept_id', width: 104, align: 'right' }, { label: 'semester', width: 105, align: 'right' }]}
              rows={studentRows}
            />
          ) : (
            <p className="border-t border-line p-4 text-muted">The sample data only has rows for students so far.</p>
          )}
        </Card>
      </div>
    </>
  );
}
