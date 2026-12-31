import { Badge, Card } from '@/components';

const PLANS = [
  'Explain your query step by step, in the order SQLite works',
  'Find the mistake in a query and suggest a fix',
  'Show a clearer or faster way to write it',
  'Answer your questions about it',
];

/** Sprint 3 puts the AI tutor here (FR-20 to FR-30). */
export function TutorPanel() {
  return (
    <Card>
      <div className="flex h-[49px] items-center justify-between border-b border-line px-4">
        <h2 className="font-semibold">Tutor</h2>
        <Badge>Coming soon</Badge>
      </div>
      <div className="p-4">
        <p>The AI tutor is not ready yet. It will:</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted">
          {PLANS.map((plan) => <li key={plan}>{plan}</li>)}
        </ul>
      </div>
    </Card>
  );
}
