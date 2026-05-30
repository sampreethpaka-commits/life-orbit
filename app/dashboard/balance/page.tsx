'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { LifeBalanceMap } from '@/components/orbit/life-balance-map';
import { useOrbitStore } from '@/store/orbit';
import { useWellnessStore } from '@/store/wellness';
import { AnimatedNumber } from '@/components/AnimatedNumber';

const CATEGORIES = [
  { id: 'work', name: 'Work Focus', icon: '💼', maxValue: 12 },
  { id: 'exercise', name: 'Exercise', icon: '🏃', maxValue: 2 },
  { id: 'family', name: 'Family Connection', icon: '👨‍👩‍👧', maxValue: 4 },
  { id: 'friends', name: 'Social Life', icon: '👥', maxValue: 4 },
  { id: 'mental', name: 'Mental Peace', icon: '🧘', maxValue: 4 },
  { id: 'sleep', name: 'Sleep & Recovery', icon: '😴', maxValue: 8 },
];

export default function BalancePage() {
  const { orbitBodies } = useOrbitStore();
  const checkIns = useWellnessStore((state) => state.checkIns);
  const isEmpty = checkIns.length === 0;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Compute balance insights dynamically based on latest orbit data
  const insights = useMemo(() => {
    if (isEmpty || orbitBodies.length === 0) {
      return {
        balanceScore: 0,
        neglected: { id: '', name: '--', icon: '⚪', value: 0, normalizedValue: 0 },
        strongest: { id: '', name: '--', icon: '⚪', value: 0, normalizedValue: 0 },
        aiSuggestion: "Complete your first reflection to unlock AI insights.",
      };
    }

    const nodeData = CATEGORIES.map((cat) => {
      const body = orbitBodies.find((b) => b.id === cat.id);
      const score = body?.currentValue || 0;
      const displayValue = (score / 100) * cat.maxValue;
      const normalizedValue = Math.min(score / 100, 1);
      return {
        ...cat,
        value: displayValue,
        normalizedValue,
      };
    });

    // Calculate score based on mean value and standard deviation (penalize variance/imbalance)
    const averageNormalized = nodeData.reduce((acc, n) => acc + n.normalizedValue, 0) / nodeData.length;
    const variance = nodeData.reduce((acc, n) => acc + Math.pow(n.normalizedValue - averageNormalized, 2), 0) / nodeData.length;
    const stdDev = Math.sqrt(variance);
    
    // Balance score ranges between 0-100
    const balanceScore = Math.round(Math.max(10, Math.min(100, (averageNormalized * 100) - (stdDev * 35))));

    // Sorted states
    const sorted = [...nodeData].sort((a, b) => a.normalizedValue - b.normalizedValue);
    const neglected = sorted[0];
    const strongest = sorted[sorted.length - 1];

    const getAISuggestion = (neglectedId: string) => {
      switch (neglectedId) {
        case 'work': return "Professional focus is low. Dedicate structured time block to high-impact projects.";
        case 'exercise': return "Physical activity is neglected. Schedule a quick 15-minute brisk walk or dynamic stretch today.";
        case 'family': return "Family connection needs energy. A phone call or a shared meal will nourish your relationships.";
        case 'friends': return "Social connections are minimal. Message a friend or plan a casual meetup to recharge.";
        case 'mental': return "Mental downtime is scarce. Take 5 minutes to unplug, breathe deeply, or write in a journal.";
        case 'sleep': return "Sleep levels are low. Focus on screen-free wind-down time 30 minutes before sleep tonight.";
        default: return "Focus on restoring daily balance by investing gentle attention to neglected categories.";
      }
    };

    return {
      balanceScore,
      neglected,
      strongest,
      aiSuggestion: getAISuggestion(neglected.id),
    };
  }, [orbitBodies, isEmpty]);

  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--life-bg-primary)]">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 mb-4 rounded-full border-2 border-[#7C9DFF] border-t-transparent animate-spin"></div>
          <p className="text-[var(--life-text-secondary)] text-sm">Loading balance map...</p>
        </div>
      </div>
    );
  }

  // Get status text for balance score
  const getScoreStatus = (score: number) => {
    if (isEmpty) return { label: 'Inactive', color: '#9CA3AF' };
    if (score >= 80) return { label: 'Optimal', color: '#4ECDC4' };
    if (score >= 60) return { label: 'Moderate', color: '#7C9DFF' };
    return { label: 'Imbalanced', color: '#FF8B6B' };
  };
  const status = getScoreStatus(insights.balanceScore);

  return (
    <div className="min-h-screen bg-[var(--life-bg-primary)] overflow-auto">
      {/* Header - Apple Style Minimal */}
      <div className="sticky top-0 z-20 backdrop-blur-xl border-b border-[var(--life-border)] bg-[var(--life-surface)]/80">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h1 className="text-lg font-semibold text-[var(--life-text-primary)]">
              Life Balance Profile
            </h1>
          </motion.div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-6 py-8 md:py-16">
        {/* Onboarding Banner */}
        {isEmpty && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-6 rounded-2xl border border-[rgba(0,255,136,0.15)] bg-gradient-to-r from-[rgba(0,255,136,0.03)] to-[rgba(124,157,255,0.03)] backdrop-blur-xl flex flex-col sm:flex-row justify-between items-center gap-4"
          >
            <div>
              <h3 className="text-sm font-bold text-[var(--life-text-primary)] mb-1">
                ✦ Unlock Life Balance Profile
              </h3>
              <p className="text-xs text-[var(--life-text-secondary)]">
                You haven't submitted any wellness check-in entries yet. Log your first check-in to analyze your balance map.
              </p>
            </div>
            <a
              href="/dashboard/check-in"
              className="px-4 py-2 bg-gradient-to-r from-[var(--life-accent-cyan)] to-[var(--life-accent-blue)] text-black text-xs font-bold rounded-lg hover:shadow-[0_0_15px_rgba(0,255,136,0.2)] transition-all duration-200 whitespace-nowrap"
            >
              Complete First Check-In
            </a>
          </motion.div>
        )}

        {/* Title Block */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center md:text-left mb-10 md:mb-16 max-w-2xl"
        >
          <h2 className="text-3xl md:text-4xl font-extrabold text-[var(--life-text-primary)] tracking-tight mb-3">
            Your Life Geometry
          </h2>
          <p className="text-sm md:text-base text-[var(--life-text-secondary)] leading-relaxed">
            Symmetric, proportional shapes indicate holistic wellbeing. Shrunken coordinates reveal space where your attention is missing.
          </p>
        </motion.div>

        {/* Hero Section Grid */}
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-center lg:items-start justify-center">
          
          {/* Centered Hero Map Component */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col items-center justify-center w-full max-w-[600px]"
          >
            <div className="relative w-full aspect-square flex items-center justify-center bg-white/[0.01] dark:bg-black/[0.03] border border-[var(--life-border)]/40 rounded-full p-4 shadow-[inset_0_0_30px_rgba(0,0,0,0.02)] dark:shadow-[inset_0_0_30px_rgba(255,255,255,0.01)]">
              <LifeBalanceMap showLabels={true} interactive={true} />
            </div>
          </motion.div>

          {/* Right Side Glassmorphic Insights Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={`w-full lg:w-[350px] flex flex-col gap-4 ${isEmpty ? 'opacity-65 pointer-events-none select-none' : ''}`}
          >
            {/* Balance Score Card */}
            <div className="p-6 rounded-2xl border border-[var(--life-border)] backdrop-blur-md bg-white/[0.02] dark:bg-black/[0.12] shadow-sm flex flex-col gap-2 transition-all duration-300 hover:border-[var(--life-border)]/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--life-text-tertiary)]">Life Balance Score</span>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-extrabold text-[var(--life-text-primary)] tracking-tight">
                  {isEmpty ? '--' : <AnimatedNumber value={insights.balanceScore} suffix="%" />}
                </span>
                <span 
                  className="text-xs font-semibold px-2 py-0.5 rounded-full" 
                  style={{ 
                    backgroundColor: isEmpty ? 'rgba(75, 85, 99, 0.1)' : `${status.color}15`, 
                    color: isEmpty ? '#9CA3AF' : status.color 
                  }}
                >
                  {status.label}
                </span>
              </div>
              <p className="text-xs text-[var(--life-text-secondary)] mt-1">
                Calculated across all focus hours, showing your distribution uniformity.
              </p>
            </div>

            {/* Neglected Area Card */}
            <div className="p-5 rounded-2xl border border-[var(--life-border)] backdrop-blur-md bg-white/[0.02] dark:bg-black/[0.12] shadow-sm flex flex-col gap-1.5 transition-all duration-300 hover:border-[var(--life-border)]/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--life-text-tertiary)]">Neglected Space</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl">{isEmpty ? '⚪' : insights.neglected.icon}</span>
                <span className="font-bold text-sm text-[var(--life-text-primary)]">
                  {isEmpty ? '--' : insights.neglected.name}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#FF8B6B]">
                {isEmpty ? '--' : `${insights.neglected.value.toFixed(1)} hrs / day`}
              </span>
            </div>

            {/* Strongest Area Card */}
            <div className="p-5 rounded-2xl border border-[var(--life-border)] backdrop-blur-md bg-white/[0.02] dark:bg-black/[0.12] shadow-sm flex flex-col gap-1.5 transition-all duration-300 hover:border-[var(--life-border)]/80">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--life-text-tertiary)]">Strongest Area</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xl">{isEmpty ? '⚪' : insights.strongest.icon}</span>
                <span className="font-bold text-sm text-[var(--life-text-primary)]">
                  {isEmpty ? '--' : insights.strongest.name}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#4ECDC4]">
                {isEmpty ? '--' : `${insights.strongest.value.toFixed(1)} hrs / day`}
              </span>
            </div>

            {/* AI Suggestion Card */}
            <div className="p-5 rounded-2xl border border-[var(--life-border)] backdrop-blur-md bg-white/[0.02] dark:bg-black/[0.12] shadow-sm flex flex-col gap-2 transition-all duration-300 hover:border-[var(--life-border)]/80">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--life-text-tertiary)]">AI Suggestion</span>
                <span className="text-[9px] bg-purple-500/10 text-purple-400 font-bold px-1.5 py-0.5 rounded-md">COPILOT</span>
              </div>
              <p className="text-xs leading-relaxed font-medium text-[var(--life-text-secondary)] mt-1">
                "{insights.aiSuggestion}"
              </p>
              <div className="mt-3 pt-3 border-t border-[var(--life-border)]/50 flex items-center justify-between">
                <span className="text-[10px] text-[var(--life-text-tertiary)]">Keep balance evolving</span>
                <a
                  href="/dashboard/check-in"
                  className="text-xs font-semibold text-[var(--life-accent-blue)] hover:underline flex items-center gap-0.5"
                >
                  Log check-in →
                </a>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
