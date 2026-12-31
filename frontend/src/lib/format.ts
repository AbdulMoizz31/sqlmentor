import type { BadgeVariant } from '@/components/Badge';
import type { Run } from '@/types';
import { countOf } from './utils';

export function formatMs(ms: number | null): string {
  if (ms === null) return 'None';
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`;
  return ms < 1 ? 'under 1 ms' : `${Math.round(ms)} ms`;
}

/** "Today, 10:42", "Yesterday, 16:05" or "12 Dec, 10:20" */
export function formatWhen(iso: string): string {
  const when = new Date(iso);
  const time = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days).toDateString();
  if (when.toDateString() === daysAgo(0)) return `Today, ${time}`;
  if (when.toDateString() === daysAgo(1)) return `Yesterday, ${time}`;
  const sameYear = when.getFullYear() === now.getFullYear();
  const day = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
  return `${day}, ${time}`;
}

export function describeRun(run: Run): { text: string; variant: BadgeVariant } {
  if (run.status === 'timeout') return { text: 'Stopped', variant: 'danger' };
  if (run.status === 'cancelled') return { text: 'Cancelled', variant: 'neutral' };
  if (run.status === 'error') return { text: run.error?.includes('syntax error') ? 'Syntax error' : 'Error', variant: 'danger' };
  if (run.rows_changed !== null) return { text: `${countOf(run.rows_changed, 'row')} changed`, variant: 'success' };
  return { text: countOf(run.row_count ?? 0, 'row'), variant: 'success' };
}

export const percent = (part: number, whole: number) => (whole === 0 ? 0 : Math.round((part / whole) * 100));
