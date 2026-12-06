import { type AuthContext } from '@/shared';
import { create } from 'zustand';

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthContext | null;
  setUser: (user: AuthContext) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  isAuthenticated: false,
  user: null,
  setUser: (user) => {
    set({ isAuthenticated: true, user });
  },
  clearAuth: () => {
    set({ isAuthenticated: false, user: null });
  },
}));
