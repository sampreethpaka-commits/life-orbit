import { create } from 'zustand';
import { OrbitState, WellnessMetrics, OrbitBody } from '@/types';
import { LifeEngine } from '@/lib/life-engine';

interface OrbitStore {
  orbitState: OrbitState | null;
  orbitBodies: OrbitBody[];
  isAnimating: boolean;
  lastUpdateTime: number;
  
  // Actions
  updateOrbit: (metrics: WellnessMetrics, checkIns: any[]) => void;
  startAnimation: () => void;
  stopAnimation: () => void;
  setOrbitState: (state: OrbitState) => void;
  setOrbitBodies: (bodies: OrbitBody[]) => void;
}

const createInitialOrbitState = (): OrbitState => ({
  rotation: 0,
  particles: [],
  instability: 0,
  glowIntensity: 50,
  speed: 1.0,
  colors: {
    primary: '#7C9DFF',
    secondary: '#A78BFA',
    accent: '#F9A8D4',
  },
  emotionalState: 'balanced',
});

export const useOrbitStore = create<OrbitStore>((set) => ({
  orbitState: createInitialOrbitState(),
  orbitBodies: [],
  isAnimating: true,
  lastUpdateTime: Date.now(),

  updateOrbit: (metrics: WellnessMetrics, checkIns: any[]) => {
    const newOrbitState = LifeEngine.calculateOrbitState(metrics, checkIns);
    const newOrbitBodies = LifeEngine.calculateOrbitBodies(metrics, checkIns);
    set({
      orbitState: newOrbitState,
      orbitBodies: newOrbitBodies,
      lastUpdateTime: Date.now(),
    });
  },

  startAnimation: () => set({ isAnimating: true }),
  stopAnimation: () => set({ isAnimating: false }),
  setOrbitState: (state: OrbitState) => set({ orbitState: state }),
  setOrbitBodies: (bodies: OrbitBody[]) => set({ orbitBodies: bodies }),
}));
