import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { deleteExercise, listExercises } from '@/api/challenges';
import {
  Badge,
  Card,
  ConfirmDialog,
  DataTable,
  ErrorMessage,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Select,
  TextButton,
  TextLink,
} from '@/components';
import { percent } from '@/lib/format';
import { countOf } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import { LEVELS, TOPICS, type ExerciseSummary } from '@/types';

export function ExercisesPage() {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState<ExerciseSummary | null>(null);
  const queryClient = useQueryClient();
  const notify = useAppStore((s) => s.notify);
  const exercises = useQuery({ queryKey: ['exercises'], queryFn: listExercises });

  const remove = useMutation({
    mutationFn: (exercise: ExerciseSummary) => deleteExercise(exercise.id),
    onSuccess: (_, exercise) => {
      void queryClient.invalidateQueries({ queryKey: ['exercises'] });
      notify(`${exercise.title} was deleted.`);
      setDeleting(null);
    },
  });

  const shown = exercises.data?.filter(
    (e) =>
      e.title.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!level || e.level === level) &&
      (!topic || e.topic === topic) &&
      (!status || e.status === status)
  );
  const published = exercises.data?.filter((e) => e.status === 'published').length ?? 0;
  const drafts = (exercises.data?.length ?? 0) - published;

  return (
    <>
      <PageHeader title="Exercises" subtitle={exercises.data && `${published} published, ${countOf(drafts, 'draft')}`}>
        <LinkButton to="/admin/exercises/new" variant="primary">New exercise</LinkButton>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px_220px_220px]">
        <Input label="Search" type="search" placeholder="Exercise name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">All levels</option>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </Select>
        <Select label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Any status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </Select>
      </div>

      {exercises.isPending && <Loading />}
      {exercises.isError && <ErrorMessage error={exercises.error} onRetry={exercises.refetch} />}
      {shown && (
        <Card>
          <DataTable
            caption="Exercises"
            minWidth={1020}
            columns={[
              { label: 'Exercise' },
              { label: 'Level', width: 170 },
              { label: 'Topic', width: 170 },
              { label: 'Right answers', width: 150, align: 'right' },
              { label: 'Status', width: 150 },
              { label: 'Action', width: 151 },
            ]}
            rows={shown.map((e) => [
              e.title,
              e.level,
              e.topic,
              e.attempts > 0 ? `${percent(e.right_attempts, e.attempts)}%` : 'None yet',
              <Badge variant={e.status === 'published' ? 'success' : 'neutral'}>{e.status === 'published' ? 'Published' : 'Draft'}</Badge>,
              <span className="flex gap-4">
                <TextLink to={`/admin/exercises/${e.id}`} aria-label={`Edit ${e.title}`}>Edit</TextLink>
                <TextButton aria-label={`Delete ${e.title}`} onClick={() => setDeleting(e)}>Delete</TextButton>
              </span>,
            ])}
          />
          <p className="border-t border-line px-4 py-[13px] text-sm text-muted">Showing {shown.length} of {exercises.data?.length}</p>
        </Card>
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.title}?`}
          action="Delete exercise"
          pending={remove.isPending}
          error={remove.error}
          onConfirm={() => remove.mutate(deleting)}
          onClose={() => {
            remove.reset();
            setDeleting(null);
          }}
        >
          <p>
            You cannot undo this.
            {deleting.attempts > 0 &&
              ` It also deletes ${countOf(deleting.attempts, 'checked answer')} from students, which changes their progress. To hide it instead, move it to drafts.`}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
