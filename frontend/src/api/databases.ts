import type { Database, DatabaseContents, Sample } from '@/types';
import { api } from './client';

export type NewDatabase = { name: string; sample: string } | { name: string; script: string };

export const listSamples = () => api<Sample[]>('/samples');
export const listDatabases = () => api<Database[]>('/databases');
export const getDatabase = (id: string) => api<Database>(`/databases/${encodeURIComponent(id)}`);
export const getContents = (id: string, table: string) =>
  api<DatabaseContents>(`/databases/${encodeURIComponent(id)}/contents?table=${encodeURIComponent(table)}`);
export const createDatabase = (body: NewDatabase) => api<Database>('/databases', { method: 'POST', body });
export const renameDatabase = (id: number, name: string) =>
  api<Database>(`/databases/${id}`, { method: 'PATCH', body: { name } });
export const resetDatabase = (id: number) => api<Database>(`/databases/${id}/reset`, { method: 'POST' });
export const undoChange = (id: number) => api<Database>(`/databases/${id}/undo`, { method: 'POST' });
export const deleteDatabase = (id: number) => api<void>(`/databases/${id}`, { method: 'DELETE' });
