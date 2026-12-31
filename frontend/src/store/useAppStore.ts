// Only state that belongs to the screen. Data from the backend is kept by TanStack Query.
import { create } from 'zustand';

interface AppState {
  notice: string | null;
  notify: (message: string) => void;
  clearNotice: () => void;
}

export const useAppStore = create<AppState>()((set) => ({
  notice: null,
  notify: (message) => set({ notice: message }),
  clearNotice: () => set({ notice: null }),
}));
