export type Clause = 'from' | 'where' | 'group' | 'having' | 'select' | 'order';

export const CLAUSE_TEXT: Record<Clause, string> = {
  from: 'text-clause-from',
  where: 'text-clause-where',
  group: 'text-clause-group',
  having: 'text-clause-having',
  select: 'text-clause-select',
  order: 'text-clause-order',
};

const KEYWORDS: [RegExp, Clause][] = [
  [/^(SELECT|UPDATE|SET|INSERT\s+INTO|VALUES|DELETE)$/i, 'select'],
  [/^(FROM|((LEFT|INNER|CROSS)\s+)?JOIN|ON)$/i, 'from'],
  [/^WHERE$/i, 'where'],
  [/^GROUP\s+BY$/i, 'group'],
  [/^HAVING$/i, 'having'],
  [/^ORDER\s+BY$/i, 'order'],
];

// Strings and comments come first, so keywords inside them stay plain.
const TOKENS =
  /('(?:[^']|'')*'?|--.*|\b(?:SELECT|UPDATE|SET|INSERT\s+INTO|VALUES|DELETE|FROM|(?:(?:LEFT|INNER|CROSS)\s+)?JOIN|ON|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY)\b)/i;

export function highlightSql(line: string): { text: string; clause?: Clause }[] {
  return line
    .split(TOKENS)
    .filter(Boolean)
    .map((text) => ({ text, clause: KEYWORDS.find(([pattern]) => pattern.test(text))?.[1] }));
}

/** Lets the mock-up recognise a query whatever its spacing. */
export function sameSql(a: string, b: string): boolean {
  const clean = (sql: string) => sql.replace(/\s+/g, ' ').replace(/;\s*$/, '').trim().toLowerCase();
  return clean(a) === clean(b);
}
