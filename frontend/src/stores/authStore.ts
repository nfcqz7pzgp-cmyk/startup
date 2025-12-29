import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  _id: string;
  email: string;
  name: string;
  onboarding_complete: boolean;
  selected_goals?: string[];
  strictness_level?: string;
  streak_days?: number;
  total_sessions?: number;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => Promise<void>;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setToken: async (token) => {
    if (token) {
      await AsyncStorage.setItem('auth_token', token);
    } else {
      await AsyncStorage.removeItem('auth_token');
    }
    set({ token });
  },
  logout: async () => {
    await AsyncStorage.removeItem('auth_token');
    set({ user: null, token: null });
  },
  initAuth: async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      set({ token, isLoading: false });
    } catch (error) {
      console.error('Init auth error:', error);
      set({ isLoading: false });
    }
  },
}));
