import { useState } from 'react';
import { Badge, Card, DataTable, Input, LinkButton, PageHeader, Select, TextLink } from '@/components';
import { exercises, LEVELS, TOPICS } from './mockData';

export function ExercisesPage() {
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState('');

  const shown = exercises.filter(
    (e) =>
      e.title.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!level || e.level === level) &&
      (!topic || e.topic === topic) &&
      (!status || e.status === status)
  );

  return (
    <>
      <PageHeader title="Exercises" subtitle="40 published, 1 draft">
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
          <option>Published</option>
          <option>Draft</option>
        </Select>
      </div>

      <Card>
        <DataTable
          caption="Exercises"
          minWidth={960}
          columns={[
            { label: 'Exercise' },
            { label: 'Level', width: 170 },
            { label: 'Topic', width: 170 },
            { label: 'Right answers', width: 150, align: 'right' },
            { label: 'Status', width: 160 },
            { label: 'Action', width: 111 },
          ]}
          rows={shown.map((e) => [
            e.title,
            e.level,
            e.topic,
            e.rightAnswers,
            <Badge variant={e.status === 'Published' ? 'success' : 'neutral'}>{e.status}</Badge>,
            <TextLink to={`/admin/exercises/${e.id}`} aria-label={`Edit ${e.title}`}>Edit</TextLink>,
          ])}
        />
        <p className="border-t border-line px-4 py-[13px] text-sm text-muted">Showing {shown.length} of 41</p>
      </Card>
    </>
  );
}
