// Draws the campus tables at fixed positions. Phase 4 needs a layout for any student's tables.
import { campusDiagram, campusLinks } from './mockData';

export function TableDiagram() {
  return (
    <div className="overflow-x-auto">
      <svg
        role="img"
        aria-label="One department has many students and many courses. One student has many enrollments. One course has many enrollments."
        viewBox="0 0 896 440"
        className="block w-[896px] max-w-none"
      >
        {campusLinks.map((link) => (
          <g key={link.path}>
            <path d={link.path} fill="none" strokeWidth="2" className="stroke-clause-from" />
            {link.labels.map((l) => (
              <text key={`${l.x}-${l.y}`} x={l.x} y={l.y} className="fill-clause-from text-[13px]">{l.text}</text>
            ))}
          </g>
        ))}
        {campusDiagram.map((t) => (
          <g key={t.name} className="fill-content font-mono text-[13px]">
            <rect x={t.x + 0.5} y={t.y + 0.5} width="207" height={t.columns.length * 22 + 43} rx="4" className="fill-surface stroke-control" />
            <text x={t.x + 15} y={t.y + 27} className="font-semibold">{t.name}</text>
            {t.columns.map((c, i) => (
              <text key={c.name} x={t.x + 15} y={t.y + 49 + i * 22}>
                {c.name}
                {c.key && <tspan dx="8" className={c.key === 'PK' ? 'fill-accent font-semibold' : 'fill-clause-from font-semibold'}>{c.key}</tspan>}
              </text>
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
}
