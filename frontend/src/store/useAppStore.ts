// TODO phases 3 and 4: replace the mock login and databases with calls in src/api.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Database, User } from '@/types';

interface AppState {
  user: User | null;
  databases: Database[];
  notice: string | null;
  login: (email: string) => User;
  register: (name: string, email: string) => void;
  logout: () => void;
  addSample: (name: string) => void;
  createDatabase: (name: string, tables: string[]) => void;
  /** Tells the user that an action needs the backend, which does not exist yet. */
  notConnected: (action: string) => void;
  clearNotice: () => void;
}

const initialDatabases: Database[] = [
  {
    name: 'campus',
    description: 'Students, courses and grades at a university.',
    tables: ['departments', 'students', 'courses', 'enrollments'],
    isSample: true,
    isMine: true,
  },
  {
    name: 'shop',
    description: 'Orders from a small online store.',
    tables: ['customers', 'products', 'orders', 'order_items', 'payments'],
    isSample: true,
    isMine: false,
  },
  {
    name: 'clinic',
    description: 'Appointments and doctors at a clinic.',
    tables: ['doctors', 'patients', 'appointments', 'rooms'],
    isSample: true,
    isMine: false,
  },
  { name: 'my_library', description: '', tables: ['books', 'loans'], isSample: false, isMine: true },
];

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      user: null,
      databases: initialDatabases,
      notice: null,

      // Mock only: any password works, and an email starting with "admin" opens the admin screens.
      login: (email) => {
        const user: User = email.toLowerCase().startsWith('admin')
          ? { name: 'Admin', email, role: 'admin' }
          : { name: 'Ayesha Khan', email, role: 'student' };
        set({ user });
        return user;
      },
      register: (name, email) => set({ user: { name, email, role: 'student' } }),
      logout: () => set({ user: null, notice: null }),

      addSample: (name) =>
        set((state) => ({
          databases: state.databases.map((db) => (db.name === name ? { ...db, isMine: true } : db)),
        })),
      createDatabase: (name, tables) =>
        set((state) => ({
          databases: [...state.databases, { name, description: '', tables, isSample: false, isMine: true }],
        })),

      notConnected: (action) => set({ notice: `${action} will work once the backend is connected.` }),
      clearNotice: () => set({ notice: null }),
    }),
    {
      name: 'sqlmentor',
      partialize: ({ user, databases }) => ({ user, databases }),
    }
  )
);
