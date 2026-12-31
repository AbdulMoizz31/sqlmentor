import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listChallenges } from '@/api/challenges';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorMessage,
  Input,
  Loading,
  PageHeader,
  Select,
  TextLink,
  type BadgeVariant,
} from '@/components';
import { LEVELS, TOPICS, type ChallengeProgress, type Level } from '@/types';

const PROGRESS: Record<ChallengeProgress, { label: string; variant: BadgeVariant }> = {
  solved: { label: 'Solved', variant: 'success' },
  in_progress: { label: 'In progress', variant: 'warning' },
  not_started: { label: 'Not started', variant: 'neutral' },
};

export function ChallengesPage() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<Level | null>(null);
  const [topic, setTopic] = useState(params.get('topic') ?? '');
  const [progress, setProgress] = useState('');
  const challenges = useQuery({ queryKey: ['challenges'], queryFn: listChallenges });

  const word = search.trim().toLowerCase();
  const shown = challenges.data?.filter(
    (c) =>
      (c.title.toLowerCase().includes(word) || c.task.toLowerCase().includes(word)) &&
      (!level || c.level === level) &&
      (!topic || c.topic === topic) &&
      (!progress || c.progress === progress)
  );
  const solved = challenges.data?.filter((c) => c.progress === 'solved').length;

  return (
    <>
      <PageHeader title="Challenges" subtitle={challenges.data && `${solved} of ${challenges.data.length} solved`} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Level" className="flex flex-wrap gap-2">
          {[null, ...LEVELS].map((l) => (
            <Button key={l ?? 'all'} variant={level === l ? 'selected' : 'outline'} aria-pressed={level === l} onClick={() => setLevel(l)} className="px-4 font-medium">
              {l ?? 'All levels'}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="w-[240px]">
            <Input aria-label="Search challenges" type="search" placeholder="Search challenges" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select label="Status" inline className="w-[160px]" value={progress} onChange={(e) => setProgress(e.target.value)}>
            <option value="">Any status</option>
            {Object.entries(PROGRESS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select label="Topic" inline className="w-[210px]" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics</option>
            {TOPICS.map((t) => <option key={t}>{t}</option>)}
          </Select>
        </div>
      </div>

      {challenges.isPending && <Loading />}
      {challenges.isError && <ErrorMessage error={challenges.error} onRetry={challenges.refetch} />}
      {shown && (
        <Card>
          <DataTable
            caption="Challenges"
            minWidth={820}
            columns={[{ label: 'Challenge' }, { label: 'Level', width: 210 }, { label: 'Topic', width: 240 }, { label: 'Status', width: 190 }]}
            rows={shown.map((c) => [
              <TextLink to={`/practice/${c.id}`}>{c.title}</TextLink>,
              c.level,
              c.topic,
              <Badge variant={PROGRESS[c.progress].variant}>{PROGRESS[c.progress].label}</Badge>,
            ])}
          />
          {shown.length === 0 && <p className="border-t border-line p-4 text-muted">No challenges match these filters.</p>}
        </Card>
      )}
    </>
  );
}
