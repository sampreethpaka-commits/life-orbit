import { create } from 'zustand';
import { User, OnboardingState, HealthMetric, Theme, OnboardingProfile } from '@/types';
import { useUserStore } from './user';
import { useUiStore } from './ui';

interface AppState {
  // User (proxied to user store)
  user: User | null;
  setUser: (user: User | null) => void;

  // Onboarding
  onboarding: OnboardingState;
  setOnboardingStep: (step: number) => void;
  completeOnboardingStep: (stepId: string) => void;
  setOnboardingComplete: (complete: boolean) => void;
  saveOnboardingProfile: (profile: OnboardingProfile) => void;

  // Theme (UI Dark/Light)
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleDarkMode: () => void;

  // Health Data
  metrics: HealthMetric[];
  addMetric: (metric: HealthMetric) => void;
  updateMetric: (id: string, metric: Partial<HealthMetric>) => void;
  getMetricsByType: (type: string) => HealthMetric[];

  // UI State (proxied to ui store)
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  notificationsOpen: boolean;
  toggleNotifications: () => void;
}

const ONBOARDING_STEPS = [
  {
    id: 'work-style',
    title: 'Work Style',
    description: 'How do you structure your workday?',
    icon: '💻',
    completed: false,
    order: 1,
  },
  {
    id: 'social-energy',
    title: 'Social Energy',
    description: 'How do you recharge your social battery?',
    icon: '🤝',
    completed: false,
    order: 2,
  },
  {
    id: 'stress-response',
    title: 'Stress Response',
    description: 'How do you react to high-pressure scenarios?',
    icon: '⚡',
    completed: false,
    order: 3,
  },
  {
    id: 'recovery-style',
    title: 'Recovery Style',
    description: 'What is your preferred recovery method?',
    icon: '🧘',
    completed: false,
    order: 4,
  },
  {
    id: 'life-priorities',
    title: 'Life Priorities',
    description: 'Select the areas you wish to prioritize',
    icon: '🎯',
    completed: false,
    order: 5,
  },
];

const getInitialThemeMode = (): 'dark' | 'light' => {
  return 'dark';
};

export const useAppStore = create<AppState>((set, get) => {
  // Sync user state changes from useUserStore
  useUserStore.subscribe((state) => {
    set({ user: state.user });
  });

  // Sync ui state changes from useUiStore
  useUiStore.subscribe((state) => {
    set({
      sidebarOpen: state.sidebarOpen,
      notificationsOpen: state.notificationsOpen,
    });
  });

  return {
    user: useUserStore.getState().user,
    setUser: (user) => {
      useUserStore.getState().setUser(user);
    },

    onboarding: {
      currentStep: 0,
      steps: ONBOARDING_STEPS,
      isComplete: false,
    },

    setOnboardingStep: (step) =>
      set((state) => ({
        onboarding: { ...state.onboarding, currentStep: step },
      })),

    completeOnboardingStep: (stepId) =>
      set((state) => ({
        onboarding: {
          ...state.onboarding,
          steps: state.onboarding.steps.map((s) =>
            s.id === stepId ? { ...s, completed: true } : s
          ),
        },
      })),

    setOnboardingComplete: (complete) =>
      set((state) => ({
        onboarding: { ...state.onboarding, isComplete: complete },
      })),

    saveOnboardingProfile: (profile) => {
      useUserStore.getState().saveOnboardingProfile(profile);
      set((state) => ({
        onboarding: {
          ...state.onboarding,
          profile,
          isComplete: true,
        },
      }));
    },

    theme: {
      mode: getInitialThemeMode(),
      accentColor: '#00ff88',
      primaryColor: '#0a0e27',
    },

    setTheme: (theme) => {
      if (typeof window !== 'undefined') {
        const root = document.documentElement;
        if (theme.mode === 'light') {
          root.classList.remove('dark');
        } else {
          root.classList.add('dark');
        }
        
        // Notify backend of preference change
        const user = get().user;
        if (user) {
          try {
            fetch('/api/preferences', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: user.id,
                theme: theme.mode,
                accentColor: theme.accentColor,
                primaryColor: theme.primaryColor,
              }),
            }).catch(() => {});
          } catch (e) {}
        }
      }
      set({ theme });
    },

    toggleDarkMode: () => {
      const currentMode = get().theme.mode;
      const nextMode = currentMode === 'dark' ? 'light' : 'dark';
      
      if (typeof window !== 'undefined') {
        const root = document.documentElement;
        if (nextMode === 'light') {
          root.classList.remove('dark');
        } else {
          root.classList.add('dark');
        }
        
        // Notify backend of preference change
        const user = get().user;
        if (user) {
          try {
            fetch('/api/preferences', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: user.id,
                theme: nextMode,
                accentColor: get().theme.accentColor,
                primaryColor: get().theme.primaryColor,
              }),
            }).catch(() => {});
          } catch (e) {}
        }
      }

      set((state) => ({
        theme: {
          ...state.theme,
          mode: nextMode,
        },
      }));
    },

    metrics: [],

    addMetric: (metric) =>
      set((state) => ({
        metrics: [...state.metrics, metric],
      })),

    updateMetric: (id, updates) =>
      set((state) => ({
        metrics: state.metrics.map((m) => (m.id === id ? { ...m, ...updates } : m)),
      })),

    getMetricsByType: (type) => {
      const state = get();
      return state.metrics.filter((m) => m.type === type);
    },

    sidebarOpen: useUiStore.getState().sidebarOpen,
    toggleSidebar: () => {
      useUiStore.getState().toggleSidebar();
    },

    notificationsOpen: useUiStore.getState().notificationsOpen,
    toggleNotifications: () => {
      useUiStore.getState().toggleNotifications();
    },
  };
});
