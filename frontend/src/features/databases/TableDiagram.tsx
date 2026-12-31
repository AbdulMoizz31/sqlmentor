import { useMemo } from 'react';
import type { Table } from '@/types';
import { BOX_WIDTH, layoutTables } from './layout';

const shorten = (text: string, length: number) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

export function TableDiagram({ tables }: { tables: Table[] }) {
  const { boxes, links, selfLinked, width, height } = useMemo(() => layoutTables(tables), [tables]);
  const description = links.map((l) => `${l.child} points to ${l.parent}.`).join(' ');

  return (
    <>
      <div className="overflow-x-auto">
        <svg
          role="img"
          aria-label={`Tables: ${tables.map((t) => t.name).join(', ')}. ${description}`}
          viewBox={`0 0 ${width} ${height}`}
          className="block max-w-none"
          style={{ width }}
        >
          {links.map((link) => (
            <g key={`${link.parent}-${link.child}`}>
              <path d={link.path} fill="none" strokeWidth="2" className="stroke-clause-from" />
              {link.labels.map((l) => (
                <text key={`${l.x}-${l.y}`} x={l.x} y={l.y} className="fill-clause-from text-[13px]">{l.text}</text>
              ))}
            </g>
          ))}
          {boxes.map(({ table, x, y, height: boxHeight }) => (
            <g key={table.name} className="fill-content font-mono text-[13px]">
              <rect x={x + 0.5} y={y + 0.5} width={BOX_WIDTH} height={boxHeight} rx="4" className="fill-surface stroke-control" />
              <text x={x + 15} y={y + 27} className="font-semibold">{shorten(table.name, 22)}</text>
              {table.columns.map((c, i) => (
                <text key={c.name} x={x + 15} y={y + 49 + i * 22}>
                  {shorten(c.name, 16)}
                  {c.primary_key && <tspan dx="8" className="fill-accent font-semibold">PK</tspan>}
                  {c.ref_table !== null && <tspan dx="8" className="fill-clause-from font-semibold">FK</tspan>}
                </text>
              ))}
            </g>
          ))}
        </svg>
      </div>
      {selfLinked.map((name) => (
        <p key={name} className="px-5 pt-3 text-sm">Rows in {name} can point to other rows in {name}.</p>
      ))}
    </>
  );
}
