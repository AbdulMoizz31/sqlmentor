export type Role = 'student' | 'admin';
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const TOPICS = ['SELECT and WHERE', 'JOIN', 'GROUP BY', 'Subqueries'] as const;
export type Level = (typeof LEVELS)[number];
export type Topic = (typeof TOPICS)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}

export interface Sample {
  name: string;
  description: string;
  tables: string[];
}

export interface Database {
  id: number;
  name: string;
  /** Set for a copy of a sample, which can be reset. */
  sample_name: string | null;
  tables: string[];
  created_at: string;
  updated_at: string;
}

export interface Column {
  name: string;
  type: string;
  primary_key: boolean;
  ref_table: string | null;
  ref_column: string | null;
}

export interface Table {
  name: string;
  columns: Column[];
  row_count: number;
}

/** A value from a practice database. */
export type Cell = string | number | null;

export interface DatabaseContents {
  tables: Table[];
  /** The table whose rows are shown. */
  table: string | null;
  columns: string[];
  rows: Cell[][];
  truncated: boolean;
}

export type RunStatus = 'ok' | 'error' | 'timeout' | 'cancelled';

export interface QueryResult {
  status: RunStatus;
  columns: string[];
  rows: Cell[][];
  truncated: boolean;
  /** Null for a query that only reads. */
  rows_changed: number | null;
  run_ms: number | null;
  error: string | null;
}

export interface JobStatus {
  state: 'waiting' | 'running' | 'finished';
  ahead: number;
}

export interface Run {
  id: number;
  database_id: number | null;
  database_name: string | null;
  /** The name of the saved query with the same SQL, if there is one. */
  name: string | null;
  sql: string;
  status: RunStatus;
  error: string | null;
  row_count: number | null;
  rows_changed: number | null;
  run_ms: number | null;
  created_at: string;
}

export interface SavedQuery {
  id: number;
  database_id: number | null;
  database_name: string | null;
  name: string;
  sql: string;
  created_at: string;
  updated_at: string;
}

export type ChallengeProgress = 'solved' | 'in_progress' | 'not_started';

export interface Challenge {
  id: number;
  title: string;
  level: Level;
  topic: Topic;
  task: string;
  progress: ChallengeProgress;
}

export interface ChallengeDetail extends Challenge {
  sample_name: string;
  hints: string[];
  tables: Table[];
}

export interface CheckResult {
  correct: boolean;
  title: string;
  detail: string;
  result: QueryResult;
}

export interface ExerciseInput {
  title: string;
  level: Level;
  topic: Topic;
  sample_name: string;
  task: string;
  answer_sql: string;
  /** Rows must be in the same order. */
  ordered: boolean;
  hints: string[];
  status: 'draft' | 'published';
}

export interface ExerciseSummary {
  id: number;
  title: string;
  level: Level;
  topic: Topic;
  status: 'draft' | 'published';
  attempts: number;
  right_attempts: number;
}

export type Exercise = ExerciseSummary & ExerciseInput;

export interface Progress {
  correct: number;
  checked: number;
  /** Weakest first. */
  topics: { name: Topic; correct: number; checked: number }[];
  levels: { name: Level; solved: number; total: number }[];
  /** The last six weeks, oldest first. */
  weeks: { start: string; solved: number }[];
}
