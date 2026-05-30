import { create } from 'zustand';
import { User, OnboardingProfile } from '@/types';

interface UserStore {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  saveOnboardingProfile: (profile: OnboardingProfile) => void;
}

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,

  setUser: (user) => {
    set({ user });
  },

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  saveOnboardingProfile: (profile) => {
    set((state) => {
      const updatedUser = state.user
        ? {
            ...state.user,
            onboardingComplete: true,
            onboardingProfile: profile,
          }
        : null;
      
      return { user: updatedUser };
    });
  },
}));

