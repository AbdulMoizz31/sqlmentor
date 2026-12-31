import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { createExercise, getExercise, testAnswer, updateExercise } from '@/api/challenges';
import { listSamples } from '@/api/databases';
import {
  Button,
  Card,
  CardTitle,
  ErrorMessage,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  ResultTable,
  Select,
  Textarea,
} from '@/components';
import { countOf } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { LEVELS, TOPICS, type Exercise, type ExerciseInput } from '@/types';

export function EditExercisePage() {
  const { id = '' } = useParams();
  const isNew = id === 'new';
  const exercise = useQuery({
    queryKey: ['exercises', id],
    queryFn: () => getExercise(id),
    enabled: !isNew,
    // New data must not replace what the admin is typing.
    staleTime: Infinity,
    gcTime: 0,
  });

  if (isNew || exercise.data) return <ExerciseForm key={id} exercise={exercise.data} />;
  return (
    <>
      <PageHeader title="Edit exercise">
        <LinkButton to="/admin/exercises">Back to exercises</LinkButton>
      </PageHeader>
      {exercise.isError ? <ErrorMessage error={exercise.error} onRetry={exercise.refetch} /> : <Loading />}
    </>
  );
}

const EMPTY: ExerciseInput = {
  title: '',
  level: 'Beginner',
  topic: TOPICS[0],
  sample_name: 'campus',
  task: '',
  answer_sql: '',
  ordered: false,
  hints: ['', '', ''],
  status: 'draft',
};

function ExerciseForm({ exercise }: { exercise?: Exercise }) {
  const [form, setForm] = useState<ExerciseInput>(exercise ?? EMPTY);
  const [submitted, setSubmitted] = useState<ExerciseInput['status'] | null>(null);
  const samples = useQuery({ queryKey: ['samples'], queryFn: listSamples, staleTime: Infinity });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useAppStore((s) => s.notify);

  const set = <K extends keyof ExerciseInput>(key: K, value: ExerciseInput[K]) => setForm((old) => ({ ...old, [key]: value }));

  const test = useMutation({ mutationFn: (tried: { sample: string; sql: string }) => testAnswer(tried.sample, tried.sql) });
  const { mutate: runTest } = test;
  // Show what a finished exercise returns as soon as it opens.
  useEffect(() => {
    if (exercise?.answer_sql.trim()) runTest({ sample: exercise.sample_name, sql: exercise.answer_sql });
  }, [exercise, runTest]);

  // A test only counts for the exact answer that was tested.
  const tested = test.variables?.sql === form.answer_sql && test.variables.sample === form.sample_name;
  const works = tested && test.data?.status === 'ok' && test.data.rows_changed === null;

  const save = useMutation({
    mutationFn: (body: ExerciseInput) => (exercise ? updateExercise(exercise.id, body) : createExercise(body)),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['exercises'], exact: true });
      notify(saved.status === 'published' ? `${saved.title} is published.` : `${saved.title} was saved as a draft. Students cannot see it.`);
      navigate('/admin/exercises');
    },
  });

  // A draft only needs a title.
  const publishing = submitted === 'published';
  const titleProblem = form.title.trim() ? undefined : 'Enter a title.';
  const taskProblem = form.task.trim() ? undefined : 'Write the task.';
  const hintProblem = (hint: string) => (hint.trim() ? undefined : 'Write this hint.');

  const handleSave = (status: ExerciseInput['status']) => {
    setSubmitted(status);
    if (titleProblem || (status === 'published' && (taskProblem || form.hints.some(hintProblem)))) return;
    save.mutate({
      title: form.title,
      level: form.level,
      topic: form.topic,
      sample_name: form.sample_name,
      task: form.task,
      answer_sql: form.answer_sql,
      ordered: form.ordered,
      hints: form.hints,
      status,
    });
  };

  const isPublished = exercise?.status === 'published';

  return (
    <>
      <PageHeader title={exercise ? 'Edit exercise' : 'New exercise'}>
        <LinkButton to="/admin/exercises">Back to exercises</LinkButton>
        <Button disabled={save.isPending} onClick={() => handleSave('draft')}>{isPublished ? 'Move to drafts' : 'Save draft'}</Button>
        {/* FR-46: an answer that has not run cannot be published. The backend checks this too. */}
        <Button
          variant="primary"
          disabled={!works || save.isPending}
          title={works ? undefined : 'Test the correct answer first'}
          onClick={() => handleSave('published')}
        >
          {save.isPending ? 'Saving...' : isPublished ? 'Save changes' : 'Publish'}
        </Button>
      </PageHeader>

      {save.error && <ErrorMessage error={save.error} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <CardTitle>What the student sees</CardTitle>
          <div className="mt-4 space-y-[18px]">
            <Input label="Title" maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} error={submitted ? titleProblem : undefined} />
            <div className="grid gap-3 sm:grid-cols-3">
              <Select label="Level" value={form.level} onChange={(e) => set('level', e.target.value as ExerciseInput['level'])}>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </Select>
              <Select label="Topic" value={form.topic} onChange={(e) => set('topic', e.target.value as ExerciseInput['topic'])}>
                {TOPICS.map((t) => <option key={t}>{t}</option>)}
              </Select>
              <Select label="Database" value={form.sample_name} onChange={(e) => set('sample_name', e.target.value)}>
                {(samples.data?.map((s) => s.name) ?? [form.sample_name]).map((name) => <option key={name}>{name}</option>)}
              </Select>
            </div>
            <Input label="Task" className="h-[46px]" maxLength={2000} value={form.task} onChange={(e) => set('task', e.target.value)} error={publishing ? taskProblem : undefined} />
            {form.hints.map((hint, i) => (
              <Input
                key={i}
                label={`Hint ${i + 1}`}
                className="h-[46px]"
                maxLength={500}
                value={hint}
                onChange={(e) => set('hints', form.hints.map((h, j) => (j === i ? e.target.value : h)))}
                error={publishing ? hintProblem(hint) : undefined}
              />
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <CardTitle>How answers are checked</CardTitle>
          <p className="mb-[17px] mt-[17px]">We run this answer and the student’s, then compare the rows. Students never see it.</p>
          <Textarea label="Correct answer" rows={5} maxLength={10000} value={form.answer_sql} onChange={(e) => set('answer_sql', e.target.value)} />
          <label className="relative mt-[18px] flex w-fit items-center gap-2.5">
            <input
              type="checkbox"
              checked={form.ordered}
              onChange={(e) => set('ordered', e.target.checked)}
              className="peer h-5 w-5 appearance-none rounded-[3px] border border-control checked:border-accent checked:bg-accent"
            />
            <Check aria-hidden strokeWidth={3} className="pointer-events-none absolute left-0.5 hidden h-4 w-4 text-page peer-checked:block" />
            Rows must be in the same order
          </label>
          <Button
            className="mt-[18px]"
            disabled={test.isPending || !form.answer_sql.trim()}
            onClick={() => runTest({ sample: form.sample_name, sql: form.answer_sql })}
          >
            {test.isPending ? 'Testing...' : 'Test this answer'}
          </Button>
          <div aria-live="polite">
            {test.error && <ErrorMessage error={test.error} className="mt-[18px]" />}
            {!tested && form.answer_sql.trim() && <p className="mt-[18px] text-muted">Test this answer before you publish.</p>}
            {works && test.data && (
              <div className="mt-[18px] overflow-hidden rounded border border-line">
                <h3 className="px-4 py-3 font-semibold text-accent">Works: returns {countOf(test.data.rows.length, 'row')}</h3>
                <div className="max-h-[400px] overflow-y-auto">
                  <ResultTable caption="Rows from the correct answer" columns={test.data.columns} rows={test.data.rows} />
                </div>
              </div>
            )}
            {tested && test.data && !works && (
              <p className="mt-[18px] break-words rounded bg-danger-soft px-3 py-2.5">
                {test.data.status === 'ok' ? 'The correct answer must be a SELECT.' : test.data.error}
              </p>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
