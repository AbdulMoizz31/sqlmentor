import type {
  Challenge,
  ChallengeDetail,
  CheckResult,
  Exercise,
  ExerciseInput,
  ExerciseSummary,
  Progress,
  QueryResult,
} from '@/types';
import { api } from './client';

export const getProgress = () => api<Progress>('/progress');

export const listChallenges = () => api<Challenge[]>('/challenges');
export const getChallenge = (id: string) => api<ChallengeDetail>(`/challenges/${encodeURIComponent(id)}`);
export const tryAnswer = (id: number, sql: string) =>
  api<QueryResult>(`/challenges/${id}/run`, { method: 'POST', body: { sql } });
export const checkAnswer = (id: number, sql: string, hintsUsed: number) =>
  api<CheckResult>(`/challenges/${id}/check`, { method: 'POST', body: { sql, hints_used: hintsUsed } });

// Admins only. The backend refuses everyone else.
export const listExercises = () => api<ExerciseSummary[]>('/admin/exercises');
export const getExercise = (id: string) => api<Exercise>(`/admin/exercises/${encodeURIComponent(id)}`);
export const createExercise = (body: ExerciseInput) => api<Exercise>('/admin/exercises', { method: 'POST', body });
export const updateExercise = (id: number, body: ExerciseInput) =>
  api<Exercise>(`/admin/exercises/${id}`, { method: 'PUT', body });
export const deleteExercise = (id: number) => api<void>(`/admin/exercises/${id}`, { method: 'DELETE' });
export const testAnswer = (sampleName: string, sql: string) =>
  api<QueryResult>('/admin/exercises/test', { method: 'POST', body: { sample_name: sampleName, sql } });
