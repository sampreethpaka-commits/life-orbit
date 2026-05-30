'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useWellnessStore } from '@/store/wellness';
import { GlassPanel } from './GlassPanel';
import { ProgressRing } from './ProgressRing';
import { LifeEngine } from '@/lib/life-engine';

export function WellnessMetricsDashboard() {
  const checkIns = useWellnessStore((state) => state.checkIns);
  const metrics = useWellnessStore((state) => state.metrics);
  const isEmpty = checkIns.length === 0;

  const healthScore = metrics ? LifeEngine.calculateHealthScore(checkIns) : null;
  const trend = isEmpty ? 'inactive' : (metrics?.emotionalState || 'balanced');

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  if (!metrics) {
    return (
      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
        <motion.div variants={itemVariants}>
          <GlassPanel className="p-8 text-center">
            <p className="text-secondary mb-4">Start tracking to see your wellness metrics</p>
            <button className="px-6 py-2 bg-[var(--life-accent-blue)] text-[var(--life-bg-primary)] rounded-lg font-medium hover:opacity-90 transition-opacity">
              Record Check-in
            </button>
          </GlassPanel>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Top Onboarding Banner */}
      {isEmpty && (
        <motion.div variants={itemVariants}>
          <GlassPanel className="p-6 border border-dashed border-white/20 dark:border-black/30 bg-white/[0.01] dark:bg-black/[0.05]">
            <p className="text-sm text-secondary text-center font-medium">
              No data yet. Complete your first check-in to unlock personalized analytics.
            </p>
          </GlassPanel>
        </motion.div>
      )}

      {/* Main Health Score */}
      <motion.div variants={itemVariants}>
        <GlassPanel className={`p-8 ${isEmpty ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-secondary mb-2">Overall Wellness Score</p>
              <h2 className="text-5xl font-bold text-primary">
                {isEmpty ? '--' : (healthScore ? Math.round(healthScore.overallScore) : 0)}
                <span className="text-2xl text-secondary">/100</span>
              </h2>
              <p className="text-sm mt-2 text-secondary">
                Status: {isEmpty ? 'Inactive' : (trend.charAt(0).toUpperCase() + trend.slice(1))}
              </p>
            </div>
            <div className="w-32 h-32">
              <ProgressRing
                value={isEmpty ? 0 : (healthScore ? healthScore.overallScore : 0)}
                max={100}
                size={120}
                strokeWidth={6}
                color="var(--life-accent-blue)"
              />
            </div>
          </div>
        </GlassPanel>
      </motion.div>

      {/* Health Components Grid */}
      <motion.div variants={itemVariants}>
        <h3 className="text-primary text-lg font-semibold mb-4">Health Components</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: 'Sleep', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.sleep) : 0), icon: '😴' },
            { label: 'Stress', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.stress) : 0), icon: '🧘' },
            { label: 'Exercise', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.exercise) : 0), icon: '💪' },
            { label: 'Nutrition', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.nutrition) : 0), icon: '🥗' },
            { label: 'Mindfulness', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.mindfulness) : 0), icon: '🎯' },
            { label: 'Connection', value: isEmpty ? null : (healthScore ? Math.round(healthScore.components.socialConnection) : 0), icon: '🤝' },
          ].map((component) => (
            <motion.div key={component.label} variants={itemVariants} whileHover={isEmpty ? undefined : { y: -4 }}>
              <GlassPanel className={`p-4 text-center ${isEmpty ? 'opacity-60 pointer-events-none' : ''}`}>
                <p className="text-2xl mb-2">{component.icon}</p>
                <p className="text-secondary text-xs mb-2">{component.label}</p>
                <p className="text-2xl font-bold text-accent-blue">{component.value !== null ? component.value : '--'}</p>
                <div className="mt-3 h-1 bg-[var(--life-surface)] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${component.value || 0}%` }}
                    transition={{ duration: 1, delay: 0.3 }}
                    className="h-full bg-[var(--life-accent-blue)]"
                  />
                </div>
              </GlassPanel>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Weekly Summary */}
      <motion.div variants={itemVariants}>
        <h3 className="text-primary text-lg font-semibold mb-4">Weekly Summary</h3>
        <GlassPanel className={`p-6 ${isEmpty ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-secondary text-sm mb-2">Avg Mood</p>
              <p className="text-3xl font-bold text-accent-blue">{isEmpty ? '--' : metrics.moodAverage.toFixed(1)}</p>
              <p className="text-xs text-muted mt-1">/10 scale</p>
            </div>
            <div>
              <p className="text-secondary text-sm mb-2">Avg Energy</p>
              <p className="text-3xl font-bold text-accent-cyan">{isEmpty ? '--' : metrics.energyAverage.toFixed(1)}</p>
              <p className="text-xs text-muted mt-1">/10 scale</p>
            </div>
            <div>
              <p className="text-secondary text-sm mb-2">Avg Sleep</p>
              <p className="text-3xl font-bold text-accent-lavender">{isEmpty ? '--' : metrics.sleepAverage.toFixed(1)}</p>
              <p className="text-xs text-muted mt-1">hours/night</p>
            </div>
            <div>
              <p className="text-secondary text-sm mb-2">Burnout Risk</p>
              <p className={`text-3xl font-bold ${
                isEmpty ? 'text-secondary' :
                metrics.burnoutRisk < 30 ? 'text-accent-cyan' :
                metrics.burnoutRisk < 60 ? 'text-accent-blue' :
                'text-accent-rose'
              }`}>
                {isEmpty ? '--' : `${Math.round(metrics.burnoutRisk)}%`}
              </p>
              <p className="text-xs text-muted mt-1">risk level</p>
            </div>
          </div>
        </GlassPanel>
      </motion.div>

      {/* Trend Indicator */}
      <motion.div variants={itemVariants}>
        <GlassPanel className={`p-6 ${isEmpty ? 'opacity-60 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-secondary text-sm mb-1">Your Trend</p>
              <p className="text-primary text-lg font-semibold capitalize">{isEmpty ? 'Inactive' : (healthScore?.trend || 'stable')}</p>
            </div>
            <div className="text-4xl">
              {isEmpty ? '●' : (
                <>
                  {healthScore?.trend === 'improving' && '📈'}
                  {healthScore?.trend === 'stable' && '➡️'}
                  {healthScore?.trend === 'declining' && '📉'}
                </>
              )}
            </div>
          </div>
        </GlassPanel>
      </motion.div>
    </motion.div>
  );
}
