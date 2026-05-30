import { create } from 'zustand';

interface LoadingState {
  isLoading: boolean;
  progress: number;
  message: string;
}

interface LoadingStore extends LoadingState {
  setLoading: (isLoading: boolean) => void;
  setProgress: (progress: number) => void;
  setMessage: (message: string) => void;
  reset: () => void;
  simulateProgress: () => void;
}

export const useLoadingStore = create<LoadingStore>((set) => ({
  isLoading: false,
  progress: 0,
  message: 'Loading...',

  setLoading: (isLoading: boolean) => set({ isLoading }),
  setProgress: (progress: number) => set({ progress: Math.min(100, Math.max(0, progress)) }),
  setMessage: (message: string) => set({ message }),

  reset: () => set({ isLoading: false, progress: 0, message: 'Loading...' }),

  simulateProgress: () => {
    set((state) => {
      let newProgress = state.progress;
      if (newProgress < 30) newProgress += Math.random() * 10;
      else if (newProgress < 60) newProgress += Math.random() * 5;
      else if (newProgress < 90) newProgress += Math.random() * 2;

      return { progress: Math.min(newProgress, 95) };
    });
  },
}));

/**
 * Performance monitoring utilities
 */
export class PerformanceMonitor {
  static markStart(label: string) {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`${label}-start`);
    }
  }

  static markEnd(label: string) {
    if (typeof window !== 'undefined' && window.performance) {
      window.performance.mark(`${label}-end`);
      try {
        window.performance.measure(label, `${label}-start`, `${label}-end`);
      } catch (error) {
        console.warn(`Could not measure ${label}`);
      }
    }
  }

  static getMetrics(label: string) {
    if (typeof window !== 'undefined' && window.performance) {
      const measure = window.performance.getEntriesByName(label)[0] as PerformanceMeasure;
      return measure ? measure.duration : null;
    }
    return null;
  }

  static logMetrics() {
    if (typeof window !== 'undefined' && window.performance) {
      const metrics = window.performance.getEntriesByType('measure');
      metrics.forEach((m) => {
        console.log(`[Performance] ${m.name}: ${(m as PerformanceMeasure).duration.toFixed(2)}ms`);
      });
    }
  }
}

/**
 * Request debouncing for API calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return function (...args: Parameters<T>) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * Request throttling for continuous updates
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastFunc: NodeJS.Timeout;
  let lastRan: number;

  return function (...args: Parameters<T>) {
    if (!lastRan) {
      func(...args);
      lastRan = Date.now();
    } else {
      clearTimeout(lastFunc);
      lastFunc = setTimeout(() => {
        if (Date.now() - lastRan >= limit) {
          func(...args);
          lastRan = Date.now();
        }
      }, limit - (Date.now() - lastRan));
    }
  };
}
