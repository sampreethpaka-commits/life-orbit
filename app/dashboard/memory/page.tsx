'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store';
import { GlassPanel } from '@/components/GlassPanel';
import Link from 'next/link';
import { 
  Sparkles, 
  Clock, 
  Brain, 
  Moon, 
  Activity, 
  Users, 
  Briefcase, 
  Heart, 
  Calendar, 
  ChevronRight, 
  RefreshCw, 
  Play, 
  Pause,
  AlertCircle,
  TrendingUp,
  Smile,
  Zap,
  Info
} from 'lucide-react';

interface OrbitBodyData {
  id: string;
  category: string;
  label: string;
  color: string;
  currentValue: number;
}

interface MemoryRecord {
  id: string;
  user_id: string;
  created_at: string;
  mood: number;
  stress_level: number;
  energy_level: number;
  sleep_hours: number;
  work_hours: number;
  social_hours: number;
  emotional_summary: string;
  orbit_state_json: {
    orbitBodies: OrbitBodyData[];
    overallScore: number;
    syncIndex?: number;
  };
}

interface AIInsights {
  stressPatterns: string;
  emotionalCycles: string;
  burnoutSignals: string;
  recoveryTrends: string;
  socialObservations: string;
  energyFluctuations: string;
}

// 3 days of high-fidelity pre-populated mock data for Preview Mode
const MOCK_MEMORY_RECORDS = (userId: string): MemoryRecord[] => [
  {
    id: 'mock-1',
    user_id: userId,
    created_at: new Date().toISOString(),
    mood: 8,
    stress_level: 3,
    energy_level: 8,
    sleep_hours: 8,
    work_hours: 6.5,
    social_hours: 3.5,
    emotional_summary: 'You felt uplifted with a calm and at peace state and energized physical energy.',
    orbit_state_json: {
      overallScore: 84,
      syncIndex: 88,
      orbitBodies: [
        { id: 'work', category: 'work', label: 'Work', color: '#A7D8FF', currentValue: 72 },
        { id: 'sleep', category: 'sleep', label: 'Sleep & Recovery', color: '#C8B6FF', currentValue: 90 },
        { id: 'mental', category: 'mental', label: 'Mental Peace', color: '#B8D8C0', currentValue: 85 },
        { id: 'exercise', category: 'exercise', label: 'Physical Exercise', color: '#FFC6B8', currentValue: 70 },
        { id: 'family', category: 'family', label: 'Family', color: '#FFD98E', currentValue: 80 },
        { id: 'friends', category: 'friends', label: 'Friends & Social', color: '#C8B6FF', currentValue: 90 }
      ]
    }
  },
  {
    id: 'mock-2',
    user_id: userId,
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    mood: 6,
    stress_level: 6,
    energy_level: 5,
    sleep_hours: 6.5,
    work_hours: 8.5,
    social_hours: 1.5,
    emotional_summary: 'You felt pleasant with a moderately active state and stable physical energy.',
    orbit_state_json: {
      overallScore: 66,
      syncIndex: 68,
      orbitBodies: [
        { id: 'work', category: 'work', label: 'Work', color: '#A7D8FF', currentValue: 85 },
        { id: 'sleep', category: 'sleep', label: 'Sleep & Recovery', color: '#C8B6FF', currentValue: 65 },
        { id: 'mental', category: 'mental', label: 'Mental Peace', color: '#B8D8C0', currentValue: 60 },
        { id: 'exercise', category: 'exercise', label: 'Physical Exercise', color: '#FFC6B8', currentValue: 50 },
        { id: 'family', category: 'family', label: 'Family', color: '#FFD98E', currentValue: 60 },
        { id: 'friends', category: 'friends', label: 'Friends & Social', color: '#C8B6FF', currentValue: 55 }
      ]
    }
  },
  {
    id: 'mock-3',
    user_id: userId,
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    mood: 4,
    stress_level: 8,
    energy_level: 3,
    sleep_hours: 5.0,
    work_hours: 11.0,
    social_hours: 0.5,
    emotional_summary: 'You felt heavy with a highly stressed state and tired physical energy.',
    orbit_state_json: {
      overallScore: 42,
      syncIndex: 44,
      orbitBodies: [
        { id: 'work', category: 'work', label: 'Work', color: '#A7D8FF', currentValue: 100 },
        { id: 'sleep', category: 'sleep', label: 'Sleep & Recovery', color: '#C8B6FF', currentValue: 35 },
        { id: 'mental', category: 'mental', label: 'Mental Peace', color: '#B8D8C0', currentValue: 25 },
        { id: 'exercise', category: 'exercise', label: 'Physical Exercise', color: '#FFC6B8', currentValue: 20 },
        { id: 'family', category: 'family', label: 'Family', color: '#FFD98E', currentValue: 40 },
        { id: 'friends', category: 'friends', label: 'Friends & Social', color: '#C8B6FF', currentValue: 30 }
      ]
    }
  }
];

const MOCK_AI_INSIGHTS: AIInsights = {
  stressPatterns: 'Elevated workload patterns correspond directly with late-evening check-ins. On days when work exceeds 8 hours, stress levels increase by 45%. You exhibit peak stress on mid-week cycles.',
  emotionalCycles: 'Your mood shows a positive upward trajectory on days following 7.5+ hours of sleep. Weekends display higher emotional stability and subjective positivity.',
  burnoutSignals: 'Risk level is moderate. Cumulative sleep deficits logged over consecutive long work days tend to depress next-day physical energy. Action recommended: build in a 1-day focus buffer.',
  recoveryTrends: 'Sleep quality is your primary wellness lever. A sleep duration of 8 hours consistently restores overall energy to 8/10 regardless of the preceding day’s workload.',
  socialObservations: 'Social time acts as an emotional buffer. Connecting with friends and family for at least 2 hours mitigates stress levels even during intense work sprints.',
  energyFluctuations: 'Energy levels fluctuate between a peak of 8/10 and a valley of 3/10. Maintaining consistent hydration and scheduled breaks stabilizes this variability.'
};

export default function MemoryPage() {
  const { user } = useAppStore();

  const [records, setRecords] = useState<MemoryRecord[]>([]);
  const [selectedRecordIndex, setSelectedRecordIndex] = useState<number>(0);
  const [insights, setInsights] = useState<AIInsights | null>(null);
  
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  
  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const playbackTimer = useRef<NodeJS.Timeout | null>(null);

  // Safe client-side mount indicator to prevent hydration mismatches
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handler to manually activate interactive demo mode
  const enableDemoMode = () => {
    if (!user?.id) return;
    setRecords(MOCK_MEMORY_RECORDS(user.id));
    setSelectedRecordIndex(0);
    setIsDemoMode(true);
    setInsights(MOCK_AI_INSIGHTS);
  };

  // Sync data on mount
  useEffect(() => {
    if (!user?.id) return;
    const userId = user.id;

    async function fetchMemoryData() {
      try {
        setIsLoadingHistory(true);
        setError(null);
        
        const response = await fetch(`/api/memory?userId=${userId}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setRecords(data);
            setSelectedRecordIndex(0);
            setIsDemoMode(false);
            
            // Try fetching existing insights if any, or trigger load
            fetchInsights(userId);
          } else {
            // No memory entries exist yet - default to safe empty state
            setRecords([]);
            setSelectedRecordIndex(0);
            setIsDemoMode(false);
            setInsights(null);
          }
        } else {
          // Gracefully default to empty safe state on non-ok API status
          console.warn('[Memory Page Debug] Server returned empty or non-200 response. Falling back to empty safe state.');
          setRecords([]);
          setSelectedRecordIndex(0);
          setIsDemoMode(false);
          setInsights(null);
        }
      } catch (err) {
        console.warn('[Memory Page Debug] Network error fetching memories. Falling back to empty safe state.', err);
        setRecords([]);
        setSelectedRecordIndex(0);
        setIsDemoMode(false);
        setInsights(null);
      } finally {
        setIsLoadingHistory(false);
      }
    }

    fetchMemoryData();
  }, [user]);

  // Fetch or generate AI insights
  const fetchInsights = async (userId: string) => {
    setIsLoadingInsights(true);
    try {
      const response = await fetch('/api/memory/generate-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      if (response.ok) {
        const data = await response.json();
        setInsights(data);
      }
    } catch (err) {
      console.warn('[Memory Page Debug] Failed to fetch insights:', err);
    } finally {
      setIsLoadingInsights(false);
    }
  };

  const handleGenerateInsights = async () => {
    if (isDemoMode) {
      // Refresh mock insights just for animation feedback
      setIsLoadingInsights(true);
      setTimeout(() => {
        setIsLoadingInsights(false);
        setInsights({ ...MOCK_AI_INSIGHTS });
      }, 1000);
      return;
    }
    if (!user?.id) return;
    const userId = user.id;
    setIsLoadingInsights(true);
    setError(null);
    try {
      const response = await fetch('/api/memory/generate-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      if (response.ok) {
        const data = await response.json();
        setInsights(data);
      } else {
        const errData = await response.json().catch(() => ({}));
        setError(errData.error || 'Failed to generate observations.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to connect to AI engine.');
    } finally {
      setIsLoadingInsights(false);
    }
  };



  // Replay loop logic
  useEffect(() => {
    if (isPlaying && records.length > 0) {
      playbackTimer.current = setInterval(() => {
        setSelectedRecordIndex((prevIndex) => {
          // If we reached the end (oldest day), loop back to beginning (newest day)
          if (prevIndex === 0) {
            return records.length - 1;
          }
          return prevIndex - 1;
        });
      }, 1800);
    } else {
      if (playbackTimer.current) {
        clearInterval(playbackTimer.current);
      }
    }

    return () => {
      if (playbackTimer.current) {
        clearInterval(playbackTimer.current);
      }
    };
  }, [isPlaying, records.length]);

  // Reset selectedRecordIndex if it exceeds the new records length
  useEffect(() => {
    if (records.length > 0 && selectedRecordIndex >= records.length) {
      setSelectedRecordIndex(0);
    }
  }, [records, selectedRecordIndex]);

  const activeRecord = useMemo(() => {
    if (records.length === 0) return null;
    return records[selectedRecordIndex] || records[0];
  }, [records, selectedRecordIndex]);

  // Overall statistics
  const stats = useMemo(() => {
    if (records.length === 0) return { mood: 0, stress: 0, energy: 0 };
    const count = records.length;
    const moodSum = records.reduce((acc, r) => acc + r.mood, 0);
    const stressSum = records.reduce((acc, r) => acc + r.stress_level, 0);
    const energySum = records.reduce((acc, r) => acc + r.energy_level, 0);
    return {
      mood: parseFloat((moodSum / count).toFixed(1)),
      stress: parseFloat((stressSum / count).toFixed(1)),
      energy: parseFloat((energySum / count).toFixed(1)),
    };
  }, [records]);

  // Helper to format date
  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' });
  };

  // Concentric Orbit Replay rendering properties
  const center = 150;
  const radii = [35, 55, 75, 95, 115, 135];
  
  const getCategoryDetails = (catId: string) => {
    const mappings: Record<string, { label: string; color: string; icon: string }> = {
      work: { label: 'Work', color: '#A7D8FF', icon: '💼' },
      sleep: { label: 'Sleep', color: '#C8B6FF', icon: '😴' },
      mental: { label: 'Mental', color: '#B8D8C0', icon: '🧘' },
      exercise: { label: 'Exercise', color: '#FFC6B8', icon: '🏃' },
      family: { label: 'Family', color: '#FFD98E', icon: '👨‍👩‍👧' },
      friends: { label: 'Social', color: '#C8B6FF', icon: '👥' },
    };
    return mappings[catId] || { label: catId, color: '#7C8CFF', icon: '✨' };
  };

  const orbitDataNormalized = useMemo(() => {
    if (!activeRecord) return [];
    
    // Check if we have checkin-derived orbit bodies
    const bodies = activeRecord.orbit_state_json?.orbitBodies || [];
    if (bodies.length > 0) {
      return bodies;
    }

    // Direct mapping from table values if state_json doesn't contain bodies
    return [
      { id: 'work', category: 'work', label: 'Work', color: '#A7D8FF', currentValue: (activeRecord.work_hours / 12) * 100 },
      { id: 'sleep', category: 'sleep', label: 'Sleep & Recovery', color: '#C8B6FF', currentValue: (activeRecord.sleep_hours / 8) * 100 },
      { id: 'mental', category: 'mental', label: 'Mental Peace', color: '#B8D8C0', currentValue: activeRecord.mood * 10 },
      { id: 'exercise', category: 'exercise', label: 'Physical Exercise', color: '#FFC6B8', currentValue: 50 }, // fallback
      { id: 'family', category: 'family', label: 'Family', color: '#FFD98E', currentValue: (activeRecord.social_hours / 4) * 100 },
      { id: 'friends', category: 'friends', label: 'Friends & Social', color: '#C8B6FF', currentValue: 50 } // fallback
    ];
  }, [activeRecord]);

  // Loading state or main content wrapper
  return (
    <div className="min-h-screen bg-[var(--life-bg-primary)] px-4 py-8 md:px-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {!mounted || isLoadingHistory || !user ? (
        <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
          <div className="w-10 h-10 border-2 border-[#7C8CFF] border-t-transparent rounded-full animate-spin" />
          <span className="text-secondary text-sm font-medium">Reconstructing emotional timeline...</span>
        </div>
      ) : (
        <>
      {/* 1. Preview Mode Header Notification */}
      {isDemoMode && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between"
        >
          <div className="flex gap-3 items-start sm:items-center">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <Info size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--life-text-primary)]">Preview Mode Active</p>
              <p className="text-xs text-[var(--life-text-secondary)]">
                You need to log at least 2 daily check-ins to build history. Exploring with sample data.
              </p>
            </div>
          </div>
          <Link 
            href="/dashboard/check-in"
            className="text-xs font-semibold px-4 py-2 bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white rounded-xl transition-all shadow-sm flex items-center gap-1 active:scale-95"
          >
            Log Today's Reflection <ChevronRight size={14} />
          </Link>
        </motion.div>
      )}

      {/* 2. Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#7C8CFF]/15 text-[#7C8CFF]">
              <Clock size={20} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#7C8CFF]">Premium Feature</span>
          </div>
          <h1 className="text-4xl font-extrabold text-[var(--life-text-primary)] tracking-tight">Orbit Memory</h1>
          <p className="text-[var(--life-text-secondary)] mt-1">Your emotional patterns remembered and replayed over time.</p>
        </div>

        {/* Stats Summary Pill */}
        {records.length > 0 && (
          <div className="flex gap-6 p-4 bg-white rounded-2xl border border-[var(--life-border)] shadow-sm">
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-muted">Avg Mood</span>
              <p className="text-lg font-bold text-[var(--life-text-primary)] flex items-center justify-center gap-1">
                <Smile size={16} className="text-[#FFD98E]" /> {stats.mood}
              </p>
            </div>
            <div className="w-px bg-[var(--life-border)] h-8 align-middle my-auto" />
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-muted">Avg Stress</span>
              <p className="text-lg font-bold text-[var(--life-text-primary)] flex items-center justify-center gap-1">
                <TrendingUp size={16} className="text-[#FFC6B8]" /> {stats.stress}
              </p>
            </div>
            <div className="w-px bg-[var(--life-border)] h-8 align-middle my-auto" />
            <div className="text-center">
              <span className="text-[10px] uppercase font-bold text-muted">Avg Energy</span>
              <p className="text-lg font-bold text-[var(--life-text-primary)] flex items-center justify-center gap-1">
                <Zap size={16} className="text-[#7C8CFF]" /> {stats.energy}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 3. Main Dashboard Grid */}
      {records.length === 0 && !isDemoMode ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto mt-8"
        >
          <GlassPanel className="p-10 text-center border-[var(--life-border)] bg-white flex flex-col items-center">
            <div className="p-4 rounded-full bg-[#7C8CFF]/10 text-[#7C8CFF] mb-6">
              <Clock size={48} className="animate-pulse" />
            </div>
            <h2 className="text-3xl font-extrabold text-[var(--life-text-primary)] tracking-tight mb-4">
              Begin Your Timeline
            </h2>
            <p className="text-[var(--life-text-secondary)] mb-8 max-w-md mx-auto leading-relaxed">
              Your emotional timeline will begin after your first completed check-in.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full sm:w-auto">
              <Link
                href="/dashboard/check-in"
                className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-3.5 rounded-2xl bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white font-bold shadow-sm hover:shadow active:scale-[0.98] transition-all text-sm"
              >
                Log Today's Reflection
              </Link>
              <button
                onClick={enableDemoMode}
                className="w-full sm:w-auto inline-flex justify-center items-center px-8 py-3.5 rounded-2xl border border-[var(--life-border)] bg-white text-[var(--life-text-primary)] hover:bg-[var(--life-border)]/20 font-bold transition-all text-sm active:scale-[0.98]"
              >
                Explore with Sample Data
              </button>
            </div>
          </GlassPanel>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Timeline & AI Insights */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Section 3.1: Timeline Scrubber */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--life-text-primary)] flex items-center gap-2">
                <Calendar size={18} className="text-[#7C8CFF]" /> Memory Timeline
              </h2>
              <span className="text-xs font-semibold text-secondary">
                Showing {records.length} logs
              </span>
            </div>

            {/* Vertical Cards List */}
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-4 before:bottom-4 before:w-0.5 before:bg-[var(--life-border)]">
              {records.map((record, index) => {
                const isActive = index === selectedRecordIndex;
                const isPositive = record.mood >= 7;
                const isNegative = record.mood <= 4;
                const moodColor = isPositive ? 'bg-emerald-50 text-emerald-700 border-emerald-150' : 
                                  isNegative ? 'bg-rose-50 text-rose-700 border-rose-150' : 
                                  'bg-amber-50 text-amber-700 border-amber-150';

                return (
                  <motion.div 
                    key={record.id}
                    onClick={() => {
                      setSelectedRecordIndex(index);
                      setIsPlaying(false); // Stop playing when user manually selects
                    }}
                    className={`relative p-5 rounded-2xl border cursor-pointer transition-all duration-300 ${
                      isActive 
                        ? 'bg-white shadow-[0_4px_20px_rgba(124,140,255,0.08)] border-[#7C8CFF]/50 scale-[1.01]' 
                        : 'bg-white/70 hover:bg-white border-[var(--life-border)] shadow-sm hover:scale-[1.005]'
                    }`}
                  >
                    {/* Active Bullet Indicator */}
                    <div className={`absolute -left-[23px] top-7 w-2.5 h-2.5 rounded-full border-2 transition-all ${
                      isActive ? 'bg-[#7C8CFF] border-[#7C8CFF] scale-125' : 'bg-white border-[var(--life-text-muted)]'
                    }`} />

                    <div className="flex justify-between items-start gap-4 mb-2">
                      <div>
                        <span className="text-xs font-bold text-muted uppercase tracking-wider block mb-0.5">
                          {formatDateLabel(record.created_at)}
                        </span>
                        <p className="text-xs italic text-[var(--life-text-secondary)] font-medium leading-relaxed">
                          "{record.emotional_summary}"
                        </p>
                      </div>

                      {/* Mood Tag */}
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${moodColor}`}>
                        Mood: {record.mood}/10
                      </span>
                    </div>

                    {/* Micro Metrics Grid */}
                    <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[var(--life-border)] mt-3">
                      <div className="text-center">
                        <span className="text-[9px] uppercase font-bold text-muted block mb-0.5">Sleep</span>
                        <span className="text-xs font-semibold text-[var(--life-text-primary)]">{record.sleep_hours}h</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] uppercase font-bold text-muted block mb-0.5">Work</span>
                        <span className="text-xs font-semibold text-[var(--life-text-primary)]">{record.work_hours}h</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] uppercase font-bold text-muted block mb-0.5">Social</span>
                        <span className="text-xs font-semibold text-[var(--life-text-primary)]">{record.social_hours}h</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] uppercase font-bold text-muted block mb-0.5">Energy</span>
                        <span className="text-xs font-semibold text-[var(--life-text-primary)]">{record.energy_level}/10</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] uppercase font-bold text-muted block mb-0.5">Stress</span>
                        <span className="text-xs font-semibold text-[var(--life-text-primary)]">{record.stress_level}/10</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Section 3.2: AI Observations Grid */}
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--life-text-primary)] flex items-center gap-2">
                <Sparkles size={18} className="text-[#C8B6FF]" /> AI Pattern Observations
              </h2>
              <button 
                onClick={handleGenerateInsights}
                disabled={isLoadingInsights}
                className="px-3.5 py-1.5 rounded-xl border border-[var(--life-border)] bg-white text-xs font-bold text-[var(--life-text-primary)] hover:bg-[var(--life-border)]/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                {isLoadingInsights ? (
                  <>
                    <RefreshCw size={12} className="animate-spin text-[#C8B6FF]" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <RefreshCw size={12} className="text-[#C8B6FF]" />
                    Refresh Analysis
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="p-4 rounded-xl border border-red-500/10 bg-red-500/5 text-red-700 text-xs flex gap-2 items-center">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {isLoadingInsights ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...Array(6)].map((_, i) => (
                    <GlassPanel key={i} className="p-5 h-36 animate-pulse bg-white border-[var(--life-border)]"><div /></GlassPanel>
                  ))}
                </div>
              ) : insights ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                >
                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-[#FFC6B8]" /> Stress Patterns
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.stressPatterns}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <Smile size={14} className="text-[#FFD98E]" /> Emotional Cycles
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.emotionalCycles}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <AlertCircle size={14} className="text-[#FFC6B8]" /> Burnout Signals
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.burnoutSignals}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <Moon size={14} className="text-[#C8B6FF]" /> Recovery Trends
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.recoveryTrends}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <Users size={14} className="text-[#C8B6FF]" /> Social Observations
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.socialObservations}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel className="p-5 bg-white border-[var(--life-border)] flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-2 flex items-center gap-1.5">
                        <Zap size={14} className="text-[#7C8CFF]" /> Energy Fluctuations
                      </h3>
                      <p className="text-xs text-[var(--life-text-secondary)] leading-relaxed">
                        {insights.energyFluctuations}
                      </p>
                    </div>
                  </GlassPanel>
                </motion.div>
              ) : (
                <div className="text-center p-8 bg-white border border-[var(--life-border)] rounded-2xl text-secondary text-xs">
                  Click 'Refresh Analysis' to generate AI memory observations.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Sticky Orbit Replay Detail Panel */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-6">
            
            <GlassPanel className="p-6 bg-white border-[var(--life-border)] shadow-md flex flex-col items-center">
              
              {/* Header inside Panel */}
              <div className="w-full flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-md font-bold text-[var(--life-text-primary)] flex items-center gap-1.5">
                    <Sparkles size={16} className="text-[#7C8CFF]" /> Orbit Replay
                  </h2>
                  <span className="text-[10px] font-bold text-muted uppercase">
                    {activeRecord ? formatDateLabel(activeRecord.created_at) : 'Select a date'}
                  </span>
                </div>

                {/* Play/Pause Button */}
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`p-2 rounded-xl flex items-center justify-center transition-all ${
                    isPlaying 
                      ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' 
                      : 'bg-[#7C8CFF]/10 text-[#7C8CFF] hover:bg-[#7C8CFF]/20'
                  }`}
                  title={isPlaying ? 'Pause Replay' : 'Play Timeline Orbit Loop'}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>

              {/* SVG Concentric Ring Visualizer */}
              <div className="relative w-full aspect-square max-w-[280px] md:max-w-[300px] flex items-center justify-center">
                <svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 300 300"
                  className="overflow-visible"
                >
                  {/* Concentric solid background rings and active arcs */}
                  {orbitDataNormalized.map((node, idx) => {
                    const r = radii[idx];
                    const details = getCategoryDetails(node.id);
                    
                    // Math trigonometry for orbit end-point dot
                    const normalizedVal = node.currentValue / 100;
                    // Start angle is -90 degrees (12 o'clock), sweep angle is value% of 360
                    const sweepAngle = normalizedVal * 360;
                    const angleRad = ((-90 + sweepAngle) * Math.PI) / 180;
                    const dotX = center + r * Math.cos(angleRad);
                    const dotY = center + r * Math.sin(angleRad);

                    return (
                      <g key={`replay-ring-${node.id}`}>
                        {/* Background track circle */}
                        <circle
                          cx={center}
                          cy={center}
                          r={r}
                          fill="none"
                          stroke="rgba(124, 140, 255, 0.05)"
                          strokeWidth="3.5"
                        />

                        {/* Active Arc circle */}
                        <motion.circle
                          cx={center}
                          cy={center}
                          r={r}
                          fill="none"
                          stroke={details.color}
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * r}
                          initial={{ strokeDashoffset: 2 * Math.PI * r }}
                          animate={{ strokeDashoffset: 2 * Math.PI * r * (1 - normalizedVal) }}
                          transition={{ type: 'spring', stiffness: 45, damping: 12 }}
                          transform={`rotate(-90 ${center} ${center})`}
                        />

                        {/* Orbiting dot at arc end */}
                        <motion.circle
                          cx={dotX}
                          cy={dotY}
                          r="4.5"
                          fill={details.color}
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1, cx: dotX, cy: dotY }}
                          transition={{ type: 'spring', stiffness: 45, damping: 12 }}
                          style={{
                            filter: `drop-shadow(0 0 5px ${details.color})`
                          }}
                        />

                        {/* Tiny start point tick at 12 o'clock */}
                        <circle
                          cx={center}
                          cy={center - r}
                          r="1"
                          fill="var(--life-text-muted)"
                          opacity="0.6"
                        />
                      </g>
                    );
                  })}

                  {/* Centered overall balance score dot */}
                  <motion.g
                    animate={{
                      scale: [1, 1.02, 1],
                    }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    style={{ transformOrigin: `${center}px ${center}px` }}
                  >
                    {/* Glowing outer shadow ring */}
                    <circle
                      cx={center}
                      cy={center}
                      r="26"
                      fill="rgba(124, 140, 255, 0.12)"
                      style={{ filter: 'blur(4px)' }}
                    />
                    
                    {/* Center solid core */}
                    <circle
                      cx={center}
                      cy={center}
                      r="22"
                      fill="url(#coreGradient)"
                      style={{
                        filter: 'drop-shadow(0 4px 10px rgba(124, 140, 255, 0.15))'
                      }}
                    />

                    {/* Overall score text */}
                    <text
                      x={center}
                      y={center + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="12"
                      fontWeight="800"
                      letterSpacing="-0.5"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {activeRecord?.orbit_state_json?.overallScore || 0}%
                    </text>
                  </motion.g>

                  {/* Core Gradient Definition */}
                  <defs>
                    <linearGradient id="coreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7C8CFF" />
                      <stop offset="100%" stopColor="#C8B6FF" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* Timeline scrubber slider */}
              <div className="w-full mt-4 space-y-1 px-2">
                <div className="flex justify-between text-[10px] font-bold text-muted uppercase">
                  <span>Oldest Log</span>
                  <span>Newest Log</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={records.length - 1}
                  value={selectedRecordIndex}
                  onChange={(e) => {
                    setSelectedRecordIndex(parseInt(e.target.value));
                    setIsPlaying(false); // Stop loop play on scrub
                  }}
                  className="w-full accent-[#7C8CFF] cursor-pointer h-1.5 rounded-lg bg-[var(--life-border)] focus:outline-none transition-all"
                />
              </div>

              {/* Summary Description Box */}
              <div className="w-full mt-6 p-4 rounded-2xl bg-[var(--life-bg-primary)] border border-[var(--life-border)] text-center">
                <span className="text-[9px] uppercase font-bold text-muted block mb-1">Daily Summary Description</span>
                <p className="text-xs font-semibold text-[var(--life-text-primary)] leading-relaxed">
                  "{activeRecord?.emotional_summary || 'No entry details available.'}"
                </p>
                <div className="mt-2 text-[10px] font-bold text-secondary flex items-center justify-center gap-1">
                  <span>Overall Balance Rating:</span> 
                  <span className="px-1.5 py-0.5 rounded bg-[#7C8CFF]/15 text-[#7C8CFF]">
                    {activeRecord?.orbit_state_json?.overallScore || 0} / 100
                  </span>
                </div>
              </div>

              {/* Detailed metrics comparison progress bars */}
              <div className="w-full mt-6 space-y-3 pt-4 border-t border-[var(--life-border)]">
                <span className="text-[10px] uppercase font-bold text-muted block mb-1 px-1">Dimension Breakdown</span>
                
                {orbitDataNormalized.map((node, idx) => {
                  const details = getCategoryDetails(node.id);
                  return (
                    <div key={`breakdown-${node.id}`} className="flex items-center gap-3">
                      {/* Icon */}
                      <span className="text-base select-none">{details.icon}</span>
                      
                      {/* Progress & Label Container */}
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-[var(--life-text-primary)]">
                          <span>{details.label}</span>
                          <span>{Math.round(node.currentValue)}%</span>
                        </div>
                        {/* Progress Bar Track */}
                        <div className="w-full h-1.5 bg-[var(--life-border)] rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full rounded-full"
                            style={{ backgroundColor: details.color }}
                            initial={{ width: 0 }}
                            animate={{ width: `${node.currentValue}%` }}
                            transition={{ type: 'spring', stiffness: 50, damping: 15 }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </GlassPanel>

          </div>
        </div>

      </div>
      )}
        </>
      )}
    </div>
  );
}
