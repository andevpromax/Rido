import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  
  setUser: (user) => set({ user, isAuthenticated: true }),
  setToken: (token) => set({ accessToken: token }),
  logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),
}));

// For demo/testing purposes, set a mock user
// In production, this would come from actual login
export const setMockUser = () => {
  useAuthStore.getState().setUser({
    id: 'demo-user-id',
    phone: '+1234567890',
    name: 'Demo Rider',
    role: 'RIDER',
  });
  // You'd need a real token from backend, but for demo without auth we skip it
};
