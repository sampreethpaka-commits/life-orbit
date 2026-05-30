'use client';

import React, { useEffect, useState, Suspense, useRef, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { useWellnessStore } from '@/store/wellness';
import { useOrbitStore } from '@/store/orbit';
import { useAppStore } from '@/store';
import { LifeEngine } from '@/lib/life-engine';

// Dynamically import Three.js component with SSR disabled
const AdvancedCinematicOrbit3D = dynamic(
  () => import('@/components/AdvancedCinematicOrbit3D').then((mod) => mod.AdvancedCinematicOrbit3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 mb-3 rounded-full border-2 border-[#7C8CFF] border-t-transparent animate-spin" />
          <p className="text-[var(--life-text-secondary)] text-xs font-medium">Initializing your orbit...</p>
        </div>
      </div>
    ),
  }
);

// Category definitions — calibrated color palette
const CATEGORIES = [
  {
    id: 'work',
    label: 'Work',
    color: '#7C8CFF',
    bgColor: 'rgba(124, 140, 255, 0.08)',
    borderColor: 'rgba(124, 140, 255, 0.18)',
    icon: '💼',
    description: 'Cognitive load & focus hours',
    getIndicator: (val: number) => {
      if (val < 1) return { text: 'No activity logged', tone: 'muted' };
      if (val <= 4) return { text: 'Light engagement', tone: 'good' };
      if (val <= 7) return { text: 'Balanced workload', tone: 'good' };
      if (val <= 9) return { text: 'High cognitive load', tone: 'warn' };
      return { text: 'Overloaded — rest needed', tone: 'danger' };
    },
  },
  {
    id: 'sleep',
    label: 'Sleep & Recovery',
    color: '#C8B6FF',
    bgColor: 'rgba(200, 182, 255, 0.08)',
    borderColor: 'rgba(200, 182, 255, 0.18)',
    icon: '😴',
    description: 'Rest quality & restoration',
    getIndicator: (val: number) => {
      if (val < 1) return { text: 'No rest logged', tone: 'muted' };
      if (val < 6) return { text: 'Needs attention', tone: 'danger' };
      if (val <= 7) return { text: 'Moderate recovery', tone: 'warn' };
      if (val <= 8.5) return { text: 'Well rested', tone: 'good' };
      return { text: 'Deep recovery phase', tone: 'good' };
    },
  },
  {
    id: 'mental',
    label: 'Mental Peace',
    color: '#B8D8C0',
    bgColor: 'rgba(184, 216, 192, 0.08)',
    borderColor: 'rgba(184, 216, 192, 0.18)',
    icon: '🧘',
    description: 'Mindfulness & inner calm',
    getIndicator: (val: number) => {
      if (val < 0.5) return { text: 'No calm time', tone: 'danger' };
      if (val < 1) return { text: 'Minimal restoration', tone: 'warn' };
      if (val <= 2) return { text: 'Grounded presence', tone: 'good' };
      return { text: 'Deeply centered', tone: 'good' };
    },
  },
  {
    id: 'exercise',
    label: 'Physical Activity',
    color: '#FFC6B8',
    bgColor: 'rgba(255, 198, 184, 0.08)',
    borderColor: 'rgba(255, 198, 184, 0.18)',
    icon: '🏃',
    description: 'Movement & physical energy',
    getIndicator: (val: number) => {
      if (val < 0.5) return { text: 'Body needs movement', tone: 'danger' };
      if (val < 1) return { text: 'Light activity', tone: 'warn' };
      if (val <= 2) return { text: 'Active & energized', tone: 'good' };
      return { text: 'High physical output', tone: 'good' };
    },
  },
  {
    id: 'family',
    label: 'Family',
    color: '#FFD98E',
    bgColor: 'rgba(255, 217, 142, 0.08)',
    borderColor: 'rgba(255, 217, 142, 0.18)',
    icon: '👨‍👩‍👧',
    description: 'Connection & belonging',
    getIndicator: (val: number) => {
      if (val < 0.5) return { text: 'Disconnected recently', tone: 'danger' };
      if (val < 1) return { text: 'Minimal connection', tone: 'warn' };
      if (val <= 3) return { text: 'Connected & present', tone: 'good' };
      return { text: 'Deeply connected', tone: 'good' };
    },
  },
  {
    id: 'friends',
    label: 'Social Life',
    color: '#A7D8FF',
    bgColor: 'rgba(167, 216, 255, 0.08)',
    borderColor: 'rgba(167, 216, 255, 0.18)',
    icon: '👥',
    description: 'Friendship & social nourishment',
    getIndicator: (val: number) => {
      if (val < 0.5) return { text: 'Socially isolated', tone: 'danger' };
      if (val < 1) return { text: 'Low social energy', tone: 'warn' };
      if (val <= 3) return { text: 'Socially balanced', tone: 'good' };
      return { text: 'Vibrant social life', tone: 'good' };
    },
  },
];

// Tone color mapping
const TONE_COLORS: Record<string, string> = {
  good: '#B8D8C0',
  warn: '#FFD98E',
  danger: '#FFC6B8',
  muted: '#AEAEB2',
};

const TONE_TEXT_COLORS: Record<string, string> = {
  good: '#3D7A54',
  warn: '#9A6B00',
  danger: '#C05030',
  muted: '#8E8E93',
};

// AI emotional summaries keyed to wellness score ranges
function getEmotionalSummary(
  checkInsCount: number,
  timeValues: Record<string, number>
): string {
  if (checkInsCount === 0) {
    return 'Your orbit is waiting for its first signal.';
  }
  const totalWork = timeValues.work || 0;
  const totalSleep = timeValues.sleep || 0;
  const socialTime = (timeValues.friends || 0) + (timeValues.family || 0);
  const mentalTime = timeValues.mental || 0;

  if (totalWork > 9 && totalSleep < 6) {
    return 'You\'ve been mentally overloaded lately. Recovery is critical.';
  }
  if (totalSleep >= 7.5 && socialTime >= 2) {
    return 'Your emotional balance feels healthy and grounded this week.';
  }
  if (totalWork > 8 && socialTime < 1) {
    return 'High work intensity is pulling at your social balance.';
  }
  if (totalSleep < 6) {
    return 'Rest has been elusive lately — your recovery needs attention.';
  }
  if (mentalTime >= 1.5) {
    return 'You\'re carving out space for mental peace. That matters.';
  }
  if (socialTime >= 3) {
    return 'Your social connections are thriving and supporting you.';
  }
  return 'Your orbit is active — adjusting and finding balance.';
}

export default function LifeOrbitPage() {
  const checkIns = useWellnessStore((state) => state.checkIns);
  const setOrbitState = useOrbitStore((state) => state.setOrbitState);
  const setOrbitBodies = useOrbitStore((state) => state.setOrbitBodies);
  const { toggleSidebar, user } = useAppStore();
  const [mounted, setMounted] = useState(false);
  const [timeValues, setTimeValues] = useState<Record<string, number>>({
    work: 0,
    exercise: 0,
    family: 0,
    friends: 0,
    mental: 0,
    sleep: 0,
  });
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevOrbitStateRef = useRef<string>('');
  const prevOrbitBodiesRef = useRef<string>('');

  // Derived values
  const hasCheckIns = checkIns.length > 0;
  const totalAllocated = Object.values(timeValues).reduce((a, b) => a + b, 0);
  const emotionalSummary = useMemo(
    () => getEmotionalSummary(checkIns.length, timeValues),
    [checkIns.length, timeValues]
  );

  // User first name
  const firstName = user?.name?.split(' ')[0] || 'You';

  // Mount guard
  useEffect(() => {
    setMounted(true);
  }, []);

  // Scroll progress for 3D camera
  useEffect(() => {
    const handleScroll = () => {
      const scrollable = scrollContainerRef.current;
      if (scrollable) {
        const maxScroll = scrollable.scrollHeight - scrollable.clientHeight;
        const scrollPercent = maxScroll > 0 ? scrollable.scrollTop / maxScroll : 0;
        if (typeof window !== 'undefined') {
          (window as any).__orbitScrollProgress = scrollPercent;
        }
      }
    };
    const el = scrollContainerRef.current;
    el?.addEventListener('scroll', handleScroll);
    return () => el?.removeEventListener('scroll', handleScroll);
  }, [mounted]);

  // Sync orbit state with time values
  useEffect(() => {
    if (!mounted || checkIns.length === 0) return;
    const totalTime = Object.values(timeValues).reduce((a, b) => a + b, 0);
    const workRatio = timeValues.work / (totalTime || 1);
    const sleepRatio = timeValues.sleep / (totalTime || 1);
    const balanceRatio = (timeValues.family + timeValues.friends + timeValues.mental) / (totalTime || 1);

    const mockCheckIn = {
      id: 'current',
      userId: user?.id || 'current-user',
      date: new Date(),
      timestamp: new Date(),
      mood: 6 + balanceRatio * 3,
      energy: 6 - workRatio * 2 + sleepRatio * 1.5,
      focus: 0,
      stress: 7 - balanceRatio * 2,
      sleep: timeValues.sleep,
      exercise: timeValues.exercise * 60,
      nutrition: 6,
      socialConnection: (timeValues.friends + timeValues.family) * 2,
      workHours: timeValues.work,
      familyTime: timeValues.family,
      friendsTime: timeValues.friends,
      hobbyTime: timeValues.mental,
      journalEntry: '',
    };

    try {
      const newMetrics = LifeEngine.calculateWellnessMetrics([mockCheckIn]);
      const newOrbitState = LifeEngine.calculateOrbitState(newMetrics, [mockCheckIn]);
      const newOrbitBodies = LifeEngine.calculateOrbitBodies(newMetrics, [mockCheckIn]);
      const orbitStateStr = JSON.stringify({
        instability: newOrbitState.instability,
        glowIntensity: newOrbitState.glowIntensity,
        speed: newOrbitState.speed,
        emotionalState: newOrbitState.emotionalState,
      });
      const orbitBodiesStr = JSON.stringify(
        newOrbitBodies.map((b) => ({ id: b.id, currentValue: b.currentValue, glow: b.glow }))
      );
      if (orbitStateStr !== prevOrbitStateRef.current) {
        prevOrbitStateRef.current = orbitStateStr;
        setOrbitState(newOrbitState);
      }
      if (orbitBodiesStr !== prevOrbitBodiesRef.current) {
        prevOrbitBodiesRef.current = orbitBodiesStr;
        setOrbitBodies(newOrbitBodies);
      }
    } catch (error) {
      console.error('[Orbit] Error calculating orbit state:', error);
    }
  }, [mounted, timeValues, setOrbitState, setOrbitBodies, checkIns]);

  // Sync with actual wellness data on mount
  useEffect(() => {
    if (!mounted) return;
    if (checkIns.length > 0) {
      try {
        const latestCheckIn = checkIns[checkIns.length - 1];
        setTimeValues({
          work: latestCheckIn.workHours || 8,
          exercise: (latestCheckIn.exercise || 0) / 60,
          family: latestCheckIn.familyTime || 2,
          friends: latestCheckIn.friendsTime || 1.5,
          mental: latestCheckIn.hobbyTime || 0.5,
          sleep: latestCheckIn.sleep || 7,
        });
      } catch (error) {
        console.error('[Orbit] Error syncing wellness data:', error);
      }
    }
  }, [mounted, checkIns]);

  if (!mounted) return null;

  return (
    <div
      ref={containerRef}
      className="w-full h-full bg-[var(--life-bg-primary)] overflow-hidden flex flex-col relative"
    >
      {/* Mobile hamburger */}
      <div className="absolute top-4 left-4 z-50 md:hidden">
        <button
          onClick={toggleSidebar}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-white/80 border border-black/[0.06] backdrop-blur-md shadow-sm active:scale-95 transition-all"
          aria-label="Open Sidebar"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" x2="20" y1="12" y2="12" />
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="4" x2="20" y1="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* ============================================================
          SCROLLABLE CONTENT
      ============================================================ */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">

        {/* ── SECTION 1: TOP GREETING ── */}
        <div className="max-w-5xl mx-auto px-6 pt-8 pb-0">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            {/* Left: greeting + AI summary */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--life-text-muted)] mb-1">
                Life Orbit
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--life-text-primary)] leading-tight">
                {firstName}'s Emotional Universe
              </h1>
              {/* AI emotional summary pill */}
              <motion.div
                key={emotionalSummary}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.4 }}
                className="inline-flex items-center gap-2 mt-2.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C8CFF] animate-pulse shrink-0" />
                <span className="text-sm text-[var(--life-text-secondary)] font-medium italic">
                  "{emotionalSummary}"
                </span>
              </motion.div>
            </div>

            {/* Right: quick stats pill */}
            {hasCheckIns && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="flex items-center gap-3 px-4 py-2.5 bg-white rounded-2xl border border-[var(--life-border)] shadow-sm"
              >
                <div className="text-center">
                  <p className="text-[10px] font-bold uppercase text-[var(--life-text-muted)]">Allocated</p>
                  <p className="text-sm font-bold text-[var(--life-text-primary)]">
                    {totalAllocated.toFixed(1)}h
                  </p>
                </div>
                <div className="w-px h-6 bg-[var(--life-border)]" />
                <div className="text-center">
                  <p className="text-[10px] font-bold uppercase text-[var(--life-text-muted)]">Check-ins</p>
                  <p className="text-sm font-bold text-[var(--life-text-primary)]">{checkIns.length}</p>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* ── SECTION 2: HERO ORBIT CONTAINER ── */}
        <div className="max-w-5xl mx-auto px-6 pt-5 pb-0">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="relative rounded-3xl overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F5 60%, #F1F0F8 100%)',
              border: '1px solid rgba(124, 140, 255, 0.12)',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02), 0 8px 32px rgba(124, 140, 255, 0.06), 0 24px 64px rgba(0,0,0,0.04)',
            }}
          >
            {/* Subtle inner top glow */}
            <div
              className="absolute inset-x-0 top-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(200,182,255,0.4), transparent)' }}
            />
            {/* Ambient lavender orb — top-right */}
            <div
              className="absolute -top-16 -right-16 w-64 h-64 rounded-full pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(200,182,255,0.12) 0%, transparent 70%)',
                filter: 'blur(20px)',
              }}
            />
            {/* Ambient blue orb — bottom-left */}
            <div
              className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full pointer-events-none"
              style={{
                background: 'radial-gradient(circle, rgba(124,140,255,0.08) 0%, transparent 70%)',
                filter: 'blur(16px)',
              }}
            />

            {/* 3D Orbit Canvas — taller on desktop */}
            <div className="relative h-[54vh] min-h-[360px] max-h-[520px] w-full">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center w-10 h-10 mb-3 rounded-full border-2 border-[#7C8CFF] border-t-transparent animate-spin" />
                      <p className="text-[var(--life-text-secondary)] text-xs">Calibrating emotional orbit...</p>
                    </div>
                  </div>
                }
              >
                <AdvancedCinematicOrbit3D
                  hideControls={false}
                  autoRotate={true}
                  cameraDistance={20}
                  hoveredCategory={hoveredCategory}
                  onHoverCategoryChange={setHoveredCategory}
                />
              </Suspense>

              {/* Empty state overlay */}
              {!hasCheckIns && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="absolute inset-0 flex flex-col items-center justify-center z-40"
                  style={{ background: 'rgba(247,247,245,0.6)', backdropFilter: 'blur(6px)' }}
                >
                  <div
                    className="bg-white/95 rounded-2xl p-7 max-w-xs mx-auto text-center"
                    style={{
                      border: '1px solid rgba(124,140,255,0.15)',
                      boxShadow: '0 8px 32px rgba(124,140,255,0.08)',
                    }}
                  >
                    <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center"
                      style={{ background: 'rgba(124,140,255,0.08)', border: '1px solid rgba(124,140,255,0.15)' }}>
                      <span className="text-xl">🌑</span>
                    </div>
                    <h3 className="text-base font-bold text-[var(--life-text-primary)] mb-1.5">
                      No active orbit
                    </h3>
                    <p className="text-xs text-[var(--life-text-secondary)] mb-5 leading-relaxed">
                      Complete your first daily check-in to activate your emotional solar system.
                    </p>
                    <Link
                      href="/dashboard/check-in"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-bold transition-all active:scale-[0.97]"
                      style={{ background: '#7C8CFF', boxShadow: '0 4px 14px rgba(124,140,255,0.25)' }}
                    >
                      Log First Check-In →
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Bottom bar inside hero panel */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{
                borderTop: '1px solid rgba(124,140,255,0.08)',
                background: 'rgba(255,255,255,0.5)',
              }}
            >
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: hasCheckIns ? '#B8D8C0' : '#AEAEB2' }} />
                <span className="text-[11px] font-semibold text-[var(--life-text-tertiary)]">
                  {hasCheckIns ? 'Live orbit active' : 'Orbit dormant — awaiting first check-in'}
                </span>
              </div>
              {hasCheckIns && (
                <Link
                  href="/dashboard/check-in"
                  className="text-[11px] font-bold text-[#7C8CFF] hover:text-[#6B7BEE] transition-colors"
                >
                  Update today →
                </Link>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── SECTION 3: LIFE BALANCE CARDS ── */}
        <div className="max-w-5xl mx-auto px-6 pt-8 pb-10">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.4 }}
            className="flex items-end justify-between mb-5"
          >
            <div>
              <h2 className="text-base font-bold text-[var(--life-text-primary)]">Life Balance</h2>
              <p className="text-xs text-[var(--life-text-tertiary)] mt-0.5">
                {hasCheckIns
                  ? `Adjust time allocation — orbit responds in real-time · ${totalAllocated.toFixed(1)}h / 24.0h`
                  : 'Log a check-in to unlock real-time orbit adjustment'}
              </p>
            </div>
            {!hasCheckIns && (
              <Link
                href="/dashboard/check-in"
                className="text-xs font-bold px-4 py-2 rounded-xl text-white transition-all active:scale-95"
                style={{ background: '#7C8CFF', boxShadow: '0 4px 14px rgba(124,140,255,0.2)' }}
              >
                Start Check-In
              </Link>
            )}
          </motion.div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CATEGORIES.map((category, idx) => {
              const val = timeValues[category.id];
              const indicator = category.getIndicator(val);
              const isHovered = hoveredCategory === category.id;
              const toneColor = TONE_COLORS[indicator.tone];
              const toneTxt = TONE_TEXT_COLORS[indicator.tone];

              return (
                <motion.div
                  key={category.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + idx * 0.06, duration: 0.4 }}
                  onMouseEnter={() => setHoveredCategory(category.id)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  className="relative group cursor-default"
                >
                  <motion.div
                    animate={{
                      boxShadow: isHovered
                        ? `0 8px 32px ${category.color}20, 0 2px 8px rgba(0,0,0,0.04)`
                        : '0 1px 4px rgba(0,0,0,0.03), 0 4px 16px rgba(0,0,0,0.03)',
                      borderColor: isHovered ? category.borderColor : 'rgba(0,0,0,0.06)',
                    }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col p-5 rounded-2xl bg-white"
                    style={{
                      border: '1px solid rgba(0,0,0,0.06)',
                    }}
                  >
                    {/* Card header */}
                    <div className="flex items-center gap-3 mb-4">
                      <motion.div
                        animate={{ scale: isHovered ? 1.08 : 1 }}
                        transition={{ duration: 0.2 }}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                        style={{ background: category.bgColor, border: `1px solid ${category.borderColor}` }}
                      >
                        {category.icon}
                      </motion.div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--life-text-primary)] leading-tight">
                          {category.label}
                        </h3>
                        <p className="text-[11px] text-[var(--life-text-muted)] mt-0.5 truncate">
                          {category.description}
                        </p>
                      </div>
                    </div>

                    {/* Time value */}
                    <div className="flex items-baseline gap-1.5 mb-3">
                      <span className="text-2xl font-bold text-[var(--life-text-primary)]">
                        {hasCheckIns ? val.toFixed(1) : '—'}
                      </span>
                      <span className="text-xs text-[var(--life-text-muted)] font-medium">hours</span>
                    </div>

                    {/* Slider */}
                    <div className="mb-4 flex-1">
                      <input
                        type="range"
                        min="0"
                        max="12"
                        step="0.5"
                        value={val}
                        disabled={!hasCheckIns}
                        onChange={(e) => {
                          const newVal = parseFloat(e.target.value);
                          const otherSum = Object.entries(timeValues)
                            .filter(([k]) => k !== category.id)
                            .reduce((sum, [, v]) => sum + v, 0);
                          setTimeValues({
                            ...timeValues,
                            [category.id]: otherSum + newVal <= 24 ? newVal : Math.max(0, 24 - otherSum),
                          });
                        }}
                        className={`orbit-slider w-full rounded-full appearance-none focus:outline-none transition-opacity ${
                          !hasCheckIns ? 'opacity-20 pointer-events-none' : 'opacity-100'
                        }`}
                        style={{
                          color: category.color,
                          background: hasCheckIns
                            ? `linear-gradient(to right, ${category.color} ${(val / 12) * 100}%, rgba(0,0,0,0.07) ${(val / 12) * 100}%)`
                            : 'rgba(0,0,0,0.08)',
                          accentColor: category.color,
                        }}
                      />
                    </div>

                    {/* Emotional indicator */}
                    <div
                      className="flex items-center gap-2 px-3 py-2 rounded-xl"
                      style={{ background: `${toneColor}1A` }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: toneColor }}
                      />
                      <span className="text-[11px] font-semibold" style={{ color: toneTxt }}>
                        {indicator.text}
                      </span>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })}
          </div>

          {/* ── SECTION 4: BOTTOM INSIGHT BAR ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.4 }}
            className="mt-6"
          >
            {!hasCheckIns ? (
              /* Onboarding CTA */
              <div
                className="flex flex-col sm:flex-row items-center justify-between gap-5 p-6 rounded-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(124,140,255,0.04) 0%, rgba(200,182,255,0.04) 100%)',
                  border: '1px solid rgba(124,140,255,0.12)',
                }}
              >
                <div>
                  <h3 className="text-base font-semibold text-[var(--life-text-primary)] mb-1 flex items-center gap-2">
                    <span className="text-[#7C8CFF]">✦</span> Align Your Emotional Orbit
                  </h3>
                  <p className="text-sm text-[var(--life-text-secondary)] leading-relaxed max-w-lg">
                    Your system is silent. Take your first daily check-in to project your life metrics and initialize the 3D orbit visualization.
                  </p>
                </div>
                <Link
                  href="/dashboard/check-in"
                  className="shrink-0 px-6 py-3 rounded-xl text-white text-sm font-bold transition-all active:scale-95 hover:-translate-y-0.5"
                  style={{ background: '#7C8CFF', boxShadow: '0 6px 20px rgba(124,140,255,0.22)' }}
                >
                  Log First Check-In
                </Link>
              </div>
            ) : (
              /* AI insight summary */
              <div
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl"
                style={{
                  background: 'linear-gradient(135deg, rgba(184,216,192,0.06) 0%, rgba(124,140,255,0.04) 100%)',
                  border: '1px solid rgba(184,216,192,0.2)',
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: 'rgba(184,216,192,0.15)', border: '1px solid rgba(184,216,192,0.25)' }}
                  >
                    <span className="text-sm">✦</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--life-text-muted)] mb-1">
                      Orbit Intelligence
                    </p>
                    <p className="text-sm text-[var(--life-text-secondary)] leading-relaxed">
                      {totalAllocated > 16
                        ? 'High engagement across all life categories — your orbit is dense and active. Watch for signs of depletion.'
                        : totalAllocated > 10
                        ? 'Good coverage of your life dimensions. The orbit reflects a moderately active week.'
                        : 'Your allocation leaves meaningful room for balance. Adjust the sliders to see the orbit respond in real-time.'}
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/insights"
                  className="shrink-0 text-xs font-bold px-4 py-2 rounded-xl border transition-all hover:bg-[rgba(124,140,255,0.05)] active:scale-95 whitespace-nowrap"
                  style={{ borderColor: 'rgba(124,140,255,0.2)', color: '#7C8CFF' }}
                >
                  Full Insights →
                </Link>
              </div>
            )}
          </motion.div>

          <div className="h-8" />
        </div>
      </div>
    </div>
  );
}
