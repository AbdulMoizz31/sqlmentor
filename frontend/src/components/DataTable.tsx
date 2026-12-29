import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TableColumn {
  label: string;
  width?: number;
  align?: 'right';
}

interface DataTableProps {
  caption: string;
  columns: TableColumn[];
  rows: ReactNode[][];
  /** Query results: column names in the code font, with a taller header. */
  code?: boolean;
  compact?: boolean;
  minWidth?: number;
}

export function DataTable({ caption, columns, rows, code = false, compact = false, minWidth }: DataTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[15px]" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        <colgroup>
          {columns.map((c) => <col key={c.label} style={{ width: c.width }} />)}
        </colgroup>
        <thead>
          <tr className={cn('bg-raised text-[13px]', code ? 'h-[38px] font-mono' : 'h-[34px]')}>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cn('px-4 py-0 font-semibold', c.align && 'text-right')}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={compact ? 'h-[43px]' : 'h-[45px]'}>
              {row.map((cell, j) => (
                <td key={j} className={cn('truncate border-t border-line px-4 py-0', columns[j]?.align && 'text-right')}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
