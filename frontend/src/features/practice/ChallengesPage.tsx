import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, DataTable, PageHeader, Select, TextLink, type BadgeVariant } from '@/components';
import type { Level } from '@/types';
import { challenges, LEVELS, TOPICS, type ChallengeStatus } from './mockData';

const STATUS_BADGE: Record<ChallengeStatus, BadgeVariant> = {
  Solved: 'success',
  'In progress': 'warning',
  'Not started': 'neutral',
};

export function ChallengesPage() {
  const [params] = useSearchParams();
  const [level, setLevel] = useState<Level | null>(null);
  const [topic, setTopic] = useState(params.get('topic') ?? '');
  const shown = challenges.filter((c) => (!level || c.level === level) && (!topic || c.topic === topic));

  return (
    <>
      <PageHeader title="Challenges" subtitle="18 of 40 solved" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Level" className="flex flex-wrap gap-2">
          {[null, ...LEVELS].map((l) => (
            <Button key={l ?? 'all'} variant={level === l ? 'selected' : 'outline'} aria-pressed={level === l} onClick={() => setLevel(l)} className="px-4 font-medium">
              {l ?? 'All levels'}
            </Button>
          ))}
        </div>
        <Select label="Topic" inline className="w-[210px]" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {TOPICS.map((t) => <option key={t}>{t}</option>)}
        </Select>
      </div>

      <Card>
        <DataTable
          caption="Challenges"
          minWidth={820}
          columns={[{ label: 'Challenge' }, { label: 'Level', width: 210 }, { label: 'Topic', width: 240 }, { label: 'Status', width: 190 }]}
          rows={shown.map((c) => [
            <TextLink to={`/practice/${c.id}`}>{c.title}</TextLink>,
            c.level,
            c.topic,
            <Badge variant={STATUS_BADGE[c.status]}>{c.status}</Badge>,
          ])}
        />
        {shown.length === 0 && <p className="border-t border-line p-4 text-muted">No challenges match these filters.</p>}
      </Card>
    </>
  );
}
