import type { ReactNode } from 'react';
import { formatMs } from '@/lib/format';
import { countOf } from '@/lib/utils';
import type { QueryResult } from '@/types';
import { Card } from './Card';
import { ResultTable } from './ResultTable';

interface QueryOutcomeProps {
  result: QueryResult;
  /** Shown when the query changed rows. */
  children?: ReactNode;
}

export function QueryOutcome({ result, children }: QueryOutcomeProps) {
  if (result.status !== 'ok') {
    const failed = result.status === 'error';
    return (
      <Card className="p-4">
        <h2 className="font-semibold leading-6 text-danger">
          {failed ? 'This query did not run' : result.status === 'timeout' ? 'Stopped' : 'Cancelled'}
        </h2>
        <p className={failed ? 'mt-[3px] break-words font-mono text-[13px]' : 'mt-[3px]'}>
          {result.status === 'cancelled' ? 'Nothing was changed.' : result.error}
        </p>
      </Card>
    );
  }

  const count = result.truncated ? `First ${countOf(result.rows.length, 'row')}` : countOf(result.rows.length, 'row');
  return (
    <div className="space-y-4">
      {result.rows_changed !== null && (
        <Card className="p-4">
          <h2 className="font-semibold leading-6">{countOf(result.rows_changed, 'row')} changed</h2>
          {children}
        </Card>
      )}
      {result.columns.length > 0 && (
        <Card>
          <div className="flex min-h-[47px] items-center justify-between gap-4 border-b border-line px-4">
            <h2 className="font-semibold">Results</h2>
            <span className="text-sm text-muted">{count} in {formatMs(result.run_ms)}</span>
          </div>
          <div className="max-h-[600px] overflow-y-auto">
            <ResultTable caption="Results" compact columns={result.columns} rows={result.rows} />
          </div>
          {result.truncated && <p className="border-t border-line p-4 text-sm text-muted">There are more rows than can be shown. Add WHERE or LIMIT to see fewer.</p>}
          {result.rows.length === 0 && <p className="border-t border-line p-4 text-muted">The query ran, but no rows matched.</p>}
        </Card>
      )}
    </div>
  );
}
