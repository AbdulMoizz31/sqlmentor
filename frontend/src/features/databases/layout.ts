// Places tables in columns, so that every foreign key points to a table further left.
import type { Table } from '@/types';

export const BOX_WIDTH = 207;
const FIRST_X = 36;
const COLUMN_STEP = 296;
const GAP = COLUMN_STEP - BOX_WIDTH;
const TOP = 23;
const MARGIN_BOTTOM = 18;
const LANE = 26;
const PORT_SPREAD = 60;

export interface Box {
  table: Table;
  x: number;
  y: number;
  height: number;
}

interface Label {
  x: number;
  y: number;
  text: string;
}

export interface Link {
  /** Has the primary key. */
  parent: string;
  /** Has the foreign key. */
  child: string;
  path: string;
  labels: Label[];
}

export interface Layout {
  boxes: Box[];
  links: Link[];
  /** Tables with a foreign key to themselves. */
  selfLinked: string[];
  width: number;
  height: number;
}

interface Relation {
  parent: number;
  child: number;
  /** Each parent row has one child row at most. */
  single: boolean;
}

function findRelations(tables: Table[]) {
  const indexes = new Map(tables.map((table, i) => [table.name.toLowerCase(), i]));
  const relations: Relation[] = [];
  const selfLinked: string[] = [];
  tables.forEach((table, child) => {
    const keys = table.columns.filter((column) => column.primary_key);
    const seen = new Set<number>();
    for (const column of table.columns) {
      const parent = column.ref_table === null ? undefined : indexes.get(column.ref_table.toLowerCase());
      if (parent === undefined || seen.has(parent)) continue;
      seen.add(parent);
      if (parent === child) selfLinked.push(table.name);
      else relations.push({ parent, child, single: keys.length === 1 && keys[0] === column });
    }
  });
  return { relations, selfLinked };
}

function findColumns(count: number, relations: Relation[]): number[] {
  const depth = new Array<number>(count).fill(0);
  // Stopping after `count` rounds also ends tables that point to each other in a circle.
  for (let round = 1; round < count; round++) {
    for (const { parent, child } of relations) depth[child] = Math.min(count - 1, Math.max(depth[child], depth[parent] + 1));
  }
  // Move tables that point nowhere next to the tables that use them.
  for (let i = 0; i < count; i++) {
    const children = relations.filter((r) => r.parent === i).map((r) => depth[r.child]);
    if (children.length > 0 && !relations.some((r) => r.child === i)) depth[i] = Math.max(0, Math.min(...children) - 1);
  }
  const used = [...new Set(depth)].sort((a, b) => a - b);
  return depth.map((d) => used.indexOf(d));
}

export function layoutTables(tables: Table[]): Layout {
  const { relations, selfLinked } = findRelations(tables);
  const column = findColumns(tables.length, relations);
  const heights = tables.map((table) => Math.max(1, table.columns.length) * 22 + 43);
  const columns = Array.from({ length: Math.max(0, ...column) + 1 }, (_, c) => tables.map((_, i) => i).filter((i) => column[i] === c));

  const gapIn = (members: number[]) => (members.length <= 2 ? 137 : 48);
  const columnHeights = columns.map((members) => members.reduce((sum, i) => sum + heights[i], 0) + gapIn(members) * (members.length - 1));
  const tallest = Math.max(...columnHeights);

  const boxes: Box[] = [];
  columns.forEach((members, c) => {
    let y = TOP + (tallest - columnHeights[c]) / 2;
    for (const i of members) {
      boxes[i] = { table: tables[i], x: FIRST_X + c * COLUMN_STEP, y: Math.floor(y), height: heights[i] };
      y += heights[i] + gapIn(members);
    }
  });
  const middle = (i: number) => Math.floor(boxes[i].y + boxes[i].height / 2);

  // Lines that share a side of a box are spread out, in the order of the boxes they lead to.
  const portOffset = (side: 'parent' | 'child', relation: Relation) => {
    const other = side === 'parent' ? 'child' : 'parent';
    const sharing = relations.filter((r) => r[side] === relation[side]).sort((a, b) => middle(a[other]) - middle(b[other]));
    if (sharing.length === 1) return 0;
    return Math.round(-PORT_SPREAD / 2 + (PORT_SPREAD * sharing.indexOf(relation)) / (sharing.length - 1));
  };

  // Vertical lines in the same gap move apart if they would lie on top of each other.
  const verticals: { x: number; from: number; to: number; parent: number }[] = [];
  const placeVertical = (centre: number, y1: number, y2: number, parent: number) => {
    const [from, to] = y1 < y2 ? [y1, y2] : [y2, y1];
    const free = (x: number) => !verticals.some((v) => v.x === x && v.parent !== parent && v.from <= to && from <= v.to);
    const x = [0, -10, -20, 10].map((shift) => centre + shift).find(free) ?? centre;
    verticals.push({ x, from, to, parent });
    return x;
  };

  let lanes = 0;
  const links = relations.map((relation): Link => {
    const { parent, child, single } = relation;
    const from = { x: boxes[parent].x + BOX_WIDTH + 1, y: middle(parent) + portOffset('parent', relation) };
    const to = { x: boxes[child].x, y: middle(child) + portOffset('child', relation) };
    const firstGap = from.x + GAP / 2 - 0.5;
    const lastGap = to.x - GAP / 2 + 0.5;

    let path: string;
    let turnFrom = to.y;
    let turnTo = from.y;
    if (column[child] === column[parent] + 1) {
      path = from.y === to.y ? `M${from.x} ${from.y}H${to.x}` : `M${from.x} ${from.y}H${placeVertical(firstGap, from.y, to.y, parent)}V${to.y}H${to.x}`;
    } else {
      // Go below the boxes in between.
      const lane = TOP + tallest + LANE * ++lanes;
      turnFrom = lane;
      turnTo = lane;
      path = `M${from.x} ${from.y}H${placeVertical(firstGap, from.y, lane, parent)}V${lane}H${placeVertical(lastGap, lane, to.y, parent)}V${to.y}H${to.x}`;
    }

    // Labels sit on the outer side of the line, away from where it turns.
    const beside = (y: number, offset: number, turn: number) => ((offset || (y <= turn ? -1 : 1)) < 0 ? y - 8 : y + 20);
    return {
      parent: tables[parent].name,
      child: tables[child].name,
      path,
      labels: [
        { x: from.x + 8, y: beside(from.y, portOffset('parent', relation), turnFrom), text: 'one' },
        { x: to.x - 38, y: beside(to.y, portOffset('child', relation), turnTo), text: single ? 'one' : 'many' },
      ],
    };
  });

  return {
    boxes,
    links,
    selfLinked,
    width: columns.length * COLUMN_STEP + 8,
    height: TOP + tallest + LANE * lanes + MARGIN_BOTTOM,
  };
}
