import type { Cell } from '@/types';
import { DataTable, type TableColumn } from './DataTable';

const TEXT_WIDTH = 120;

interface ResultTableProps {
  caption: string;
  columns: string[];
  rows: Cell[][];
  compact?: boolean;
}

/** Rows from a practice database. Numbers are narrow and on the right. */
export function ResultTable({ caption, columns, rows, compact }: ResultTableProps) {
  const layout = columns.map((label, i): TableColumn => {
    const known = rows.filter((row) => row[i] !== null);
    const numeric = known.length > 0 && known.every((row) => typeof row[i] === 'number');
    return numeric ? { label, width: Math.max(80, label.length * 8 + 42), align: 'right' } : { label };
  });
  const minWidth = layout.reduce((sum, column) => sum + (column.width ?? TEXT_WIDTH), 0);
  // A table with only narrow columns would stretch them, so the last one takes the free space.
  if (layout.length > 0 && layout.every((column) => column.width)) layout[layout.length - 1].width = undefined;

  return (
    <DataTable
      caption={caption}
      code
      compact={compact}
      minWidth={minWidth}
      columns={layout}
      rows={rows.map((row) =>
        row.map((cell) => (cell === null ? <span className="text-muted">NULL</span> : <span title={String(cell)}>{cell}</span>))
      )}
    />
  );
}
