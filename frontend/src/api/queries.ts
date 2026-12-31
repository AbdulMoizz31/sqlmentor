import type { JobStatus, QueryResult, Run, SavedQuery } from '@/types';
import { api } from './client';

export interface NewRun {
  job_id: string;
  database_id: number;
  sql: string;
}

export interface RunFilters {
  search: string;
  database: string;
  days: string;
  status: string;
  page: number;
}

export const RUNS_PER_PAGE = 20;

export const runQuery = (body: NewRun) => api<QueryResult>('/runs', { method: 'POST', body });
export const getRun = (id: string) => api<Run>(`/runs/${encodeURIComponent(id)}`);
export const getJob = (id: string) => api<JobStatus>(`/jobs/${id}`);
export const cancelJob = (id: string) => api<void>(`/jobs/${id}/cancel`, { method: 'POST' });

export function listRuns({ search, database, days, status, page }: RunFilters, limit = RUNS_PER_PAGE) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(page * limit) });
  if (search) params.set('search', search);
  if (database) params.set('database_id', database);
  if (days) params.set('days', days);
  if (status) params.set('status', status);
  return api<{ runs: Run[]; total: number }>(`/runs?${params}`);
}

export const listQueries = () => api<SavedQuery[]>('/queries');
export const getQuery = (id: string) => api<SavedQuery>(`/queries/${encodeURIComponent(id)}`);
export const saveQuery = (body: { name: string; database_id: number; sql: string }) =>
  api<SavedQuery>('/queries', { method: 'POST', body });
export const updateQuery = (id: number, body: { name?: string; database_id?: number; sql?: string }) =>
  api<SavedQuery>(`/queries/${id}`, { method: 'PATCH', body });
export const deleteQuery = (id: number) => api<void>(`/queries/${id}`, { method: 'DELETE' });
