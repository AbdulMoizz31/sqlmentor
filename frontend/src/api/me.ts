import type { User } from '@/types';
import { api } from './client';

export const getProfile = () => api<User>('/me');
export const updateProfile = (changes: { name: string }) => api<User>('/me', { method: 'PATCH', body: changes });
