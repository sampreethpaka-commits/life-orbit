'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWellnessStore } from '@/store/wellness';
import { useAppStore } from '@/store';
import { GlassPanel } from '@/components/GlassPanel';
import Link from 'next/link';

export default function InsightsPage() {
  const { checkIns } = useWellnessStore();
  const { user } = useAppStore();
  
  const [insight, setInsight] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [journalText, setJournalText] = useState('');
  const [journalSaved, setJournalSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch latest AI insight on mount
  useEffect(() => {
    async function fetchInsights() {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }
      try {
        setError(null);
        const response = await fetch(`/api/ai/insights?userId=${user.id}`);
        if (response.ok) {
          const data = await response.json();
          if (data) {
            setInsight(data);
          }
        } else {
          const errorData = await response.json().catch(() => ({}));
          console.warn('[AI Insights Page Debug] Initial fetch insights warning:', response.status, errorData.error);
        }
      } catch (err) {
        console.error('[AI Insights Page Debug] Failed to fetch insights on mount:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchInsights();
  }, [user]);

  const generateInsights = async () => {
    if (!user?.id || checkIns.length === 0) return;
    setIsGenerating(true);
    setError(null);
    
    try {
      const response = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          checkIns: checkIns.slice(0, 14),
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setInsight(data);
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errMsg = errorData.error || 'Failed to generate insights.';
        console.error('[AI Insights Page Debug] Request failed status:', response.status, errMsg);
        setError(errMsg);
      }
    } catch (err: any) {
      console.error('[AI Insights Page Debug] Generation request exception:', err);
      setError(err?.message || 'Failed to generate insights.');
    } finally {
      setIsGenerating(false);
    }
  };

  const saveJournal = async () => {
    if (!user?.id || !journalText.trim() || checkIns.length === 0) return;
    
    try {
    // checkIns are ordered newest-first from the API — index 0 is the most recent
      const latestCheckinId = checkIns[0].id;
      console.log('[Insights Page] Proxying save journal request through server API...');
      
      const response = await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          checkinId: latestCheckinId,
          content: journalText,
          mood: checkIns[checkIns.length - 1].mood,
        }),
      });

      if (response.ok) {
        setJournalSaved(true);
        setTimeout(() => setJournalSaved(false), 3000);
        setJournalText('');
        // Trigger a fresh AI analysis incorporating the new journal entry
        generateInsights();
      } else {
        const errorData = await response.json();
        console.error('Failed to save journal from server API:', errorData.error);
      }
    } catch (err) {
      console.error('Failed to save journal:', err);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-full border-2 border-[#7C8CFF] border-t-transparent animate-spin mb-4" />
        <p className="text-[var(--life-text-secondary)]">Connecting to Gemini...</p>
      </div>
    );
  }



  // 2. Empty State (No check-ins at all)
  if (checkIns.length === 0) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-4xl mx-auto mt-20">
        <GlassPanel className="p-10 text-center border-[var(--life-border)] bg-white">
          <h2 className="text-3xl font-bold text-[var(--life-text-primary)] mb-4">Unlock AI Insights</h2>
          <p className="text-[var(--life-text-secondary)] mb-8 max-w-lg mx-auto">
            Complete your first reflection to unlock AI insights.
          </p>
          <Link 
            href="/dashboard/check-in"
            className="inline-flex px-8 py-3 rounded-xl bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white font-semibold shadow-sm hover:shadow active:scale-[0.99] transition-all"
          >
            Complete your first check-in
          </Link>
        </GlassPanel>
      </motion.div>
    );
  }

  // 3. Needs Generation State
  if (!insight && !isGenerating) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 max-w-4xl mx-auto mt-20">
        <GlassPanel className="p-10 text-center">
          <h2 className="text-2xl font-bold text-[var(--life-text-primary)] mb-4">Ready for Analysis</h2>
          <p className="text-[var(--life-text-secondary)] mb-8">
            You have wellness data ready to be analyzed. Click below to generate your first AI wellness report.
          </p>
          {error && (
            <div className="mb-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-200 flex items-center justify-between text-sm">
              <span>{error}</span>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 ml-4 font-bold">✕</button>
            </div>
          )}
          <button 
            onClick={generateInsights}
            className="px-8 py-3 rounded-xl bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white font-semibold shadow-sm hover:shadow active:scale-[0.99] transition-all"
          >
            Generate AI Insights
          </button>
        </GlassPanel>
      </motion.div>
    );
  }

  return (
    <motion.main
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8 py-8 px-4 md:px-8 max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <motion.div variants={itemVariants}>
          <h1 className="text-4xl font-extrabold text-[var(--life-text-primary)] tracking-tight">AI Wellness Intelligence</h1>
          <p className="text-[var(--life-text-secondary)] mt-1">Powered by Google Gemini 2.5 Flash</p>
        </motion.div>
        
        <motion.button
          variants={itemVariants}
          onClick={generateInsights}
          disabled={isGenerating}
          className="px-4 py-2 rounded-lg bg-[var(--sidebar-button-bg)] border border-[var(--life-border)] text-sm font-semibold text-[var(--life-text-primary)] hover:bg-[var(--life-border)]/20 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <span className="text-[#7C8CFF]">✨</span> Refresh AI Report
            </>
          )}
        </motion.button>
      </div>

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 backdrop-blur-md text-red-200 flex items-center justify-between text-sm"
        >
          <div className="flex items-center gap-2">
            <span className="text-red-400">⚠️</span>
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 ml-4 font-bold">✕</button>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {isGenerating ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Skeleton Loaders */}
            <GlassPanel className="p-8 h-48 animate-pulse bg-[var(--life-border)]/5"><div /></GlassPanel>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <GlassPanel className="p-8 h-64 animate-pulse bg-[var(--life-border)]/5"><div /></GlassPanel>
              <GlassPanel className="p-8 h-64 animate-pulse bg-[var(--life-border)]/5"><div /></GlassPanel>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="content"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-6"
          >
            {/* Section 1: AI Wellness Summary */}
            <motion.div variants={itemVariants}>
              <GlassPanel className="p-8 border-l-4 border-l-[#7C8CFF] relative overflow-hidden bg-white">
                <div className="absolute top-0 right-0 p-6 opacity-10 text-9xl">✨</div>
                <div className="flex items-center gap-4 mb-4">
                  <h2 className="text-2xl font-bold text-[var(--life-text-primary)]">Wellness Summary</h2>
                  <span className="px-3 py-1 rounded-full bg-[#7C8CFF]/10 text-[#7C8CFF] text-xs font-bold uppercase tracking-wider">
                    {insight?.emotional_state || insight?.emotionalState}
                  </span>
                </div>
                <p className="text-lg leading-relaxed text-[var(--life-text-secondary)] relative z-10">
                  {insight?.summary}
                </p>
              </GlassPanel>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Section 2: Life Balance Analysis */}
              <motion.div variants={itemVariants}>
                <GlassPanel className="p-6 h-full flex flex-col bg-white">
                  <h3 className="text-lg font-semibold text-[var(--life-text-primary)] mb-3 flex items-center gap-2">
                    <span className="text-[#A7D8FF]">⚖️</span> Balance Analysis
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--life-text-secondary)] flex-1">
                    {insight?.balance_analysis || insight?.balanceAnalysis}
                  </p>
                </GlassPanel>
              </motion.div>

              {/* Section 3: Behavioral Trends */}
              <motion.div variants={itemVariants}>
                <GlassPanel className="p-6 h-full flex flex-col bg-white">
                  <h3 className="text-lg font-semibold text-[var(--life-text-primary)] mb-3 flex items-center gap-2">
                    <span className="text-[#FFD98E]">📈</span> Behavioral Trends
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--life-text-secondary)] flex-1">
                    {insight?.behavioral_trends || insight?.behavioralTrends}
                  </p>
                </GlassPanel>
              </motion.div>
            </div>

            {/* Section 4: Action Recommendations */}
            <motion.div variants={itemVariants}>
              <GlassPanel className="p-6 bg-white">
                <h3 className="text-lg font-semibold text-[var(--life-text-primary)] mb-4 flex items-center gap-2">
                  <span className="text-[#B8D8C0]">🎯</span> Actionable Recommendations
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {insight?.recommendations?.map((rec: string, i: number) => (
                    <div key={i} className="p-4 rounded-xl bg-[var(--life-bg-secondary)] border border-[var(--life-border)] hover:border-[#7C8CFF]/30 transition-colors">
                      <p className="text-sm text-[var(--life-text-primary)] font-medium leading-relaxed">
                        {rec}
                      </p>
                    </div>
                  ))}
                </div>
              </GlassPanel>
            </motion.div>

            {/* Section 5: Reflection Journal */}
            <motion.div variants={itemVariants}>
              <GlassPanel className="p-6 border border-[var(--life-border)] relative overflow-hidden bg-white">
                <div className="absolute -right-4 -bottom-4 opacity-[0.03] w-48 h-48 rounded-full border-[20px] border-[var(--life-text-primary)] pointer-events-none" />
                <h3 className="text-lg font-semibold text-[var(--life-text-primary)] mb-2 flex items-center gap-2">
                  <span className="text-[#FFC6B8]">💭</span> Reflection Journal
                </h3>
                <p className="text-sm text-[var(--life-text-secondary)] mb-4">
                  Add context to your latest check-in. This will be permanently saved and factored into your next AI report.
                </p>
                <div className="relative z-10">
                  <textarea
                    value={journalText}
                    onChange={(e) => setJournalText(e.target.value)}
                    placeholder="How did you really feel today? Any specific events influenced your mood?"
                    className="w-full h-32 p-4 rounded-xl bg-white border border-[var(--life-border)] text-[var(--life-text-primary)] placeholder-[var(--life-text-tertiary)] focus:outline-none focus:ring-2 focus:ring-[#7C8CFF]/50 resize-none transition-all"
                  />
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={saveJournal}
                      disabled={!journalText.trim() || journalSaved}
                      className="px-6 py-2 rounded-lg bg-[#7C8CFF] hover:bg-[#6B7BEE] text-white text-sm font-semibold transition-all shadow-sm active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {journalSaved ? '✓ Saved to DB' : 'Save Reflection'}
                    </button>
                  </div>
                </div>
              </GlassPanel>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  );
}
