'use client';

import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWellnessStore } from '@/store/wellness';
import { Confetti } from '@/components/Confetti';
import { useOrbitStore } from '@/store/orbit';
import { useAppStore } from '@/store';
import { LifeEngine } from '@/lib/life-engine';
import { DailyCheckIn } from '@/types';

// ─── Slider configuration ───────────────────────────────────────────────────

interface SliderConfig {
  key: string;
  label: string;
  sublabel: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  getColor: (val: number, max: number) => { track: string; glow: string; text: string };
  getLabel: (val: number) => string;
}

const MOOD_COLOR = (val: number) => {
  if (val <= 3) return { track: '#FFC6B8', glow: 'rgba(255,198,184,0.35)', text: '#C05030' };
  if (val <= 6) return { track: '#FFD98E', glow: 'rgba(255,217,142,0.3)', text: '#9A6B00' };
  return { track: '#7C8CFF', glow: 'rgba(124,140,255,0.3)', text: '#4A5FCC' };
};

const ENERGY_COLOR = (val: number) => {
  if (val <= 3) return { track: '#FFC6B8', glow: 'rgba(255,198,184,0.35)', text: '#C05030' };
  if (val <= 6) return { track: '#FFD98E', glow: 'rgba(255,217,142,0.3)', text: '#9A6B00' };
  return { track: '#B8D8C0', glow: 'rgba(184,216,192,0.3)', text: '#3D7A54' };
};

const STRESS_COLOR = (val: number) => {
  if (val <= 3) return { track: '#B8D8C0', glow: 'rgba(184,216,192,0.3)', text: '#3D7A54' };
  if (val <= 6) return { track: '#FFD98E', glow: 'rgba(255,217,142,0.3)', text: '#9A6B00' };
  return { track: '#FFC6B8', glow: 'rgba(255,198,184,0.35)', text: '#C05030' };
};

const NEUTRAL_COLOR = (val: number, max: number) => {
  const ratio = val / max;
  if (ratio < 0.3) return { track: '#A7D8FF', glow: 'rgba(167,216,255,0.25)', text: '#2C7DB0' };
  if (ratio < 0.7) return { track: '#7C8CFF', glow: 'rgba(124,140,255,0.28)', text: '#4A5FCC' };
  return { track: '#C8B6FF', glow: 'rgba(200,182,255,0.3)', text: '#7A5FCC' };
};

const SLEEP_COLOR = (val: number) => {
  if (val < 5) return { track: '#FFC6B8', glow: 'rgba(255,198,184,0.35)', text: '#C05030' };
  if (val < 7) return { track: '#FFD98E', glow: 'rgba(255,217,142,0.3)', text: '#9A6B00' };
  return { track: '#C8B6FF', glow: 'rgba(200,182,255,0.3)', text: '#7A5FCC' };
};

const checkInSections = [
  {
    id: 'wellbeing',
    title: 'Wellbeing',
    icon: '✦',
    description: 'Your emotional baseline today',
    sliders: [
      {
        key: 'mood', label: 'Mood', sublabel: 'How are you feeling emotionally?',
        min: 1, max: 10, step: 1, unit: '',
        getColor: (v: number) => MOOD_COLOR(v),
        getLabel: (v: number) => v <= 3 ? 'Struggling' : v <= 5 ? 'Neutral' : v <= 7 ? 'Good' : 'Thriving',
      },
      {
        key: 'energy', label: 'Energy', sublabel: 'Physical and mental vitality',
        min: 1, max: 10, step: 1, unit: '',
        getColor: (v: number) => ENERGY_COLOR(v),
        getLabel: (v: number) => v <= 3 ? 'Drained' : v <= 5 ? 'Low' : v <= 7 ? 'Active' : 'Energized',
      },
      {
        key: 'stress', label: 'Stress', sublabel: 'Tension and cognitive load',
        min: 1, max: 10, step: 1, unit: '',
        getColor: (v: number) => STRESS_COLOR(v),
        getLabel: (v: number) => v <= 3 ? 'Calm' : v <= 6 ? 'Moderate' : v <= 8 ? 'High' : 'Overloaded',
      },
    ] as SliderConfig[],
  },
  {
    id: 'sleep',
    title: 'Rest & Recovery',
    icon: '😴',
    description: 'How well did you rest last night?',
    sliders: [
      {
        key: 'sleep', label: 'Sleep', sublabel: 'Hours of sleep last night',
        min: 0, max: 12, step: 0.5, unit: 'hrs',
        getColor: (v: number) => SLEEP_COLOR(v),
        getLabel: (v: number) => v < 5 ? 'Sleep debt' : v < 6.5 ? 'Below target' : v <= 8.5 ? 'Well rested' : 'Deep recovery',
      },
    ] as SliderConfig[],
  },
  {
    id: 'physical',
    title: 'Physical Activity',
    icon: '🏃',
    description: 'Movement and nourishment',
    sliders: [
      {
        key: 'exercise', label: 'Exercise', sublabel: 'Minutes of physical activity today',
        min: 0, max: 180, step: 5, unit: 'min',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v === 0 ? 'Rest day' : v < 20 ? 'Light movement' : v < 60 ? 'Active' : 'High output',
      },
      {
        key: 'nutrition', label: 'Nutrition', sublabel: 'Quality of food and hydration',
        min: 1, max: 10, step: 1, unit: '',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v <= 3 ? 'Poor' : v <= 6 ? 'Fair' : v <= 8 ? 'Good' : 'Excellent',
      },
    ] as SliderConfig[],
  },
  {
    id: 'social',
    title: 'Connection',
    icon: '👥',
    description: 'Social bonds and relationships',
    sliders: [
      {
        key: 'socialConnection', label: 'Social energy', sublabel: 'Quality of social interactions',
        min: 1, max: 10, step: 1, unit: '',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v <= 3 ? 'Isolated' : v <= 6 ? 'Moderate' : 'Connected',
      },
      {
        key: 'familyTime', label: 'Family time', sublabel: 'Hours with family',
        min: 0, max: 8, step: 0.5, unit: 'hrs',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v === 0 ? 'None' : v <= 1 ? 'Brief' : v <= 3 ? 'Present' : 'Deeply connected',
      },
      {
        key: 'friendsTime', label: 'Friends time', sublabel: 'Hours with friends',
        min: 0, max: 8, step: 0.5, unit: 'hrs',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v === 0 ? 'None' : v <= 1 ? 'Brief' : v <= 3 ? 'Social' : 'Vibrant',
      },
    ] as SliderConfig[],
  },
  {
    id: 'work',
    title: 'Work & Focus',
    icon: '💼',
    description: 'Professional time and personal pursuits',
    sliders: [
      {
        key: 'workHours', label: 'Work hours', sublabel: 'Hours worked today',
        min: 0, max: 12, step: 0.5, unit: 'hrs',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v === 0 ? 'Off today' : v <= 4 ? 'Light day' : v <= 8 ? 'Full day' : 'Overtime',
      },
      {
        key: 'hobbyTime', label: 'Hobbies & leisure', sublabel: 'Hours on personal interests',
        min: 0, max: 8, step: 0.5, unit: 'hrs',
        getColor: (v: number, max: number) => NEUTRAL_COLOR(v, max),
        getLabel: (v: number) => v === 0 ? 'None' : v <= 1 ? 'Brief' : v <= 3 ? 'Good balance' : 'Deeply engaged',
      },
    ] as SliderConfig[],
  },
];

// ─── Premium Slider Component ────────────────────────────────────────────────

function PremiumSlider({
  config,
  value,
  onChange,
}: {
  config: SliderConfig;
  value: number;
  onChange: (key: string, val: number) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pct = ((value - config.min) / (config.max - config.min)) * 100;
  const colors = config.getColor(value, config.max);
  const label = config.getLabel(value);

  const displayValue = config.step < 1 ? value.toFixed(1) : String(value);

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => { setIsHovered(false); setIsDragging(false); }}
    >
      {/* Label row */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-sm font-semibold text-[var(--life-text-primary)]">{config.label}</span>
          <span className="text-xs text-[var(--life-text-muted)] ml-2">{config.sublabel}</span>
        </div>
        {/* Live value chip */}
        <motion.div
          animate={{
            scale: isDragging ? 1.08 : 1,
            y: isDragging ? -2 : 0,
          }}
          transition={{ type: 'spring', stiffness: 400, damping: 22 }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-colors"
          style={{
            background: `${colors.track}18`,
            border: `1px solid ${colors.track}40`,
            color: colors.text,
          }}
        >
          <span>{displayValue}{config.unit && <span className="ml-0.5 font-medium opacity-70">{config.unit}</span>}</span>
          <motion.span
            key={label}
            initial={{ opacity: 0, x: 4 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[10px] font-medium opacity-75"
          >
            · {label}
          </motion.span>
        </motion.div>
      </div>

      {/* Slider track + input container */}
      <div className="relative h-6 flex items-center" ref={trackRef}>
        {/* Background track */}
        <div
          className="absolute inset-x-0 rounded-full"
          style={{
            height: isDragging ? 7 : isHovered ? 6 : 5,
            background: 'rgba(0,0,0,0.07)',
            transition: 'height 0.15s ease',
          }}
        />
        {/* Filled track */}
        <motion.div
          className="absolute left-0 rounded-full pointer-events-none"
          style={{
            width: `${pct}%`,
            height: isDragging ? 7 : isHovered ? 6 : 5,
            background: `linear-gradient(90deg, ${colors.track}cc, ${colors.track})`,
            boxShadow: isDragging ? `0 0 10px ${colors.glow}` : isHovered ? `0 0 6px ${colors.glow}` : 'none',
            transition: 'height 0.15s ease, box-shadow 0.2s ease',
          }}
          animate={{
            opacity: 1,
          }}
        />

        {/* Thumb indicator dot */}
        <motion.div
          className="absolute pointer-events-none rounded-full bg-white"
          style={{
            left: `calc(${pct}% - ${isDragging ? 11 : 8}px)`,
            width: isDragging ? 22 : 16,
            height: isDragging ? 22 : 16,
            border: `2px solid ${colors.track}`,
            boxShadow: isDragging
              ? `0 2px 12px ${colors.glow}, 0 0 0 4px ${colors.track}20`
              : isHovered
              ? `0 1px 6px ${colors.glow}`
              : '0 1px 4px rgba(0,0,0,0.12)',
            transition: 'width 0.15s ease, height 0.15s ease, left 0.05s ease, box-shadow 0.2s ease',
          }}
        />

        {/* Invisible native range input on top — handles all drag/click logic */}
        <input
          ref={inputRef}
          type="range"
          min={config.min}
          max={config.max}
          step={config.step}
          value={value}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onTouchStart={() => setIsDragging(true)}
          onTouchEnd={() => setIsDragging(false)}
          onChange={(e) => onChange(config.key, parseFloat(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer h-full"
          style={{ zIndex: 10 }}
        />
      </div>

      {/* Min / Max labels */}
      <div className="flex justify-between mt-2">
        <span className="text-[10px] font-medium text-[var(--life-text-muted)]">
          {config.min}{config.unit && <span className="ml-0.5">{config.unit}</span>}
        </span>
        <span className="text-[10px] font-medium text-[var(--life-text-muted)]">
          {config.max}{config.unit && <span className="ml-0.5">{config.unit}</span>}
        </span>
      </div>
    </div>
  );
}

// ─── Quick Stat Card ─────────────────────────────────────────────────────────

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className="relative overflow-hidden rounded-2xl p-4"
      style={{
        background: 'white',
        border: '1px solid rgba(0,0,0,0.06)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03)',
      }}
    >
      <div
        className="absolute top-0 right-0 w-16 h-16 rounded-bl-3xl opacity-[0.07]"
        style={{ background: color }}
      />
      <span className="text-xl block mb-2">{icon}</span>
      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--life-text-muted)] mb-1">{label}</p>
      <motion.p
        key={value}
        initial={{ opacity: 0.6, y: 2 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="text-lg font-bold text-[var(--life-text-primary)]"
      >
        {value}
      </motion.p>
    </motion.div>
  );
}

// ─── Section Card ─────────────────────────────────────────────────────────────

function SectionCard({
  section,
  children,
  idx,
}: {
  section: { id: string; title: string; icon: string; description: string };
  children: React.ReactNode;
  idx: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.07, duration: 0.4 }}
      className="relative rounded-2xl overflow-hidden"
      style={{
        background: 'white',
        border: '1px solid rgba(0,0,0,0.06)',
        boxShadow: '0 1px 4px rgba(0,0,0,0.03), 0 8px 24px rgba(0,0,0,0.04)',
      }}
    >
      {/* Section header */}
      <div
        className="px-6 pt-5 pb-4 flex items-center gap-3"
        style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
          style={{ background: 'rgba(124,140,255,0.07)', border: '1px solid rgba(124,140,255,0.12)' }}
        >
          {section.icon}
        </div>
        <div>
          <h3 className="text-sm font-bold text-[var(--life-text-primary)] leading-none">{section.title}</h3>
          <p className="text-[11px] text-[var(--life-text-muted)] mt-0.5">{section.description}</p>
        </div>
      </div>
      {/* Sliders */}
      <div className="px-6 py-5 space-y-6">{children}</div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CheckInPage() {
  const addCheckIn = useWellnessStore((state) => state.addCheckIn);
  const addInsight = useWellnessStore((state) => state.addInsight);
  const syncWellnessData = useWellnessStore((state) => state.syncWellnessData);
  const checkIns = useWellnessStore((state) => state.checkIns);
  const updateOrbit = useOrbitStore((state) => state.updateOrbit);
  const { user } = useAppStore();

  const [checkInData, setCheckInData] = useState<Partial<DailyCheckIn>>({
    date: new Date(),
    timestamp: new Date(),
    userId: 'current-user',
    mood: 5,
    energy: 5,
    stress: 5,
    sleep: 7,
    exercise: 0,
    nutrition: 5,
    socialConnection: 5,
    workHours: 8,
    familyTime: 1,
    friendsTime: 1,
    hobbyTime: 0.5,
  });

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [journalEntry, setJournalEntry] = useState('');

  const handleSliderChange = useCallback((key: string, value: number) => {
    setCheckInData((prev) => ({ ...prev, [key]: value }));
    setValidationError(null);
  }, []);

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const totalHours =
      (checkInData.sleep || 0) +
      (checkInData.workHours || 0) +
      (checkInData.familyTime || 0) +
      (checkInData.friendsTime || 0) +
      (checkInData.hobbyTime || 0) +
      (checkInData.exercise || 0) / 60;

    if (totalHours > 24) {
      setValidationError(
        `Total time allocation (${totalHours.toFixed(1)}h) exceeds 24 hours. Please adjust sleep, work, or social hours.`
      );
      return;
    }
    setValidationError(null);
    setIsSubmitting(true);

    const newCheckIn: DailyCheckIn = {
      id: `check-in-${Date.now()}`,
      userId: user?.id || 'current-user',
      date: new Date(),
      timestamp: new Date(),
      mood: checkInData.mood || 5,
      energy: checkInData.energy || 5,
      stress: checkInData.stress || 5,
      sleep: checkInData.sleep || 7,
      exercise: checkInData.exercise || 0,
      nutrition: checkInData.nutrition || 5,
      socialConnection: checkInData.socialConnection || 5,
      workHours: checkInData.workHours,
      familyTime: checkInData.familyTime,
      friendsTime: checkInData.friendsTime,
      hobbyTime: checkInData.hobbyTime,
      journalEntry: journalEntry || undefined,
    };

    addCheckIn(newCheckIn);
    setSubmitted(true);

    // Dynamic notifications
    try {
      const { useNotificationStore } = await import('@/store/notification');
      const notifStore = useNotificationStore.getState();
      if (newCheckIn.stress > 7) {
        notifStore.addNotification('High Stress Alert', 'Elevated stress detected. Orbit wobble updated with self-care prompts.', 'warning');
      }
      if (newCheckIn.sleep < 6.0) {
        notifStore.addNotification('Sleep Deficit Alert', `${newCheckIn.sleep}h sleep is below recovery target.`, 'info');
      }
    } catch (_) {}

    // Persist to API
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCheckIn),
      });

      if (res.ok && user?.id) {
        const wellnessRes = await fetch(`/api/wellness?userId=${user.id}`);
        if (wellnessRes.ok) {
          const freshData = await wellnessRes.json();
          syncWellnessData({
            checkIns: [newCheckIn, ...checkIns].slice(0, 30),
            metrics: freshData.metrics,
            insights: freshData.insights || [],
          });
          if (freshData.metrics) {
            updateOrbit(freshData.metrics, [newCheckIn, ...checkIns]);
          }
        }
      }
    } catch (error) {
      console.error('[CheckIn] Failed to persist check-in:', error);
    }

    // Journal analysis
    if (journalEntry?.trim()) {
      try {
        const res = await fetch('/api/journal/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: journalEntry, mood: newCheckIn.mood, userId: user?.id, entryId: newCheckIn.id }),
        });
        if (res.ok) {
          const analysis = await res.json();
          addInsight({
            id: `insight-${Date.now()}`,
            userId: user?.id || 'current-user',
            type: (analysis.sentiment === 'negative' ? 'warning' : 'recommendation') as any,
            category: 'mental' as any,
            title: 'Journal Entry Insight',
            content: analysis.insights,
            actionItem: analysis.recommendations?.[0],
            severity: 'medium' as any,
            timestamp: new Date(),
          });
        }
      } catch (_) {}
    }

    // Update orbit locally
    const localCheckIns = [newCheckIn, ...checkIns];
    updateOrbit(LifeEngine.calculateWellnessMetrics(localCheckIns), localCheckIns);

    setIsSubmitting(false);
    setTimeout(() => setSubmitted(false), 4000);
  };

  const sleepHrs = checkInData.sleep ?? 7;
  const moodVal = checkInData.mood ?? 5;
  const energyVal = checkInData.energy ?? 5;
  const stressVal = checkInData.stress ?? 5;

  // Derive emoji for stat cards
  const getMoodEmoji = (v: number) => v <= 3 ? '😔' : v <= 6 ? '😐' : '😊';
  const getEnergyEmoji = (v: number) => v <= 3 ? '🪫' : v <= 6 ? '🔋' : '⚡';
  const getStressEmoji = (v: number) => v <= 3 ? '🌿' : v <= 6 ? '🌊' : '🔥';
  const getSleepEmoji = (v: number) => v < 5 ? '😵' : v < 7 ? '😴' : '🌙';

  return (
    <div className="min-h-full bg-[var(--life-bg-primary)]">
      <div className="max-w-2xl mx-auto px-5 py-8 pb-16">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--life-text-muted)] mb-1">
            Daily Check-In
          </p>
          <h1 className="text-2xl font-bold text-[var(--life-text-primary)] mb-1.5">
            How are you today?
          </h1>
          <p className="text-sm text-[var(--life-text-secondary)]">
            Each answer updates your emotional orbit in real-time.
          </p>
        </motion.div>

        {/* ── Quick Stats Row ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="grid grid-cols-4 gap-3 mb-8"
        >
          <StatCard icon={getMoodEmoji(moodVal)} label="Mood" value={String(moodVal)} color="#7C8CFF" />
          <StatCard icon={getEnergyEmoji(energyVal)} label="Energy" value={String(energyVal)} color="#B8D8C0" />
          <StatCard icon={getStressEmoji(stressVal)} label="Stress" value={String(stressVal)} color="#FFC6B8" />
          <StatCard icon={getSleepEmoji(sleepHrs)} label="Sleep" value={`${sleepHrs % 1 === 0 ? sleepHrs : sleepHrs.toFixed(1)}h`} color="#C8B6FF" />
        </motion.div>

        {/* ── Section Cards ── */}
        <div className="space-y-4">
          {checkInSections.map((section, idx) => (
            <SectionCard key={section.id} section={section} idx={idx}>
              {section.sliders.map((slider) => (
                <PremiumSlider
                  key={slider.key}
                  config={slider}
                  value={(checkInData[slider.key as keyof DailyCheckIn] as number) ?? slider.min}
                  onChange={handleSliderChange}
                />
              ))}
            </SectionCard>
          ))}

          {/* ── Journal ── */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: checkInSections.length * 0.07, duration: 0.4 }}
            className="rounded-2xl overflow-hidden"
            style={{
              background: 'white',
              border: '1px solid rgba(0,0,0,0.06)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.03), 0 8px 24px rgba(0,0,0,0.04)',
            }}
          >
            <div className="px-6 pt-5 pb-4 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base" style={{ background: 'rgba(200,182,255,0.1)', border: '1px solid rgba(200,182,255,0.2)' }}>
                📝
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--life-text-primary)]">Daily Reflection</h3>
                <p className="text-[11px] text-[var(--life-text-muted)]">Optional — AI will analyze your entry</p>
              </div>
            </div>
            <div className="px-6 py-5">
              <textarea
                placeholder="Describe your day, feelings, or anything on your mind..."
                value={journalEntry}
                onChange={(e) => setJournalEntry(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-[var(--life-bg-primary)] text-sm text-[var(--life-text-primary)] placeholder:text-[var(--life-text-muted)] focus:outline-none resize-none transition-all"
                style={{
                  border: '1px solid rgba(0,0,0,0.07)',
                }}
              />
            </div>
          </motion.div>

          {/* ── Validation Error ── */}
          <AnimatePresence>
            {validationError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="flex items-start gap-3 px-5 py-4 rounded-2xl text-sm"
                style={{
                  background: 'rgba(255,198,184,0.12)',
                  border: '1px solid rgba(255,198,184,0.3)',
                  color: '#C05030',
                }}
              >
                <span className="shrink-0 mt-0.5">⚠️</span>
                <span>{validationError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Submit Button ── */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <motion.button
              onClick={handleSubmit}
              disabled={isSubmitting || submitted}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="w-full py-4 rounded-2xl text-white text-sm font-bold transition-all relative overflow-hidden"
              style={{
                background: submitted
                  ? 'linear-gradient(135deg, #B8D8C0, #7EC8A0)'
                  : 'linear-gradient(135deg, #7C8CFF, #9B8CFF)',
                boxShadow: submitted
                  ? '0 4px 16px rgba(184,216,192,0.35)'
                  : '0 4px 20px rgba(124,140,255,0.3)',
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              <AnimatePresence mode="wait">
                {submitted ? (
                  <motion.span
                    key="done"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <span>✓</span> Orbit Updated
                  </motion.span>
                ) : isSubmitting ? (
                  <motion.span
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center gap-2"
                  >
                    <span className="inline-block w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Saving...
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    Save Check-In →
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <p className="text-center text-[11px] text-[var(--life-text-muted)] mt-3">
              Your check-in updates your Life Orbit and personal wellness insights
            </p>
          </motion.div>
        </div>
      </div>

      <Confetti active={submitted} />
    </div>
  );
}
