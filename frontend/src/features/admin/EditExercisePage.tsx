import { useState } from 'react';
import { Check } from 'lucide-react';
import { Navigate, useParams } from 'react-router-dom';
import { Button, Card, CardTitle, DataTable, Input, LinkButton, PageHeader, Select, Textarea } from '@/components';
import { sameSql } from '@/lib/sql';
import { useAppStore } from '@/store/useAppStore';
import { exercises, LEVELS, sampleDetails, TOPICS } from './mockData';

export function EditExercisePage() {
  const { id = '' } = useParams();
  if (id !== 'new' && !exercises.some((e) => e.id === id)) return <Navigate to="/admin/exercises" replace />;
  return <ExerciseForm key={id} id={id} />;
}

function ExerciseForm({ id }: { id: string }) {
  const exercise = exercises.find((e) => e.id === id);
  const details = id === sampleDetails.id ? sampleDetails : undefined;
  const notConnected = useAppStore((s) => s.notConnected);

  const [title, setTitle] = useState(exercise?.title ?? '');
  const [level, setLevel] = useState<string>(exercise?.level ?? 'Beginner');
  const [topic, setTopic] = useState(exercise?.topic ?? TOPICS[0]);
  const [database, setDatabase] = useState('campus');
  const [task, setTask] = useState(details?.task ?? '');
  const [hints, setHints] = useState(details?.hints ?? ['', '', '']);
  const [answer, setAnswer] = useState(details?.answer ?? '');
  const [sameOrder, setSameOrder] = useState(true);
  const [tested, setTested] = useState(details !== undefined);

  const handleTest = () => {
    if (sameSql(answer, sampleDetails.answer)) setTested(true);
    else notConnected('Testing this answer');
  };

  return (
    <>
      <PageHeader title={exercise ? 'Edit exercise' : 'New exercise'}>
        <LinkButton to="/admin/exercises">Back to exercises</LinkButton>
        <Button onClick={() => notConnected('Saving')}>Save draft</Button>
        {/* FR-46: an answer that has not run cannot be published. The backend must check this too. */}
        <Button variant="primary" disabled={!tested} onClick={() => notConnected('Publishing')}>Publish</Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <CardTitle>What the student sees</CardTitle>
          <div className="mt-4 space-y-[18px]">
            <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </Select>
              <Select label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </Select>
              <Select label="Database" value={database} onChange={(e) => setDatabase(e.target.value)}>
                {['campus', 'shop', 'clinic'].map((d) => <option key={d}>{d}</option>)}
              </Select>
            </div>
            <Input label="Task" className="h-[46px]" value={task} onChange={(e) => setTask(e.target.value)} />
            {hints.map((hint, i) => (
              <Input
                key={i}
                label={`Hint ${i + 1}`}
                className="h-[46px]"
                value={hint}
                onChange={(e) => setHints(hints.map((h, j) => (j === i ? e.target.value : h)))}
              />
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <CardTitle>How answers are checked</CardTitle>
          <p className="mb-[17px] mt-[17px]">We run this answer and the student’s, then compare the rows. Students never see it.</p>
          <Textarea
            label="Correct answer"
            rows={5}
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setTested(false);
            }}
          />
          <label className="relative mt-[18px] flex w-fit items-center gap-2.5">
            <input
              type="checkbox"
              checked={sameOrder}
              onChange={(e) => setSameOrder(e.target.checked)}
              className="peer h-5 w-5 appearance-none rounded-[3px] border border-control checked:border-accent checked:bg-accent"
            />
            <Check aria-hidden strokeWidth={3} className="pointer-events-none absolute left-0.5 hidden h-4 w-4 text-page peer-checked:block" />
            Rows must be in the same order
          </label>
          <Button className="mt-[18px]" onClick={handleTest}>Test this answer</Button>
          <div aria-live="polite">
            {tested && (
              <div className="mt-[18px] overflow-hidden rounded border border-line">
                <h3 className="px-4 py-3 font-semibold text-accent">Works: returns 2 rows</h3>
                <DataTable caption="Rows from the correct answer" code columns={[{ label: 'name' }]} rows={sampleDetails.rows} />
              </div>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
