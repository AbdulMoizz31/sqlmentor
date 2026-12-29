import type { Clause } from '@/lib/sql';

export interface TutorStep {
  clause: Clause;
  title: string;
  rows: string;
  text: string;
  lines: number[];
}

export interface TutorAdvice {
  title: string;
  /** Paragraphs shown before the code. */
  before: string[];
  code?: string;
  change?: { before: string; after: string };
  after?: string[];
  action?: { label: string; sql?: string };
}

export interface TutorContent {
  steps?: TutorStep[];
  explain?: TutorAdvice;
  improve?: TutorAdvice;
  plan?: { step: string; text: string }[];
  askExample: string;
}
