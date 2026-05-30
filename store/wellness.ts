import { create } from 'zustand';
import { DailyCheckIn, WellnessMetrics, AIInsight, JournalEntry } from '@/types';
import { LifeEngine } from '@/lib/life-engine';

interface WellnessStore {
  checkIns: DailyCheckIn[];
  journals: JournalEntry[];
  metrics: WellnessMetrics | null;
  insights: AIInsight[];
  
  // Actions
  addCheckIn: (checkIn: DailyCheckIn) => void;
  addJournal: (entry: JournalEntry) => void;
  updateMetrics: () => void;
  getRecentCheckIns: (days: number) => DailyCheckIn[];
  clearOldData: (daysToKeep: number) => void;
  syncWellnessData: (data: { checkIns: DailyCheckIn[]; journals?: JournalEntry[]; metrics: WellnessMetrics | null; insights: AIInsight[] }) => void;
  addInsight: (insight: AIInsight) => void;
}

export const useWellnessStore = create<WellnessStore>((set, get) => ({
  checkIns: [],
  journals: [],
  metrics: null,
  insights: [],

  syncWellnessData: (data) => {
    set({
      checkIns: data.checkIns,
      journals: data.journals || [],
      metrics: data.metrics,
      insights: data.insights,
    });
  },

  addInsight: (insight) => {
    set((state) => ({
      insights: [insight, ...state.insights],
    }));
  },

  addCheckIn: (checkIn: DailyCheckIn) => {
    set((state) => {
      const updated = [...state.checkIns, checkIn];
      // Auto-update metrics after adding check-in
      const newMetrics = LifeEngine.calculateWellnessMetrics(updated);
      const newInsights = LifeEngine.generateInsights(updated);
      
      return {
        checkIns: updated,
        metrics: newMetrics,
        insights: newInsights,
      };
    });
  },

  addJournal: (entry: JournalEntry) => {
    set((state) => ({
      journals: [...state.journals, entry],
    }));
  },

  updateMetrics: () => {
    set((state) => {
      const newMetrics = LifeEngine.calculateWellnessMetrics(state.checkIns);
      const newInsights = LifeEngine.generateInsights(state.checkIns);
      
      return {
        metrics: newMetrics,
        insights: newInsights,
      };
    });
  },

  getRecentCheckIns: (days: number) => {
    const state = get();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return state.checkIns.filter((checkIn) => checkIn.timestamp >= cutoffDate);
  },

  clearOldData: (daysToKeep: number) => {
    set((state) => {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      
      return {
        checkIns: state.checkIns.filter((c) => c.timestamp >= cutoffDate),
        journals: state.journals.filter((j) => j.timestamp >= cutoffDate),
      };
    });
  },
}));
